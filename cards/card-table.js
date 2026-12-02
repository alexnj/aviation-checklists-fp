// Prints a Markdown table of the compact cards for the release notes,
// grouped by the first folder under checklists/ (Cessna, Mooney, Piper ...).
// Usage: node cards/card-table.js [tag]   (tag defaults to "latest")
const fs = require('fs'), path = require('path');
const tag = process.argv[2] || 'latest';
const dir = __dirname;
const rows = fs.readdirSync(dir).filter(f => f.endsWith('-card.json')).map(f => {
  const c = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const src = path.normalize(path.join(dir, c.source)).split(path.sep);
  const i = src.lastIndexOf('checklists');
  const make = src[i + 1] || '';
  const parts = (c.title || '').split(/\s{2,}/);           // "Flying Particles  Mooney M20J  N5772R"
  const model = (parts[1] || src[i + 2] || '').replace(new RegExp('^' + make + '\\s+'), '');
  const tail = parts[2] || f.replace('-card.json', '');
  const pdf = f.replace('.json', '.pdf');
  return { make, model, tail, link: `[card](../../releases/download/${tag}/${pdf})` };
}).sort((a, b) => a.make.localeCompare(b.make) || a.model.localeCompare(b.model) || a.tail.localeCompare(b.tail));
const out = ['', '### Compact cards (half-letter PDF)', '', '| Make | Aircraft | Model | Card |', '| --- | --- | --- | --- |'];
let last = null;
for (const r of rows) { out.push(`| ${r.make === last ? '' : r.make} | ${r.tail} | ${r.model} | ${r.link} |`); last = r.make; }
console.log(out.join('\n'));
