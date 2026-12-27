import assert from 'node:assert/strict';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { servidor } from './captura.mjs';

const raiz = fileURLToPath(new URL('.', import.meta.url));
const http = servidor(raiz);
http.listen(0, '127.0.0.1');
await once(http, 'listening');
const origem = 'http://127.0.0.1:' + http.address().port;
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM || process.env.CHROMIUM_EXECUTABLE_PATH });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const erros = [];
  const imagens = new Set();
  page.on('pageerror', erro => erros.push(erro.message));
  page.on('response', res => {
    if (res.status() >= 400 && !res.url().endsWith('/favicon.ico')) erros.push('HTTP ' + res.status() + ': ' + res.url());
    if (res.request().resourceType() === 'image') imagens.add(new URL(res.url()).pathname);
  });
  await page.goto(origem + '/exemplos/');
  const links = await page.locator('main a').evaluateAll(lista => lista.map(a => a.getAttribute('href')));
  assert.equal(links.length, 5, 'A lista deve abrir os cinco exemplos.');
  for (const link of links) {
    await page.goto(origem + '/exemplos/');
    await page.locator('main a[href="' + link + '"]').click();
    await page.waitForFunction(() => window.__filmSeek);
    await page.evaluate(async () => { if (window.READY) await window.READY; });
    await page.keyboard.press('Space');
    await page.waitForFunction(() => document.querySelector('audio').currentTime > 0);
    await page.keyboard.press('Space');
    assert.equal(await page.locator('audio').evaluate(a => a.paused), true);
    if (await page.locator('#bar').count()) {
      await page.locator('#bar').fill('0.5');
      await page.locator('#bar').dispatchEvent('input');
      assert.ok(await page.evaluate(() => Math.abs(window.NOW - window.DURATION / 2) < .1));
    } else {
      await page.locator('audio').evaluate(a => { a.currentTime = a.duration / 2; });
      await page.waitForFunction(() => !document.querySelector('audio').seeking);
    }
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Sem transbordamento horizontal: ' + JSON.stringify(await page.evaluate(() => ({ largura: innerWidth, documento: document.documentElement.scrollWidth, elementos: [...document.querySelectorAll('canvas,#ui,input,span')].map(e => ({ id:e.id, largura:e.getBoundingClientRect().width, transform:getComputedStyle(e).transform, minWidth:getComputedStyle(e).minWidth })) }))));
    }
    const tamanho = await page.evaluate(() => window.SIZE || [1920, 1080]);
    await page.setViewportSize({ width: tamanho[0], height: tamanho[1] });
    await page.evaluate(() => window.__filmExportMode());
    const alvo = await page.evaluate(() => window.__filmTotal() * .4);
    await page.evaluate(t => window.__filmSeek(t), alvo);
    const primeiro = await page.screenshot();
    await page.evaluate(t => window.__filmSeek(t), alvo + 1000);
    await page.evaluate(t => window.__filmSeek(t), alvo);
    assert.ok(primeiro.equals(await page.screenshot()), 'Buscar para trás preserva o mesmo quadro: ' + link);
    assert.deepEqual(erros, []);
    console.log('Prévia, áudio, navegação, proporção e busca determinística: ' + link);
  }
  const resposta = await page.request.get(origem + '/.env');
  assert.ok([403, 404].includes(resposta.status()), 'O servidor não entrega a chave.');
  console.log('Poses carregadas: ' + [...imagens].filter(p => p.includes('/poses/')).map(p => p.split('/').at(-1)).sort().join(', '));
} finally {
  await browser?.close();
  http.closeAllConnections();
  http.close();
}
