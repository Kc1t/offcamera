import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { lerEventos, alinhar, lerChave, montarCorpo } from '../voz/narrar.mjs';

test('O SSE junta o áudio e soma o deslocamento de cada trecho aos dois tempos', () => {
  const eventos = [
    { chunk_seq: 0, chunk_audio_offset_sec: 0, audio_base64: 'YQ==',
      alignment: { segments: [{ text: 'Olá', start: 0, end: .5 }] } },
    { chunk_seq: 1, chunk_audio_offset_sec: 2, audio_base64: 'Yg==',
      alignment: { segments: [{ text: 'mundo', start: .25, end: .75 }] } },
  ];
  const sse = eventos.map(e => 'event: chunk\r\ndata: ' + JSON.stringify(e)).join('\r\n\r\n');
  const { audio, segmentos } = lerEventos(sse);
  assert.equal(audio.toString(), 'ab');
  assert.deepEqual(segmentos, [{ w: 'Olá', i: 0, f: .5 }, { w: 'mundo', i: 2.25, f: 2.75 }]);
});

test('A resposta sem áudio ou sem alinhamento interrompe a geração', () => {
  assert.throws(() => lerEventos(''), /áudio/);
  assert.throws(() => lerEventos('data: {"audio_base64":"YQ=="}'), /alinhamento/);
});

test('O alinhamento retira falantes, direções e tags e preserva a pontuação', () => {
  const texto = '<|speaker:0|>[baixo] <emphasis level="strong">Olá</emphasis>!\n<|speaker:1|>[curioso] Você?';
  const segmentos = [{ w: 'olá', i: 0, f: .5 }, { w: 'você', i: 1, f: 2 }];
  assert.deepEqual(alinhar(texto, segmentos), [{ w: 'Olá!', i: 0, f: .5 }, { w: 'Você?', i: 1, f: 2 }]);
});

test('O leitor de .env reconhece aspas, comentários e linhas do Windows', () => {
  assert.equal(lerChave('# FISH_API_KEY=ignorada\r\nFISH_API_KEY = "abc=123" # local\r\n'), 'abc=123');
  assert.equal(lerChave("FISH_API_KEY='teste'"), 'teste');
  assert.equal(lerChave('FISH_API_KEY=valor'), 'valor');
  assert.equal(lerChave('OUTRA=valor'), undefined);
});

test('Uma voz produz um identificador simples', () => {
  assert.deepEqual(montarCorpo('Olá!', 'a'), { text: 'Olá!', format: 'mp3', reference_id: 'a' });
});

test('Duas vozes preservam a ordem dos falantes', () => {
  assert.deepEqual(montarCorpo('Oi', 'a,b').reference_id, ['a', 'b']);
});

test('Uma voz vazia ou um falante sem voz falha antes do envio', () => {
  assert.throws(() => montarCorpo('Oi', 'a,'), /voz/);
  assert.throws(() => montarCorpo('<|speaker:1|>Oi', 'a'), /falante/i);
});

test('O modo seco mostra custo, modelo e vozes sem expor a chave', () => {
  const pasta = fileURLToPath(new URL('../', import.meta.url));
  const chave = 'valor-ficticio-para-o-teste';
  for (const modelo of ['s3-pro', 's3-pro-free']) {
    const args = ['voz/narrar.mjs', 'exemplos/sem-gravar-nada-16x9/roteiro.txt', '--vozes', 'a,b', '--seco'];
    const opcao = modelo === 's3-pro' ? [] : ['--modelo', modelo];
    const saida = execFileSync(process.execPath, [...args, ...opcao], {
      cwd: pasta, encoding: 'utf8', windowsHide: true,
      env: { ...process.env, FISH_API_KEY: chave },
    });
    assert.ok(!saida.includes(chave));
    assert.ok(!saida.includes('Authorization'));
    const pedido = JSON.parse(saida.slice(saida.indexOf('{')));
    assert.equal(pedido.headers.model, modelo);
    assert.deepEqual(pedido.body.reference_id, ['a', 'b']);
    const bytes = Buffer.byteLength(pedido.body.text);
    assert.ok(saida.includes(bytes + ' bytes UTF-8'));
    assert.ok(saida.includes((bytes * 15 / 1_000_000).toFixed(6).replace('.', ',')));
  }
});
