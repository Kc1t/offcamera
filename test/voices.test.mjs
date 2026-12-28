import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { defaultVoices, languageOf, resolveVoices } from '../voice/narrate.mjs';

const VOICES = JSON.parse(readFileSync(new URL('../voice/voices.json', import.meta.url), 'utf8'));

test('A voice name becomes an ID, and an ID goes straight through', () => {
  assert.equal(resolveVoices('Narrador, abc'), '1d8cb595b6284ff7aa7e8fec7b93249d,abc');
  assert.equal(resolveVoices('narrator'), VOICES.narrator.id);
});

test('Every voice has a valid ID and a language', () => {
  for (const [name, v] of Object.entries(VOICES)) { assert.match(v.id, /^[0-9a-f]{32}$/, name); assert.match(v.lang, /^(en|pt)$/, name); }
});

test('The script language picks the default voices', () => {
  assert.equal(languageOf('<|speaker:0|>[sério] Thirteen works left the museum.'), 'en');
  assert.equal(defaultVoices('Thirteen works left the museum.'), 'narrator');
  assert.equal(defaultVoices('Treze obras sumiram de um museu com dois guardas em uma noite.'), 'narrador');
  assert.equal(defaultVoices('<|speaker:0|>Hello <|speaker:1|>Hi'), 'narrator,second');
  assert.throws(() => defaultVoices('<|speaker:2|>Hi'), /3 speakers/);
});
