// Writes the release notes table: FPI club checklists only (file names containing -FPI),
// grouped by make (the first folder under checklists/), with each airplane's card.
// Every other checklist still builds and is attached to the release, just not listed here.
// Usage: node cards/release-table.js [tag] > output.md   (tag defaults to "latest")
const fs = require('fs'), path = require('path');
const tag = process.argv[2] || 'latest';
const root = path.join(__dirname, '..', 'checklists');
const dl = f => `../../releases/download/${tag}/${f}`;

// Cards, keyed by the checklist they are built from.
const cards = {};
for (const f of fs.readdirSync(__dirname).filter(f => f.endsWith('-card.json'))) {
  const c = JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8'));
  const src = path.relative(root, path.normalize(path.join(__dirname, c.source)));
  (cards[src] = cards[src] || []).push(f.replace('-card.json', ''));
}

// FPI checklists.
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.json') ? [path.join(d, e.name)] : []);
const rows = walk(root).map(p => path.relative(root, p))
  .filter(rel => /-FPI(-Intro)?\.json$/.test(rel) && rel.split(path.sep).length >= 3)
  .map(rel => {
    const [make, model] = rel.split(path.sep);
    const base = rel.replace(/\.json$/, '');
    const intro = /-FPI-Intro$/.test(base);
    const tails = path.basename(base).split('-').filter(t => /^N\d[0-9A-Z]*$/.test(t));
    const parts = path.basename(base).split('-');
    const modelName = parts.slice(0, parts.findIndex(t => /^N\d[0-9A-Z]*$/.test(t))).join('-') || model;
    const asset = base.split(path.sep).join('.');
    const card = intro ? '' : (cards[rel] || []).sort().map(t => `[${t}](${dl(t + '-card.pdf')})`).join(' · ');
    return { make, model: modelName, tails: tails.join(', '), intro, asset, card };
  })
  .sort((a, b) => a.make.localeCompare(b.make) || a.model.localeCompare(b.model) ||
    a.tails.localeCompare(b.tails) || (a.intro - b.intro));

const out = [
  '| Make | Aircraft | Model | Version | 4-col printable PDF | CSV spreadsheet | Garmin G3X™/GTN™ | Garmin Pilot™ | Jeppesen ForeFlight | Card (half-letter PDF) |',
  '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |'];
let last = null;
for (const r of rows) {
  const f = ext => `[${ext}](${dl(r.asset + '.' + (ext === '4col' ? '4col.pdf' : ext))})`;
  out.push(`| ${r.make === last ? '' : r.make} | ${r.tails} | ${r.model} | ${r.intro ? 'Intro' : 'Standard'} | ` +
    ['4col', 'csv', 'ace', 'gplt', 'fmd'].map(f).join(' | ') + ` | ${r.card} |`);
  last = r.make;
}
console.log(out.join('\n'));
