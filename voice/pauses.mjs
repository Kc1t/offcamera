import { spawnSync } from 'node:child_process';

export const RATE = 44100;
const BYTES_PER_SAMPLE = 2;
const WINDOW = RATE / 100;
const SILENCE = 32768 * 10 ** (-45 / 20);
const LONGEST = 0.3, TARGET = 0.18;
const LONGEST_ASKED = 0.8, TARGET_ASKED = 0.7;
const HEAD = 0.03, TAIL = 0.25, FADE = 0.008;
const NEAR = 0.35;
const PAUSE = /paus|silenc|silênc|beat/i;

function ffmpeg(args, input) {
  const r = spawnSync(process.env.FFMPEG || 'ffmpeg', ['-v', 'error', ...args], { input, maxBuffer: 1 << 30, windowsHide: true });
  if (r.error) throw new Error('FFmpeg not found. Run: npm run check');
  if (r.status) throw new Error(String(r.stderr));
  return r.stdout;
}

export const hasFfmpeg = () => spawnSync(process.env.FFMPEG || 'ffmpeg', ['-version'], { stdio: 'ignore', windowsHide: true }).status === 0;

export function decode(audio) {
  const raw = ffmpeg(['-i', 'pipe:0', '-ac', '1', '-ar', String(RATE), '-f', 's16le', 'pipe:1'], audio);
  return new Int16Array(new Uint8Array(raw).buffer, 0, raw.length / BYTES_PER_SAMPLE);
}

export const encode = pcm => ffmpeg(['-f', 's16le', '-ar', String(RATE), '-ac', '1', '-i', 'pipe:0', '-b:a', '192k', '-f', 'mp3', 'pipe:1'],
  Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength));

function voicedSpans(pcm) {
  const spans = [];
  for (let a = 0; a < pcm.length; a += WINDOW) {
    const b = Math.min(a + WINDOW, pcm.length);
    let sum = 0;
    for (let k = a; k < b; k++) sum += pcm[k] ** 2;
    if (Math.sqrt(sum / (b - a)) < SILENCE) continue;
    if (spans.at(-1)?.[1] === a) spans.at(-1)[1] = b; else spans.push([a, b]);
  }
  return spans;
}

// Positions of the words that come right after a pause the script asked for, such as [pause].
export function askedPauses(text) {
  const asked = new Set();
  let count = 0;
  for (const part of text.replace(/<[^>]*>/g, ' ').split(/(\[[^\]]*\])/)) {
    if (part.startsWith('[')) { if (PAUSE.test(part)) asked.add(count); continue; }
    count += part.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length;
  }
  return asked;
}

export function tighten(pcm, words, asked = new Set()) {
  const voiced = voicedSpans(pcm);
  if (!voiced.length) throw new Error('The audio is silent.');
  const kept = [];
  let from = Math.max(0, voiced[0][0] - HEAD * RATE);
  for (let k = 1; k < voiced.length; k++) {
    const [end, start] = [voiced[k - 1][1], voiced[k][0]];
    const wanted = [...asked].some(n => words[n] && Math.abs(words[n].i - start / RATE) < NEAR);
    if ((start - end) / RATE <= (wanted ? LONGEST_ASKED : LONGEST)) continue;
    const half = (wanted ? TARGET_ASKED : TARGET) * RATE / 2;
    kept.push([Math.round(from), Math.round(end + half)]);
    from = start - half;
  }
  kept.push([Math.round(from), Math.min(pcm.length, Math.round(voiced.at(-1)[1] + TAIL * RATE))]);

  const out = new Int16Array(kept.reduce((sum, [a, b]) => sum + b - a, 0));
  const fade = Math.round(FADE * RATE);
  let at = 0;
  kept.forEach(([a, b], k) => {
    const block = pcm.slice(a, b);
    for (let n = 0; n < Math.min(fade, block.length); n++) {
      if (k) block[n] *= n / fade;
      if (k < kept.length - 1) block[block.length - 1 - n] *= n / fade;
    }
    out.set(block, at);
    at += block.length;
  });
  const time = seconds => {
    let before = 0;
    for (const [a, b] of kept) {
      if (seconds * RATE < b) return +((before + Math.max(0, seconds * RATE - a)) / RATE).toFixed(3);
      before += b - a;
    }
    return +(before / RATE).toFixed(3);
  };
  return { pcm: out, words: words.map(w => ({ ...w, i: time(w.i), f: time(w.f) })), removed: (pcm.length - out.length) / RATE };
}
