import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { askedPauses, decode, encode, hasFfmpeg, tighten } from './pauses.mjs';

const URL_TTS = 'https://api.fish.audio/v1/tts/stream/with-timestamp';
const MODEL = 's3-pro';
const MODELS = ['s3-pro', 's3-pro-free', 's2.1-pro', 's2.1-pro-free', 's2-pro', 'drama-3'];
const VOICES = JSON.parse(readFileSync(new URL('./voices.json', import.meta.url), 'utf8'));
const DEFAULT_VOICES = { en: 'narrator,second', pt: 'narrador,segunda' };
const PORTUGUESE = /[ãõçáéíóúâêô]|\b(?:que|uma|com|dos|das|pra)\b/gi;
const PRICE_PER_MILLION = 15;
const MILLION = 1_000_000;
// Measured on finished narrations, with the silences cut and without counting directions.
const SPOKEN_BYTES_PER_SECOND = 16;
const MIN_SPEED = 0.5;
const MAX_SPEED = 2;

export function parseKey(content) {
  const line = content.match(/^[ \t]*FISH_API_KEY[ \t]*=[ \t]*(.*)$/m);
  return line?.[1].replace(/\s*#.*$/, '').trim().replace(/^(['"])(.*)\1$/, '$2');
}

export function localKey() {
  try {
    return parseKey(readFileSync(new URL('../.env', import.meta.url), 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

export function resolveVoices(voices) {
  return voices.split(',').map(v => VOICES[v.trim().toLowerCase()]?.id ?? v.trim()).join(',');
}

export const languageOf = text => (text.replace(/<[^>]*>|\[[^\]]*\]/g, ' ').match(PORTUGUESE) ?? []).length > 1 ? 'pt' : 'en';

export function defaultVoices(text) {
  const speakers = [...text.matchAll(/<\|speaker:(\d+)\|>/g)].map(m => Number(m[1]));
  const total = Math.max(0, ...speakers) + 1;
  const defaults = DEFAULT_VOICES[languageOf(text)].split(',');
  if (total > defaults.length) throw new Error('The script has ' + total + ' speakers. Choose the voices with --voices. Available: ' + Object.keys(VOICES).join(', ') + '.');
  return defaults.slice(0, total).join(',');
}

const spoken = text => text.replace(/<[^>]*>|\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();

export const estimateSeconds = (text, speed = 1) => Buffer.byteLength(spoken(text)) / SPOKEN_BYTES_PER_SECOND / speed;

export function voicesFor(text, voices) {
  const ids = voices?.split(',').map(id => id.trim());
  if (!ids?.length || ids.some(id => !id)) throw new Error('Give every voice in --voices id0,id1.');
  for (const [, n] of text.matchAll(/<\|speaker:(\d+)\|>/g)) {
    if (!ids[Number(n)]) throw new Error('Missing voice for speaker ' + n + '.');
  }
  return ids;
}

export function buildBody(text, voices, speed) {
  const ids = voicesFor(text, voices);
  if (speed !== undefined && (!Number.isFinite(speed) || speed < MIN_SPEED || speed > MAX_SPEED))
    throw new Error('Speed must be between 0.5 and 2.');
  return { text, format: 'mp3', reference_id: ids.length === 1 ? ids[0] : ids,
    ...(speed === undefined ? {} : { prosody: { speed } }) };
}

export function unifyWords(segments) {
  return segments.map(s => {
    const word = s.w ?? s.p;
    if (typeof word !== 'string' || !word.trim()) throw new Error('Empty or invalid word.');
    if (![s.i, s.f].every(Number.isFinite) || s.i < 0 || s.f < s.i) throw new Error('Invalid time on word ' + word);
    return { ...s, w: word, p: word };
  });
}

export function markTurns(text, words) {
  const parts = text.split(/(<\|speaker:\d+\|>)/);
  let speaker = 0;
  const written = [];
  for (const part of parts) {
    const marker = part.match(/^<\|speaker:(\d+)\|>$/);
    if (marker) { speaker = Number(marker[1]); continue; }
    const clean = part.replace(/\[[^\]]*\]|<\/?[a-z][^>]*>/gi, ' ');
    for (const w of clean.split(/\s+/).filter(normalizeWord)) written.push({ w, speaker });
  }
  if (written.length !== words.length || written.some((s, i) => normalizeWord(s.w) !== normalizeWord(words[i].w))) {
    if (new Set(written.map(s => s.speaker)).size > 1)
      throw new Error('Could not split the voices: review the alignment before building scenes.');
    return words.map(s => ({ ...s, speaker }));
  }
  return words.map((s, i) => ({ ...s, speaker: written[i].speaker }));
}

export function turnsFromWords(words) {
  const turns = {};
  let previous;
  for (const p of words) {
    const key = String(p.speaker);
    if (previous !== p.speaker) (turns[key] ||= []).push([p.i, p.f]);
    else turns[key].at(-1)[1] = p.f;
    previous = p.speaker;
  }
  return turns;
}

export function parseEvents(sse) {
  if (/^event:\s*error\s*$/m.test(sse)) throw new Error('Fish stopped the stream with an error.');
  const payload = sse.split(/\r?\n/).filter(l => l.startsWith('data:'))
    .map(l => l.slice(5).trim()).filter(l => l && l !== '[DONE]');
  const events = payload.map(l => JSON.parse(l));
  const audio = Buffer.concat(events.map(e => {
    if (typeof e.audio_base64 !== 'string') throw new Error('Fish event without encoded audio.');
    return Buffer.from(e.audio_base64, 'base64');
  }));
  if (!audio.length) throw new Error('Fish sent no audio.');
  // Fish may revise the alignment of the same chunk in later events.
  const latest = new Map(events.filter(e => e.alignment).map(e => [e.chunk_seq, e]));
  const segments = [...latest.values()].sort((a, b) => a.chunk_seq - b.chunk_seq)
    .flatMap(({ chunk_audio_offset_sec: offset, alignment }) => alignment.segments.map(s => {
      if (![offset, s.start, s.end].every(Number.isFinite) || s.end < s.start || s.start < 0 || offset < 0)
        throw new Error('Invalid time in the alignment.');
      return { w: s.text, i: offset + s.start, f: offset + s.end };
    })).filter(s => normalizeWord(s.w));
  if (!segments.length) throw new Error('Fish sent no word alignment.');
  return { audio, segments };
}

const normalizeWord = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

// Fish may split one written word, such as "e-mail", into several segments.
export function align(text, segments) {
  const words = text.replace(/<\|speaker:\d+\|>|\[[^\]]*\]/g, ' ')
    .replace(/<\/?[a-z][^>]*>/gi, '').split(/\s+/).filter(normalizeWord);
  const joined = [];
  let k = 0;
  for (const w of words) {
    const first = k;
    let heard = '';
    while (k < segments.length && heard.length < normalizeWord(w).length) heard += normalizeWord(segments[k++].w);
    if (heard !== normalizeWord(w)) break;
    joined.push({ ...segments[first], w, f: segments[k - 1].f });
  }
  if (joined.length === words.length && k === segments.length) return joined;
  console.warn('Warning: the alignment differs from the script near "' + (words[joined.length] ?? segments[k]?.w) + '". Check the words Fish returned.');
  return segments;
}

export function saveWords(folder, words) {
  const json = JSON.stringify(words, null, 2);
  writeFileSync(join(folder, 'words.js'), 'window.WORDS=' + json + ';\nwindow.TURNS=' + JSON.stringify(turnsFromWords(words)) + ';\n');
  writeFileSync(join(folder, 'words.json'), json + '\n');
}

export function finish(out, text, pcm, words, keepPauses) {
  const result = keepPauses ? { pcm, words, removed: 0 } : tighten(pcm, words, askedPauses(text));
  writeFileSync(out, encode(result.pcm));
  saveWords(dirname(out), result.words);
  console.log('Narration saved to ' + out + ': ' + words.length + ' words, ' + result.words.at(-1).f.toFixed(1) + ' s. Removed ' + result.removed.toFixed(1) + ' s of silence.');
}

async function narrate() {
  const { positionals, values } = parseArgs({ allowPositionals: true, options: {
    voices: { type: 'string' }, voice: { type: 'string' }, speed: { type: 'string' },
    model: { type: 'string', default: MODEL },
    out: { type: 'string', default: 'voiceover.mp3' }, 'dry-run': { type: 'boolean' }, 'keep-pauses': { type: 'boolean' },
  } });
  if (positionals.length !== 1) throw new Error('Usage: node voice/narrate.mjs script.txt [--voices narrator,second] [--speed 1.1] [--dry-run]');
  if (values.voices && values.voice) throw new Error('Use either --voices or --voice, not both.');
  const text = readFileSync(positionals[0], 'utf8').trim();
  if (!text) throw new Error('The script is empty.');
  const out = resolve(values.out);
  if (!/\.mp3$/i.test(out)) throw new Error('The output must end in .mp3.');
  const chosen = values.voices ?? values.voice ?? defaultVoices(text);
  const body = buildBody(text, resolveVoices(chosen), values.speed === undefined ? undefined : Number(values.speed));
  const headers = { 'Content-Type': 'application/json', model: values.model };
  if (!MODELS.includes(values.model))
    console.warn('Warning: unknown model "' + values.model + '". Fish accepts a wrong name and bills it as S3 Pro, so check it before generating.');
  console.log('Voices: ' + chosen + '. Model: ' + values.model + '.');
  const bytes = Buffer.byteLength(text);
  const cost = (bytes * PRICE_PER_MILLION / MILLION).toFixed(6);
  console.log(bytes + ' UTF-8 bytes. Estimated cost: US$ ' + cost + ' (Fish list price for s3-pro).');
  const seconds = estimateSeconds(text, body.prosody?.speed);
  console.log('Estimated length: ' + Math.round(seconds) + ' s (varies about 20% by voice), ' + spoken(text).split(' ').length + ' words.');
  if (values['dry-run']) {
    console.log('POST ' + URL_TTS);
    console.log(JSON.stringify({ headers, body }, null, 2));
    return;
  }
  const key = process.env.FISH_API_KEY || localKey();
  if (!key) throw new Error('Set FISH_API_KEY in the environment or in the skill\'s .env.');
  const response = await fetch(URL_TTS, {
    method: 'POST', headers: { ...headers, Authorization: 'Bearer ' + key }, body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error('Fish Audio answered HTTP ' + response.status + '.');
  const { audio, segments } = parseEvents(await response.text());
  const words = markTurns(text, unifyWords(align(text, segments)));
  mkdirSync(dirname(out), { recursive: true });
  if (hasFfmpeg()) return finish(out, text, decode(audio), words, values['keep-pauses']);
  writeFileSync(out, audio);
  saveWords(dirname(out), words);
  console.log('Narration saved to ' + out + ' with ' + words.length + ' words. Without FFmpeg, the pauses stay as they came.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  narrate().catch(error => {
    console.error('Error: ' + error.message);
    process.exitCode = 1;
  });
}
