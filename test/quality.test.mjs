import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { sampleTimes } from '../capture.mjs';
import { isFreeLicense } from '../photos.mjs';
import { findBrowser } from '../browser.mjs';
import { envelope } from '../voice/envelope.mjs';

const root = new URL('..', import.meta.url);

test('Photo search accepts open licenses and refuses restricted ones', () => {
  for (const l of ['Public domain', 'CC0', 'CC BY 4.0', 'CC BY-SA 3.0', 'CC BY-SA 2.0 de']) assert.equal(isFreeLicense(l), true, l);
  for (const l of ['CC BY-NC 4.0', 'CC BY-ND 2.0', 'CC BY-NC-SA 3.0', 'Fair use', '']) assert.equal(isFreeLicense(l), false, l);
});

test('The sheet uses one frame per scene and falls back to samples when marks are few', () => {
  assert.deepEqual(sampleTimes(10_000, [], [1000, 2000, 3000, 4000, 5000]), [0, 1000, 2000, 3000, 4000, 5000, 9800]);
  assert.equal(sampleTimes(12_000, [], [3000]).length, 12);
  assert.equal(sampleTimes(90_000, [], Array.from({ length: 60 }, (_, i) => i * 1000)).length, 24);
});

test('A browser the user already has works when the skill has none', () => {
  const before = { a: process.env.CHROMIUM, b: process.env.CHROMIUM_EXECUTABLE_PATH };
  delete process.env.CHROMIUM; delete process.env.CHROMIUM_EXECUTABLE_PATH;
  try {
    assert.match(findBrowser(p => /Google.Chrome.app\/Contents\/MacOS\/Google Chrome$|chrome\.exe$|google-chrome$/i.test(p) && !/ms-playwright/.test(p)), /chrome/i);
    assert.equal(findBrowser(() => false), undefined);
  } finally { if (before.a) process.env.CHROMIUM = before.a; if (before.b) process.env.CHROMIUM_EXECUTABLE_PATH = before.b; }
});

test('The envelope goes from zero in silence to one in speech', () => {
  const v = envelope(Float32Array.from({ length: 48000 }, (_, i) => i < 24000 ? 0 : .5 * Math.sin(i / 9)));
  assert.equal(v.length, 30); assert.equal(v[2], 0); assert.ok(v[25] > .9);
});

test('Captions respect sentence ends and the letter limit', () => {
  const w = vm.createContext({ window: {} });
  vm.runInContext(readFileSync(new URL('formats/explainer/engine/engine.js', root), 'utf8'), w);
  const words = "It is not smoke. It is a cloud of ice made by the plane's own engine, way up there.".split(' ').map((p, k) => ({ w: p, i: k * .3, f: k * .3 + .25 }));
  const texts = w.window.Explainer.captionBlocks(words).map(b => b.words.map(p => p.w).join(' '));
  assert.equal(texts[0], 'It is not smoke.');
  assert.ok(texts.every(x => x.length <= 35), texts.join(' | '));
});

for (const format of ['explainer', 'cartoon', 'board-16x9', 'board-9x16', 'map', 'iceberg'])
  test('A new ' + format + ' project points to files that exist', () => {
    const name = 'automatic-test-' + format, dir = new URL('projects/' + name + '/', root);
    rmSync(dir, { recursive: true, force: true });
    try {
      const r = spawnSync(process.execPath, ['new.mjs', name, '--format', format, '--lang', 'pt'], { cwd: root, encoding: 'utf8' });
      assert.equal(r.status, 0, r.stderr);
      const html = readFileSync(new URL('index.html', dir), 'utf8');
      assert.match(html, /<html lang="pt-BR">/);
      const locals = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => m[1]).filter(s => !s.includes("'") && !/^(words|envelope|directions)\.js$/.test(s));
      for (const s of locals) assert.ok(existsSync(new URL(s, dir)), s);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
