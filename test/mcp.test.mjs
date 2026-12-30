import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { joinSegments, readSegments, splitScript } from '../voice/mcp.mjs';
import { align } from '../voice/narrate.mjs';
import { RATE, askedPauses, tighten } from '../voice/pauses.mjs';

const plain = text => text.replace(/<\|speaker:\d+\|>|\[[^\]]*\]/g, ' ').split(/\s+/).filter(Boolean).join(' ');
const bytes = text => Buffer.byteLength(text);

test('Every example fits the free limit without losing a word', () => {
  const root = new URL('../examples/', import.meta.url);
  for (const dir of readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory())) {
    const text = readFileSync(new URL(dir.name + '/script.txt', root), 'utf8');
    const parts = splitScript(text, 500);
    assert.ok(parts.every(p => bytes(p) <= 500), dir.name);
    assert.equal(plain(parts.join(' ')), plain(text), dir.name);
  }
});

test('A new part keeps the speaker and the direction', () => {
  const parts = splitScript('<|speaker:1|>[calm] First sentence here. Second sentence here.', 45);
  assert.deepEqual(parts, ['<|speaker:1|>[calm] First sentence here.', '<|speaker:1|>[calm]Second sentence here.']);
  assert.throws(() => splitScript('One sentence that is far too long.', 10), /Split it/);
});

test('The second part starts where the first audio ends', () => {
  const part = segments => ({ seconds: 2, segments: readSegments({ segments }) });
  const joined = joinSegments([part([['One', 0.1, 0.5]]), part([['Two', 0.2, 0.6]])]);
  assert.deepEqual(joined.map(w => [w.w, w.i, w.f]), [['One', 0.1, 0.5], ['Two', 2.2, 2.6]]);
  assert.throws(() => joinSegments([part([['Late', 0.1, 9]])]), /longer than its audio/);
  assert.throws(() => joinSegments([part([['B', 1, 1.2], ['A', 0, 0.2]])]), /out of order/);
  assert.throws(() => readSegments({}), /no word times/);
});

test('A word that Fish splits comes back whole', () => {
  const segments = [{ w: 'Um', i: 0, f: 1 }, { w: 'e', i: 1, f: 2 }, { w: 'mail', i: 2, f: 3 }, { w: 'avisa', i: 3, f: 4 }];
  assert.deepEqual(align('[contido] Um e-mail avisa:', segments), [{ w: 'Um', i: 0, f: 1 }, { w: 'e-mail', i: 1, f: 3 }, { w: 'avisa:', i: 3, f: 4 }]);
});

test('Silences shrink, words follow the audio and an asked pause stays', () => {
  const second = RATE, pcm = new Int16Array(4 * second);
  const voice = (from, to) => { for (let k = from * second; k < to * second; k++) pcm[k] = k % 2 ? 9000 : -9000; };
  voice(0, 1); voice(3, 4);
  const words = [{ w: 'One', i: 0, f: 1 }, { w: 'two', i: 3, f: 4 }];
  const cut = tighten(pcm, words);
  assert.ok(Math.abs(cut.words[1].i - 1.18) < 0.02, String(cut.words[1].i));
  assert.ok(cut.pcm[Math.round((cut.words[1].i + 0.1) * RATE)] !== 0);
  const asked = tighten(pcm, words, askedPauses('One [pause] two'));
  assert.ok(Math.abs(asked.words[1].i - 1.7) < 0.02, String(asked.words[1].i));
});
