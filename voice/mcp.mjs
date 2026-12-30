import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { align, defaultVoices, estimateSeconds, finish, languageOf, markTurns, resolveVoices, unifyWords, voicesFor } from './narrate.mjs';
import { RATE, decode } from './pauses.mjs';

const MODEL = 's3-pro';
const FREE_LIMIT = 500;
const USD_PER_BYTE = 15 / 1_000_000;
const TOLERANCE = 0.5;
const size = text => Buffer.byteLength(text);

// Every part starts with the speaker and the direction that were active, so the tone does not reset.
export function pack(text, limit) {
  const sentences = text.split(/(?<=[.!?…]["”']?)\s+|\n+/).map(s => s.trim()).filter(Boolean);
  const parts = [];
  let part = '', speaker = '', direction = '';
  for (const sentence of sentences) {
    if (part && size(part + '\n' + sentence) <= limit) part += '\n' + sentence;
    else {
      if (part) parts.push(part);
      const hasSpeaker = /^<\|speaker:\d+\|>/.test(sentence);
      const hasDirection = /^(?:<\|speaker:\d+\|>)?\s*\[/.test(sentence);
      part = (hasSpeaker ? '' : speaker) + (hasSpeaker || hasDirection ? '' : direction) + sentence;
      if (size(part) > limit) throw new Error('This sentence is over ' + limit + ' bytes. Split it in two: ' + sentence);
    }
    speaker = sentence.match(/<\|speaker:\d+\|>/g)?.at(-1) ?? speaker;
    direction = sentence.match(/\[[^\]]*\]/g)?.at(-1) ?? direction;
  }
  if (part) parts.push(part);
  return parts;
}

export function splitScript(text, limit = FREE_LIMIT) {
  text = text.trim();
  if (size(text) <= limit) return [text];
  const least = pack(text, limit).length;
  // Similar sizes: a tiny last part sounds loose.
  for (let target = Math.ceil(size(text) / least); target < limit; target += 5) {
    try { const parts = pack(text, target); if (parts.length === least) return parts; } catch { /* a long sentence needs a larger target */ }
  }
  return pack(text, limit);
}

export function readSegments(result) {
  const list = (Array.isArray(result.segments) ? result.segments : []).map(s => Array.isArray(s) ? { text: s[0], start: s[1], end: s[2] } : s);
  if (!list.length) throw new Error('A part has no word times. Get them with get_speech, do not generate again.');
  return unifyWords(list.filter(s => /[\p{L}\p{N}]/u.test(s.text ?? '')).map(s => ({ w: s.text, i: s.start, f: s.end })));
}

export function joinSegments(parts) {
  let offset = 0;
  return parts.flatMap(({ segments, seconds }, n) => {
    if (segments.some((s, k) => k && s.i < segments[k - 1].i)) throw new Error('Part ' + (n + 1) + ' has word times out of order. Copy its segments again.');
    if (segments.at(-1).f > seconds + TOLERANCE) throw new Error('Part ' + (n + 1) + ' has times longer than its audio. Check if the segments belong to that audio.');
    const moved = segments.map(s => ({ ...s, i: +(s.i + offset).toFixed(3), f: +(s.f + offset).toFixed(3) }));
    offset += seconds;
    return moved;
  });
}

function plan(file, { voices, speed, limit }) {
  const text = readFileSync(file, 'utf8').trim();
  if (!text) throw new Error('The script is empty.');
  const ids = voicesFor(text, resolveVoices(voices ?? defaultVoices(text)));
  const calls = splitScript(text, limit).map(part => ({
    text: part, voice_id: ids.length === 1 ? ids[0] : ids, model: MODEL, language: languageOf(text), timestamps: true, ...(speed === 1 ? {} : { speed }),
  }));
  const planned = JSON.stringify(calls, null, 2), saved = join(dirname(file), 'plan.json');
  // An unchanged plan keeps its date: the parts already generated stay valid.
  if (!existsSync(saved) || readFileSync(saved, 'utf8') !== planned) writeFileSync(saved, planned);
  const bytes = calls.reduce((sum, c) => sum + size(c.text), 0);
  console.log(planned);
  console.log('\n' + calls.length + ' call(s) to text_to_speech, about ' + Math.round(estimateSeconds(text, speed)) + ' s of voice. ' + bytes + ' credits, or about US$ ' + (bytes * USD_PER_BYTE).toFixed(4) + ' of API credit.');
}

async function save(folder, keepPauses) {
  const text = readFileSync(join(folder, 'script.txt'), 'utf8').trim();
  const saved = join(folder, 'plan.json');
  if (!existsSync(saved)) throw new Error('No plan.json in ' + folder + '. Run first: node voice/mcp.mjs plan ' + folder + '/script.txt');
  const files = JSON.parse(readFileSync(saved, 'utf8')).map((_, n) => 'part-' + (n + 1) + '.json');
  for (const f of files) {
    if (!existsSync(join(folder, f))) throw new Error(f + ' is missing: save the result of that call.');
    if (statSync(join(folder, f)).mtimeMs < statSync(saved).mtimeMs) throw new Error(f + ' is from an earlier plan: save the result of the new call.');
  }
  const parts = [];
  for (const f of files) {
    const result = JSON.parse(readFileSync(join(folder, f), 'utf8'));
    const url = new URL(result.audio_url);
    if (url.protocol !== 'https:' || !/(^|\.)fish\.audio$/.test(url.hostname)) throw new Error(f + ' has an audio_url outside fish.audio.');
    const response = await fetch(url);
    if (!response.ok) throw new Error('Could not download the audio of ' + f + ': HTTP ' + response.status + '.');
    const pcm = decode(Buffer.from(await response.arrayBuffer()));
    parts.push({ pcm, seconds: pcm.length / RATE, segments: readSegments(result) });
  }
  const words = markTurns(text, unifyWords(align(text, joinSegments(parts))));
  const pcm = new Int16Array(parts.reduce((sum, p) => sum + p.pcm.length, 0));
  parts.reduce((at, p) => { pcm.set(p.pcm, at); return at + p.pcm.length; }, 0);
  finish(join(folder, 'voiceover.mp3'), text, pcm, words, keepPauses);
}

async function main() {
  const { positionals: [action, target], values } = parseArgs({ allowPositionals: true, options: {
    voices: { type: 'string' }, speed: { type: 'string', default: '1' }, limit: { type: 'string', default: String(FREE_LIMIT) }, 'keep-pauses': { type: 'boolean' },
  } });
  if (action === 'plan' && target) return plan(target, { voices: values.voices, speed: Number(values.speed), limit: Number(values.limit) });
  if (action === 'save' && target) return save(target, values['keep-pauses']);
  throw new Error('Usage: node voice/mcp.mjs plan projects/name/script.txt [--voices narrator] [--speed 1.15] [--limit 500], then: node voice/mcp.mjs save projects/name');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main().catch(error => { console.error('Error: ' + error.message); process.exitCode = 1; });
