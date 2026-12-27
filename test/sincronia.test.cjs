const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function carregar(palavras) {
  const contexto = vm.createContext({ window: { PALAVRAS: palavras } });
  const executar = nome => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', nome), 'utf8'), contexto);
  executar('formatos/explicativo/motor/motor.js');
  if (!palavras) executar('exemplos/sem-gravar-nada-16x9/palavras.js');
  executar('exemplos/sem-gravar-nada-16x9/sincronia.js');
  return contexto.window;
}

test('As entradas seguem a narração até a revelação, distinguindo as duas ocorrências de nada', () => {
  const { marcarCenas } = carregar();
  assert.deepEqual({...marcarCenas()}, {
    data: 0, ficha: 1980, carimbo: 4580, titulo: 5720, video: 6800,
    nada: 8260, pergunta: 8720, voz: 9760, edicao: 10580,
    texto: 11860, fluxo: 12760, narrado: 13900, corte: 14560, cada: 15560,
    cena: 15840, entrando: 16180, na: 16660, palavra: 16820, certa: 17040, recuo: 17940,
    pasta: 18900, prova: 20180, limpa: 21420, revela: 22340, agora: 23040
  });
});
test('Aceita w e p, ignora caixa, acento e pontuação e conta ocorrências desde 1', () => {
  const { em } = carregar([{ w: 'PAÍS,', i: 0, f: .3 }, { p: 'país.', i: .7, f: 1 }]);
  assert.equal(em('pais'), 0);
  assert.equal(em('País', 2), .7);
});

test('Uma palavra ausente ou uma ocorrência inválida interrompe a montagem', () => {
  const { em } = carregar();
  assert.throws(() => em('ausente'), /ausente/);
  assert.throws(() => em('prova', 0), /ocorrência/);
  assert.throws(() => em('nada', 99), /nada/);
});
