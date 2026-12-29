import { createServer } from 'node:http';
import { createReadStream, realpathSync, statSync } from 'node:fs';
import { basename, dirname, extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { findBrowser } from './browser.mjs';

const SAMPLES = 12, MAX_FRAMES = 24;
const HOST = '127.0.0.1';
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg',
  '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.wav': 'audio/wav', '.gif': 'image/gif',
};

export function sampleTimes(total, values, marks = []) {
  if (!values.length) {
    const list = [...new Set([0, ...marks.filter(t => t > 0 && t < total), Math.round(total - 200)])].sort((a, b) => a - b);
    if (list.length < 6) return Array.from({ length: SAMPLES }, (_, i) => Math.round(total * (i + .5) / SAMPLES));
    const n = Math.min(list.length, MAX_FRAMES);
    return Array.from({ length: n }, (_, i) => list[Math.round(i * (list.length - 1) / (n - 1))]);
  }
  return values.map(value => {
    const ms = Number(value);
    if (!value.trim() || !Number.isFinite(ms) || ms < 0 || ms > total)
      throw new Error('Invalid time in milliseconds: ' + value);
    return ms;
  });
}

export function createFileServer(dir) {
  const root = fileURLToPath(new URL('.', import.meta.url));
  return createServer((req, res) => {
    try {
      const requested = decodeURIComponent(new URL(req.url, 'http://' + HOST).pathname);
      if (requested === '/favicon.ico') return res.writeHead(204).end();
      const route = requested.endsWith('/') ? requested + 'index.html' : requested;
      const prefix = route.startsWith('/project/') ? '/project/' : '/';
      const base = prefix === '/project/' ? dir : root;
      const file = realpathSync.native(resolve(base, route.slice(prefix.length)));
      const local = relative(base, file);
      const type = TYPES[extname(file).toLowerCase()];
      if (!type || isAbsolute(local) || local.split(sep).some(p => p.startsWith('.')) || local.split(sep).includes('node_modules'))
        return res.writeHead(403).end();
      const { size } = statSync(file);
      const band = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
      const start = band ? Number(band[1]) : 0;
      const end = band?.[2] ? Math.min(size - 1, Number(band[2])) : size - 1;
      if (start > end) return res.writeHead(416, { 'Content-Range': 'bytes */' + size }).end();
      if (band) res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + size);
      res.writeHead(band ? 206 : 200, {
        'Content-Type': type, 'Content-Length': end - start + 1, 'Accept-Ranges': 'bytes',
      });
      const stream = createReadStream(file, { start, end });
      res.on('close', () => stream.destroy());
      stream.on('error', error => res.destroy(error)).pipe(res);
    } catch {
      res.writeHead(404).end();
    }
  });
}

export async function withFilm(input, run) {
  if (!input) throw new Error('Pass the path to index.html.');
  const file = realpathSync.native(input);
  const dir = dirname(file);
  const http = createFileServer(dir);
  http.listen(0, HOST);
  await once(http, 'listening');
  let browser;
  try {
    browser = await chromium.launch({ headless: true, executablePath: findBrowser() });
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error));
    page.on('console', msg => { if (msg.type() === 'error') errors.push(new Error(msg.text())); });
    page.on('response', res => { if (res.status() >= 400 && !res.url().endsWith('/favicon.ico')) errors.push(new Error('HTTP ' + res.status() + ': ' + res.url())); });
    const root = fileURLToPath(new URL('.', import.meta.url));
    const local = relative(root, file);
    const route = local.startsWith('..') || isAbsolute(local) ? 'project/' + basename(file) : local.split(sep).join('/');
    const url = 'http://' + HOST + ':' + http.address().port + '/' + route.split('/').map(encodeURIComponent).join('/');
    await page.goto(url);
    if (errors.length) throw errors[0];
    await page.waitForFunction(() => window.__filmSeek || document.querySelector('#error')?.textContent);
    const { warnings, marks, total, size, engine } = await page.evaluate(async () => {
      const error = document.querySelector('#error')?.textContent;
      if (error) throw new Error(error);
      if (window.READY) await window.READY;
      await document.fonts.ready;
      await window.__filmExportMode();
      return { warnings: window.WARNINGS || [], marks: (window.MARKS || []).map(t => Math.round(t * 1000)), total: window.__filmTotal(), size: window.SIZE || [1920, 1080], engine: window.FILM ? 'mural' : 'explainer' };
    });
    if (!Number.isFinite(total) || total <= 0) throw new Error('Invalid duration.');
    await page.setViewportSize({ width: size[0], height: size[1] });
    async function capture(ms, path) {
      await page.evaluate(t => window.__filmSeek(t), ms);
      if (errors.length) throw errors[0];
      return page.screenshot({ type: 'png', path });
    }
    return await run({ page, warnings, marks, total, dir, capture, size, engine });
  } finally {
    http.close();
    http.closeAllConnections();
    await browser?.close();
  }
}
