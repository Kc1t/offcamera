import { createServer } from 'node:http';
import { createReadStream, realpathSync, statSync } from 'node:fs';
import { basename, dirname, extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';
import { chromium } from 'playwright';

const AMOSTRAS = 12;
const HOST = '127.0.0.1';
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg',
  '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.wav': 'audio/wav', '.gif': 'image/gif',
};

export function instantes(total, valores) {
  if (!valores.length) return Array.from({ length: AMOSTRAS }, (_, i) => Math.round(total * (i + .5) / AMOSTRAS));
  return valores.map(valor => {
    const ms = Number(valor);
    if (!valor.trim() || !Number.isFinite(ms) || ms < 0 || ms > total)
      throw new Error('Instante inválido em milissegundos: ' + valor);
    return ms;
  });
}

export function servidor(pasta) {
  const raiz = fileURLToPath(new URL('.', import.meta.url));
  return createServer((req, res) => {
    try {
      const pedido = decodeURIComponent(new URL(req.url, 'http://' + HOST).pathname);
      const caminho = pedido.endsWith('/') ? pedido + 'index.html' : pedido;
      const prefixo = caminho.startsWith('/projeto/') ? '/projeto/' : '/';
      const base = prefixo === '/projeto/' ? pasta : raiz;
      const arquivo = realpathSync.native(resolve(base, caminho.slice(prefixo.length)));
      const local = relative(base, arquivo);
      const tipo = TIPOS[extname(arquivo).toLowerCase()];
      if (!tipo || isAbsolute(local) || local.split(sep).some(p => p.startsWith('.')) || local.split(sep).includes('node_modules'))
        return res.writeHead(403).end();
      const { size } = statSync(arquivo);
      const faixa = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
      const start = faixa ? Number(faixa[1]) : 0;
      const end = faixa?.[2] ? Math.min(size - 1, Number(faixa[2])) : size - 1;
      if (start > end) return res.writeHead(416, { 'Content-Range': 'bytes */' + size }).end();
      if (faixa) res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + size);
      res.writeHead(faixa ? 206 : 200, {
        'Content-Type': tipo, 'Content-Length': end - start + 1, 'Accept-Ranges': 'bytes',
      });
      const stream = createReadStream(arquivo, { start, end });
      res.on('close', () => stream.destroy());
      stream.on('error', erro => res.destroy(erro)).pipe(res);
    } catch {
      res.writeHead(404).end();
    }
  });
}

export async function comFilme(entrada, executar) {
  if (!entrada) throw new Error('Informe o caminho do index.html.');
  const arquivo = realpathSync.native(entrada);
  const pasta = dirname(arquivo);
  const http = servidor(pasta);
  http.listen(0, HOST);
  await once(http, 'listening');
  let navegador;
  try {
    navegador = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || process.env.CHROMIUM });
    const pagina = await navegador.newPage({ viewport: { width: 1920, height: 1080 } });
    const erros = [];
    pagina.on('pageerror', erro => erros.push(erro));
    pagina.on('console', msg => { if (msg.type() === 'error') erros.push(new Error(msg.text())); });
    pagina.on('response', res => { if (res.status() >= 400 && !res.url().endsWith('/favicon.ico')) erros.push(new Error('HTTP ' + res.status() + ': ' + res.url())); });
    const raiz = fileURLToPath(new URL('.', import.meta.url));
    const local = relative(raiz, arquivo);
    const caminho = local.startsWith('..') || isAbsolute(local) ? 'projeto/' + basename(arquivo) : local.split(sep).join('/');
    const url = 'http://' + HOST + ':' + http.address().port + '/' + caminho.split('/').map(encodeURIComponent).join('/');
    await pagina.goto(url);
    if (erros.length) throw erros[0];
    await pagina.waitForFunction(() => window.__filmSeek || document.querySelector('#erro')?.textContent);
    const { total, tamanho, motor } = await pagina.evaluate(async () => {
      const erro = document.querySelector('#erro')?.textContent;
      if (erro) throw new Error(erro);
      if (window.READY) await window.READY;
      await document.fonts.ready;
      await window.__filmExportMode();
      return { total: window.__filmTotal(), tamanho: window.SIZE || [1920, 1080], motor: window.FILM ? 'mural' : 'explicativo' };
    });
    if (!Number.isFinite(total) || total <= 0) throw new Error('Duração inválida.');
    await pagina.setViewportSize({ width: tamanho[0], height: tamanho[1] });
    async function capturar(ms, path) {
      await pagina.evaluate(t => window.__filmSeek(t), ms);
      if (erros.length) throw erros[0];
      return pagina.screenshot({ type: 'png', path });
    }
    return await executar({ pagina, total, pasta, capturar, tamanho, motor });
  } finally {
    http.close();
    http.closeAllConnections();
    await navegador?.close();
  }
}
