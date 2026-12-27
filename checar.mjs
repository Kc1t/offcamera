import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { chaveLocal } from './voz/narrar.mjs';

const NODE_MINIMO = 22;
const itens = [];
const item = (ok, nome, ajuda, obrigatorio = true) => itens.push({ ok, nome, ajuda, obrigatorio });

item(Number(process.versions.node.split('.')[0]) >= NODE_MINIMO, 'Node.js ' + process.versions.node,
  'Instale a versão ' + NODE_MINIMO + ' ou mais nova em https://nodejs.org');

let navegador;
try {
  const { chromium } = await import('playwright');
  item(true, 'Dependências instaladas');
  navegador = process.env.CHROMIUM_EXECUTABLE_PATH || process.env.CHROMIUM || chromium.executablePath();
} catch {
  item(false, 'Dependências instaladas', 'Rode: npm install');
}
item(Boolean(navegador && existsSync(navegador)), 'Navegador que desenha os quadros', 'Rode: npx playwright install chromium');

let chave = process.env.FISH_API_KEY || chaveLocal();
if (!chave) item(false, 'Chave da Fish Audio', 'Renomeie .env.exemplo para .env e cole a chave de https://fish.audio/app/developers/api-keys');
else {
  try {
    const r = await fetch('https://api.fish.audio/model?self=true&page_size=1', { headers: { Authorization: 'Bearer ' + chave }, signal: AbortSignal.timeout(10_000) });
    item(r.ok, 'Chave da Fish Audio', r.status === 401 || r.status === 403
      ? 'A Fish recusou a chave. Crie outra e cole de novo no .env' : 'A Fish respondeu HTTP ' + r.status + '. Tente de novo em instantes');
  } catch {
    item(false, 'Chave da Fish Audio', 'Não consegui falar com a Fish. Confira a internet');
  }
}
item(spawnSync(process.env.FFMPEG || 'ffmpeg', ['-version'], { windowsHide: true, stdio: 'ignore' }).status === 0,
  'FFmpeg', 'Só faz falta para exportar MP4: https://ffmpeg.org/download.html', false);

for (const { ok, nome, ajuda, obrigatorio } of itens)
  console.log((ok ? '[ok]     ' : obrigatorio ? '[falta]  ' : '[opcional] ') + nome + (ok ? '' : '\n         ' + ajuda));
const faltam = itens.filter(i => !i.ok && i.obrigatorio).length;
console.log(faltam ? '\nFalta resolver ' + faltam + '. Depois rode de novo: npm run checar' : '\nTudo pronto. Peça um vídeo para a sua IA.');
process.exitCode = faltam ? 1 : 0;
