import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { pipeline } from 'node:stream/promises';
import { join, resolve } from 'node:path';
import { comFilme } from './captura.mjs';

const FPS = 30;
const MS = 1000;
const FFMPEG = process.env.FFMPEG || 'ffmpeg';

async function renderizar() {
  const [entrada = 'projeto/index.html', destino, ...extras] = process.argv.slice(2);
  if (extras.length || (destino && !/\.mp4$/i.test(destino)))
    throw new Error('Uso: node render.mjs [projeto/index.html] [filme.mp4]');
  const teste = spawnSync(FFMPEG, ['-version'], { windowsHide: true, stdio: 'ignore' });
  if (teste.status !== 0) throw new Error('FFmpeg indisponível. Instale o ffmpeg e adicione-o ao PATH.');
  await comFilme(entrada, async ({ pagina, pasta, total, capturar }) => {
    const audio = await pagina.locator('audio').getAttribute('src');
    if (!audio) throw new Error('A página precisa indicar o arquivo de narração.');
    const saida = destino ? resolve(destino) : join(pasta, 'filme.mp4');
    const quantidade = Math.ceil(total * FPS / MS);
    async function* quadros() {
      for (let i = 0; i < quantidade; i++) yield await capturar(i * MS / FPS);
    }
    const ffmpeg = spawn(FFMPEG, [
      '-hide_banner', '-loglevel', 'error', '-n',
      '-f', 'image2pipe', '-framerate', String(FPS), '-vcodec', 'png', '-i', 'pipe:0',
      '-i', resolve(pasta, decodeURIComponent(audio)), '-map', '0:v', '-map', '1:a',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart',
      '-shortest', saida,
    ], { stdio: ['pipe', 'ignore', 'inherit'], windowsHide: true });
    const [resultado, fim] = await Promise.allSettled([pipeline(quadros(), ffmpeg.stdin), once(ffmpeg, 'close')]);
    if (fim.status === 'rejected') throw fim.reason;
    if (resultado.status === 'rejected' && resultado.reason.code !== 'EPIPE') throw resultado.reason;
    if (fim.value[0] !== 0) throw new Error('Falha no FFmpeg. Confira o áudio e se a saída já existe.');
    console.log('Vídeo salvo em ' + saida + ' (' + quantidade + ' quadros a ' + FPS + ' fps).');
  });
}

renderizar().catch(erro => {
  console.error('Erro: ' + erro.message);
  process.exitCode = 1;
});
