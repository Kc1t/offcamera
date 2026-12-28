import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildBody, unifyWords } from '../voice/narrate.mjs';

test('The documented speed reaches Fish and out-of-range values are rejected', () => {
  assert.equal(buildBody('Olá', 'a,b', 1.1).prosody.speed, 1.1);
  for (const factor of [0, -1, NaN, Infinity, 2.1]) {
    assert.throws(() => buildBody('Olá', 'a', factor), /speed/i);
  }
});

test('The same words feed both engines without changing the times', () => {
  const input = [{ w: 'Olá!', i: 0.2, f: 0.7 }];
  assert.deepEqual(unifyWords(input), [{ w: 'Olá!', p: 'Olá!', i: 0.2, f: 0.7 }]);
  assert.deepEqual(input, [{ w: 'Olá!', i: 0.2, f: 0.7 }]);
  assert.throws(() => unifyWords([{ w: '', i: 1, f: 0 }]), /word|time/i);
});

test('The --voice alias works in a dry run, without a key or audio', () => {
  const cli = fileURLToPath(new URL('../voice/narrate.mjs', import.meta.url));
  const script = fileURLToPath(new URL('../examples/capital-one-9x16/script.txt', import.meta.url));
  const out = execFileSync(process.execPath, [cli, script, '--voice', 'a', '--speed', '1.1', '--dry-run'], { encoding: 'utf8' });
  const requested = JSON.parse(out.slice(out.indexOf('{')));
  assert.equal(requested.body.reference_id, 'a');
  assert.equal(requested.body.prosody.speed, 1.1);
});
