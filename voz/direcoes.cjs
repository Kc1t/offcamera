const fs = require('node:fs'), path = require('node:path');

const pasta = path.resolve(process.argv[2] || '.');
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const window = {};
new Function('window', fs.readFileSync(path.join(pasta, 'palavras.js'), 'utf8'))(window);
const palavras = window.PALAVRAS.filter(w => !/^\[.*\]$/.test(w.p.trim()));

const tokens = [], marcas = [];
let speaker = 0;
const texto = fs.readFileSync(path.join(pasta, 'roteiro.txt'), 'utf8').replace(/<\/?emphasis>/g, '');
for (const parte of texto.split(/(<\|speaker:\d+\|>|\[[^\]]*\])/)) {
  const sp = parte.match(/^<\|speaker:(\d+)\|>$/);
  if (sp) { speaker = Number(sp[1]); continue; }
  const tag = parte.match(/^\[([^\]]*)\]$/);
  if (tag) { marcas.push({ tag: tag[1].trim(), speaker, k: tokens.length }); continue; }
  for (const p of parte.split(/[\s\-]+/)) if (norm(p)) tokens.push({ p, n: norm(p), speaker });
}

const a = tokens.map(t => t.n), b = palavras.map(w => norm(w.p)), L = a.map(() => new Array(b.length + 1).fill(0));
L.push(new Array(b.length + 1).fill(0));
for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
const par = new Array(a.length).fill(-1);
for (let i = 0, j = 0; i < a.length && j < b.length;) {
  if (a[i] === b[j]) { par[i] = j; i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
}

const direcoes = [];
for (const m of marcas) {
  let k = m.k; while (k < par.length && par[k] < 0) k++;
  if (k >= par.length) { console.warn('direção sem palavra depois:', m.tag); continue; }
  const w = palavras[par[k]];
  direcoes.push({ t: w.i, tag: m.tag, speaker: m.speaker, palavra: w.p });
}
const naoCasadas = tokens.filter((_, i) => par[i] < 0).map(t => t.p);
if (naoCasadas.length) console.log('palavras do roteiro sem par no palavras.js:', naoCasadas.join(' '));
fs.writeFileSync(path.join(pasta, 'direcoes.js'), 'window.DIRECOES = ' + JSON.stringify(direcoes, null, 1) + ';\n');
for (const d of direcoes) console.log(d.t.toFixed(2).padStart(6), `[${d.tag}]`, 'speaker', d.speaker, '->', d.palavra);
