import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { pipeline } from 'node:stream/promises';
import { join, resolve } from 'node:path';
import { withFilm } from './capture.mjs';

const FPS = 30;
const MS = 1000;
const FFMPEG = process.env.FFMPEG || 'ffmpeg';

async function renderVideo() {
  const [input = 'project/index.html', outDir, ...extras] = process.argv.slice(2);
  if (extras.length || (outDir && !/\.mp4$/i.test(outDir)))
    throw new Error('Usage: node render.mjs [project/index.html] [film.mp4]');
  const check = spawnSync(FFMPEG, ['-version'], { windowsHide: true, stdio: 'ignore' });
  if (check.status !== 0) throw new Error('FFmpeg not found. Install it and add it to PATH.');
  await withFilm(input, async ({ page, dir, total, capture }) => {
    const audio = await page.locator('audio').getAttribute('src');
    if (!audio) throw new Error('The page must point to the narration file.');
    const out = outDir ? resolve(outDir) : join(dir, 'film.mp4');
    const count = Math.ceil(total * FPS / MS);
    async function* frames() {
      for (let i = 0; i < count; i++) yield await capture(i * MS / FPS);
    }
    const ffmpeg = spawn(FFMPEG, [
      '-hide_banner', '-loglevel', 'error', '-n',
      '-f', 'image2pipe', '-framerate', String(FPS), '-vcodec', 'png', '-i', 'pipe:0',
      '-i', resolve(dir, decodeURIComponent(audio)), '-map', '0:v', '-map', '1:a',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart',
      '-shortest', out,
    ], { stdio: ['pipe', 'ignore', 'inherit'], windowsHide: true });
    const [result, end] = await Promise.allSettled([pipeline(frames(), ffmpeg.stdin), once(ffmpeg, 'close')]);
    if (end.status === 'rejected') throw end.reason;
    if (result.status === 'rejected' && result.reason.code !== 'EPIPE') throw result.reason;
    if (end.value[0] !== 0) throw new Error('FFmpeg failed. Check the audio and whether the output already exists.');
    console.log('Video saved to ' + out + ' (' + count + ' frames at ' + FPS + ' fps).');
  });
}

renderVideo().catch(error => {
  console.error('Error: ' + error.message);
  process.exitCode = 1;
});
