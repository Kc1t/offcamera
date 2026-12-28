import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { parseEvents, align, parseKey, buildBody } from '../voice/narrate.mjs';

test('The SSE stream joins the audio and adds each chunk offset to both times', () => {
  const events = [
    { chunk_seq: 0, chunk_audio_offset_sec: 0, audio_base64: 'YQ==',
      alignment: { segments: [{ text: 'Olá', start: 0, end: .5 }] } },
    { chunk_seq: 1, chunk_audio_offset_sec: 2, audio_base64: 'Yg==',
      alignment: { segments: [{ text: 'mundo', start: .25, end: .75 }] } },
  ];
  const sse = events.map(e => 'event: chunk\r\ndata: ' + JSON.stringify(e)).join('\r\n\r\n');
  const { audio, segments } = parseEvents(sse);
  assert.equal(audio.toString(), 'ab');
  assert.deepEqual(segments, [{ w: 'Olá', i: 0, f: .5 }, { w: 'mundo', i: 2.25, f: 2.75 }]);
});

test('A response without audio or alignment stops the run', () => {
  assert.throws(() => parseEvents(''), /audio/);
  assert.throws(() => parseEvents('data: {"audio_base64":"YQ=="}'), /alignment/);
});

test('The alignment drops speakers, directions and tags and keeps punctuation', () => {
  const text = '<|speaker:0|>[baixo] <emphasis level="strong">Olá</emphasis>!\n<|speaker:1|>[curioso] Você?';
  const segments = [{ w: 'olá', i: 0, f: .5 }, { w: 'você', i: 1, f: 2 }];
  assert.deepEqual(align(text, segments), [{ w: 'Olá!', i: 0, f: .5 }, { w: 'Você?', i: 1, f: 2 }]);
});

test('The .env reader handles quotes, comments and Windows lines', () => {
  assert.equal(parseKey('# FISH_API_KEY=ignored\r\nFISH_API_KEY = "abc=123" # local\r\n'), 'abc=123');
  assert.equal(parseKey("FISH_API_KEY='test'"), 'test');
  assert.equal(parseKey('FISH_API_KEY=value'), 'value');
  assert.equal(parseKey('OTHER=value'), undefined);
});

test('One voice gives a plain identifier', () => {
  assert.deepEqual(buildBody('Olá!', 'a'), { text: 'Olá!', format: 'mp3', reference_id: 'a' });
});

test('Two voices keep the speaker order', () => {
  assert.deepEqual(buildBody('Oi', 'a,b').reference_id, ['a', 'b']);
});

test('An empty voice or a speaker without a voice fails before sending', () => {
  assert.throws(() => buildBody('Oi', 'a,'), /voice/);
  assert.throws(() => buildBody('<|speaker:1|>Oi', 'a'), /speaker/i);
});

test('The dry run shows cost, model and voices without exposing the key', () => {
  const dir = fileURLToPath(new URL('../', import.meta.url));
  const key = 'made-up-value-for-the-test';
  for (const template of ['s3-pro', 's3-pro-free']) {
    const args = ['voice/narrate.mjs', 'examples/nothing-recorded-16x9/script.txt', '--voices', 'a,b', '--dry-run'];
    const option = template === 's3-pro' ? [] : ['--model', template];
    const out = execFileSync(process.execPath, [...args, ...option], {
      cwd: dir, encoding: 'utf8', windowsHide: true,
      env: { ...process.env, FISH_API_KEY: key },
    });
    assert.ok(!out.includes(key));
    assert.ok(!out.includes('Authorization'));
    const requested = JSON.parse(out.slice(out.indexOf('{')));
    assert.equal(requested.headers.model, template);
    assert.deepEqual(requested.body.reference_id, ['a', 'b']);
    const bytes = Buffer.byteLength(requested.body.text);
    assert.ok(out.includes(bytes + ' UTF-8 bytes'));
    assert.ok(out.includes((bytes * 15 / 1_000_000).toFixed(6)));
  }
});
