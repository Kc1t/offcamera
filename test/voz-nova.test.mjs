import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { montarCorpo, unificarPalavras } from '../voz/narrar.mjs';

test('A velocidade documentada é enviada à Fish e rejeita fatores fora da faixa', () => {
  assert.equal(montarCorpo('Olá', 'a,b', 1.1).prosody.speed, 1.1);
  for (const fator of [0, -1, NaN, Infinity, 2.1]) {
    assert.throws(() => montarCorpo('Olá', 'a', fator), /velocidade/i);
  }
});

test('As mesmas palavras alimentam os dois motores sem alterar os tempos', () => {
  const entrada = [{ w: 'Olá!', i: 0.2, f: 0.7 }];
  assert.deepEqual(unificarPalavras(entrada), [{ w: 'Olá!', p: 'Olá!', i: 0.2, f: 0.7 }]);
  assert.deepEqual(entrada, [{ w: 'Olá!', i: 0.2, f: 0.7 }]);
  assert.throws(() => unificarPalavras([{ w: '', i: 1, f: 0 }]), /palavra|tempo/i);
});

test('O apelido voz funciona no modo seco sem chave e sem gerar áudio', () => {
  const script = fileURLToPath(new URL('../voz/narrar.mjs', import.meta.url));
  const roteiro = fileURLToPath(new URL('../exemplos/capital-one-9x16/roteiro.txt', import.meta.url));
  const saida = execFileSync(process.execPath, [script, roteiro, '--voz', 'a', '--velocidade', '1.1', '--seco'], { encoding: 'utf8' });
  const pedido = JSON.parse(saida.slice(saida.indexOf('{')));
  assert.equal(pedido.body.reference_id, 'a');
  assert.equal(pedido.body.prosody.speed, 1.1);
});
