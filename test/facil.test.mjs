import test from 'node:test';
import assert from 'node:assert/strict';
import { resolverVozes, vozesPadrao } from '../voz/narrar.mjs';

test('O nome da voz vira ID, e um ID passa direto', () => {
  assert.equal(resolverVozes('Narrador, abc'), '1d8cb595b6284ff7aa7e8fec7b93249d,abc');
});

test('Sem --vozes, o roteiro com até dois falantes usa as vozes padrão', () => {
  assert.equal(vozesPadrao('Olá'), 'narrador');
  assert.equal(vozesPadrao('<|speaker:0|>Olá <|speaker:1|>Oi'), 'narrador,segunda');
  assert.throws(() => vozesPadrao('<|speaker:2|>Oi'), /3 falantes/);
});
