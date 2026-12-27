import test from 'node:test';
import assert from 'node:assert/strict';
import { instantes } from '../captura.mjs';

test('A folha padrão distribui doze amostras no centro de intervalos iguais', () => {
  assert.deepEqual(instantes(12000, []), Array.from({ length: 12 }, (_, i) => i * 1000 + 500));
});

test('A captura preserva a ordem pedida e rejeita instantes fora do filme', () => {
  assert.deepEqual(instantes(4000, ['3000', '0']), [3000, 0]);
  for (const valor of ['-1', '4001', 'abc', '']) {
    assert.throws(() => instantes(4000, [valor]), /Instante inválido/);
  }
});
