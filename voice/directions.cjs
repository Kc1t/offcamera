const fs = require('node:fs'), path = require('node:path');

const dir = path.resolve(process.argv[2] || '.');
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const window = {};
new Function('window', fs.readFileSync(path.join(dir, 'words.js'), 'utf8'))(window);
const words = window.WORDS.filter(w => !/^\[.*\]$/.test(w.p.trim()));

const tokens = [], marks = [];
let speaker = 0;
const text = fs.readFileSync(path.join(dir, 'script.txt'), 'utf8').replace(/<\/?emphasis>/g, '');
for (const part of text.split(/(<\|speaker:\d+\|>|\[[^\]]*\])/)) {
  const sp = part.match(/^<\|speaker:(\d+)\|>$/);
  if (sp) { speaker = Number(sp[1]); continue; }
  const tag = part.match(/^\[([^\]]*)\]$/);
  if (tag) { marks.push({ tag: tag[1].trim(), speaker, k: tokens.length }); continue; }
  for (const p of part.split(/[\s\-]+/)) if (norm(p)) tokens.push({ p, n: norm(p), speaker });
}

const a = tokens.map(t => t.n), b = words.map(w => norm(w.p)), L = a.map(() => new Array(b.length + 1).fill(0));
L.push(new Array(b.length + 1).fill(0));
for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
const pair = new Array(a.length).fill(-1);
for (let i = 0, j = 0; i < a.length && j < b.length;) {
  if (a[i] === b[j]) { pair[i] = j; i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
}

const directions = [];
for (const m of marks) {
  let k = m.k; while (k < pair.length && pair[k] < 0) k++;
  if (k >= pair.length) { console.warn('direction with no word after it:', m.tag); continue; }
  const w = words[pair[k]];
  directions.push({ t: w.i, tag: m.tag, speaker: m.speaker, word: w.p });
}
const unmatched = tokens.filter((_, i) => pair[i] < 0).map(t => t.p);
if (unmatched.length) console.log('script words with no match in words.js:', unmatched.join(' '));
fs.writeFileSync(path.join(dir, 'directions.js'), 'window.DIRECTIONS = ' + JSON.stringify(directions, null, 1) + ';\n');
for (const d of directions) console.log(d.t.toFixed(2).padStart(6), `[${d.tag}]`, 'speaker', d.speaker, '->', d.word);
