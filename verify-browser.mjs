import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { findBrowser } from './browser.mjs';
import { createFileServer } from './capture.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const http = createFileServer(root);
http.listen(0, '127.0.0.1');
await once(http, 'listening');
const origin = 'http://127.0.0.1:' + http.address().port;
let browser;
try {
  browser = await chromium.launch({ executablePath: findBrowser() });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  const images = new Set();
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', res => {
    if (res.status() >= 400 && !res.url().endsWith('/favicon.ico')) errors.push('HTTP ' + res.status() + ': ' + res.url());
    if (res.request().resourceType() === 'image') images.add(new URL(res.url()).pathname);
  });
  await page.goto(origin + '/examples/');
  const links = await page.locator('main a').evaluateAll(list => list.map(a => a.getAttribute('href')));
  assert.equal(links.length, readdirSync(new URL('examples/', import.meta.url), { withFileTypes: true }).filter(d => d.isDirectory()).length, 'The list must open every example.');
  for (const link of links) {
    await page.goto(origin + '/examples/');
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
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'No horizontal overflow: ' + JSON.stringify(await page.evaluate(() => ({ width: innerWidth, document: document.documentElement.scrollWidth, elements: [...document.querySelectorAll('canvas,#ui,input,span')].map(e => ({ id:e.id, width:e.getBoundingClientRect().width, transform:getComputedStyle(e).transform, minWidth:getComputedStyle(e).minWidth })) }))));
    }
    const size = await page.evaluate(() => window.SIZE || [1920, 1080]);
    await page.setViewportSize({ width: size[0], height: size[1] });
    await page.evaluate(() => window.__filmExportMode());
    const target = await page.evaluate(() => window.__filmTotal() * .4);
    await page.evaluate(t => window.__filmSeek(t), target);
    const initialOne = await page.screenshot();
    await page.evaluate(t => window.__filmSeek(t), target + 1000);
    await page.evaluate(t => window.__filmSeek(t), target);
    assert.ok(initialOne.equals(await page.screenshot()), 'Seeking back gives the same frame: ' + link);
    assert.deepEqual(errors, []);
    console.log('Preview, audio, navigation, ratio and deterministic seek: ' + link);
  }
  const response = await page.request.get(origin + '/.env');
  assert.ok([403, 404].includes(response.status()), 'The server never serves the key.');
  console.log('Poses loaded: ' + [...images].filter(p => p.includes('/poses/')).map(p => p.split('/').at(-1)).sort().join(', '));
} finally {
  await browser?.close();
  http.closeAllConnections();
  http.close();
}
