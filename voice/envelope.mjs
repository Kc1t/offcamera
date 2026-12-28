import { spawnSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';

const FPS = 30, RATE = 48000, FLOOR_DB = -45;

export function envelope(pcm) {
  const frame = RATE / FPS, db = [];
  for (let i = 0; i < pcm.length; i += frame) {
    let sum = 0;
    for (let j = i; j < Math.min(i + frame, pcm.length); j++) sum += pcm[j] ** 2;
    db.push(20 * Math.log10(Math.max(Math.sqrt(sum / frame), 1e-9)));
  }
  const alive = db.filter(v => v > FLOOR_DB).sort((a, b) => a - b);
  const ceiling = alive.length ? alive[Math.floor((alive.length - 1) * .95)] : 0;
  return db.map(v => +Math.min(1, Math.max(0, (v - FLOOR_DB) / Math.max(1e-6, ceiling - FLOOR_DB))).toFixed(3));
}

if (import.meta.main ?? process.argv[1]?.endsWith('envelope.mjs')) {
  const { values, positionals: [audio = 'voiceover.mp3'] } = parseArgs({ allowPositionals: true, options: { out: { type: 'string' } } });
  const out = values.out || join(dirname(audio), 'envelope.js');
  if (!existsSync(audio)) { console.error('Error: audio not found "' + audio + '".'); process.exit(1); }
  const r = spawnSync(process.env.FFMPEG || 'ffmpeg', ['-v', 'error', '-i', audio, '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-'], { maxBuffer: 1 << 30, windowsHide: true });
  if (r.error || r.status) { console.error('Error: ' + (r.error ? 'FFmpeg not found. Run npm run check.' : r.stderr)); process.exit(1); }
  const v = envelope(new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length >> 2));
  writeFileSync(out, 'window.ENVELOPE = ' + JSON.stringify({ fps: FPS, v }) + ';\n');
  console.log(out + ': ' + v.length + ' frames, ' + (v.length / FPS).toFixed(2) + ' s');
}
