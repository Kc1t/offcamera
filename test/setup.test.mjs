import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { editors, prepareEnv } from '../setup.mjs';

test('Setup creates an empty .env and never overwrites a key', () => {
  const dir = mkdtempSync(join(tmpdir(), 'offcamera-setup-'));
  try {
    writeFileSync(join(dir, '.env.example'), 'FISH_API_KEY=\n');
    const file = prepareEnv(dir);
    assert.equal(readFileSync(file, 'utf8'), 'FISH_API_KEY=\n');
    writeFileSync(file, 'FISH_API_KEY=mine\n');
    prepareEnv(dir);
    assert.equal(readFileSync(file, 'utf8'), 'FISH_API_KEY=mine\n');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('Setup opens VS Code after the equals sign and falls back to the system editor', () => {
  const line = readFileSync(new URL('../.env.example', import.meta.url), 'utf8').split('\n')[0];
  for (const platform of ['darwin', 'linux', 'win32']) {
    const list = editors('/a b/.env', { platform, env: { HOME: '/home', LOCALAPPDATA: '/local' }, exists: () => true });
    assert.equal(list[0].name, 'VS Code', platform);
    assert.deepEqual(list[0].args, ['-n', '-g', '/a b/.env:1:' + (line.length + 1)], platform);
    assert.ok(list.at(-1).args.includes('/a b/.env') && list.at(-1).name !== 'VS Code', platform);
  }
  assert.deepEqual(editors('/x/.env', { platform: 'win32', env: { LOCALAPPDATA: '/local' }, exists: () => false }).map(e => e.name), ['Notepad']);
});
