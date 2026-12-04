// Writes the release notes table: FPI club checklists only (file names containing -FPI),
// grouped by make (the first folder under checklists/), with each airplane's card.
// Every other checklist still builds and is attached to the release, just not listed here.
// A checklist's cards are the `cards` of its sidecar, which the compiler builds with the
// `card` format: <name>.card.pdf for one card, <name>.<tail>.card.pdf for each of two or more.
// Usage: node tools/release-table.js [tag] > output.md   (tag defaults to "latest")
const fs = require('fs'), path = require('path');
const tag = process.argv[2] || 'latest';
const root = path.join(__dirname, '..', 'checklists');
const dl = f => `../../releases/download/${tag}/${f}`;

// Cards, from the checklist's sidecar, if it has one.
const cardsOf = file => {
  const sidecar = file.replace(/\.json$/, '.sidecar.json');
  return fs.existsSync(sidecar) ? Object.keys(JSON.parse(fs.readFileSync(sidecar, 'utf8')).cards || {}) : [];
};

// FPI checklists.
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.json') && !e.name.endsWith('.sidecar.json') ? [path.join(d, e.name)] : []);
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
    const cards = intro ? [] : cardsOf(path.join(root, rel)).sort();
    const card = cards.map(t => `[${t}](${dl(asset + (cards.length > 1 ? '.' + t : '') + '.card.pdf')})`).join(' · ');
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
