import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { withFilm, sampleTimes } from './capture.mjs';

async function buildSheet({ frames, size }) {
  const screen = document.createElement('canvas');
  const g = screen.getContext('2d');
  const columns = Math.min(frames.length > 12 ? 4 : 3, frames.length), width = size[0] > size[1] ? 640 : 360;
  const height = Math.round(width * size[1] / size[0]), band = 32;
  screen.width = columns * width;
  screen.height = Math.ceil(frames.length / columns) * (height + band);
  g.fillStyle = '#151619';
  g.fillRect(0, 0, screen.width, screen.height);
  g.fillStyle = '#f0ece8';
  g.font = '17px "DM Mono", monospace';
  for (const [i, { ms, png }] of frames.entries()) {
    const img = new Image();
    img.src = 'data:image/png;base64,' + png;
    await img.decode();
    const x = i % columns * width, y = Math.floor(i / columns) * (height + band);
    g.drawImage(img, x, y, width, height);
    g.fillText(ms + ' ms', x + 16, y + height + 22);
  }
  const jpg = screen.toDataURL('image/jpeg', .94);
  if (!jpg.startsWith('data:image/jpeg')) throw new Error('Sheet too large. Ask for fewer times.');
  return jpg.split(',')[1];
}

const [input, ...values] = process.argv.slice(2);
try {
  await withFilm(input, async ({ page, warnings, marks, total, dir, capture, size, engine }) => {
    const times = sampleTimes(total, values, marks);
    const outDir = join(dir, 'frames');
    await rm(outDir, { recursive: true, force: true });
    await mkdir(outDir, { recursive: true });
    const frames = [];
    const start = performance.now();
    for (const ms of times) {
      const png = await capture(ms, join(outDir, String(ms).padStart(6, '0') + '.png'));
      frames.push({ ms, png: png.toString('base64') });
    }
    const mean = (performance.now() - start) / times.length;
    const jpg = await page.evaluate(buildSheet, { frames, size });
    const sheet = join(dir, 'sheet.jpg');
    await writeFile(sheet, Buffer.from(jpg, 'base64'));
    console.log('Sheet: ' + sheet);
    warnings.forEach(a => console.log('Warning: ' + a));
    console.log('Engine: ' + engine + '. Screen: ' + size.join(' × ') + '.');
    console.log('Average seek and capture: ' + mean.toFixed(1) + ' ms per frame.');
  });
} catch (error) {
  console.error('Error: ' + error.message);
  process.exitCode = 1;
}
