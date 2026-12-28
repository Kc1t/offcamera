import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleTimes } from '../capture.mjs';

test('The default sheet spreads twelve samples at the centre of equal intervals', () => {
  assert.deepEqual(sampleTimes(12000, []), Array.from({ length: 12 }, (_, i) => i * 1000 + 500));
});

test('Capture keeps the requested order and rejects times outside the film', () => {
  assert.deepEqual(sampleTimes(4000, ['3000', '0']), [3000, 0]);
  for (const value of ['-1', '4001', 'abc', '']) assert.throws(() => sampleTimes(4000, [value]), /Invalid time/);
});
