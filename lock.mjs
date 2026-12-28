import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('./out/lock/', import.meta.url)), SLOTS = 2, STALE = 20 * 60 * 1000;

export async function withBrowser(fn) {
  fs.mkdirSync(ROOT, { recursive: true });
  let slot = null;
  while (slot === null) {
    for (let i = 0; i < SLOTS && slot === null; i++) {
      const d = `${ROOT}/slot${i}`;
      try { fs.mkdirSync(d); slot = d; }
      catch (error) {
        if (error.code !== 'EEXIST') throw error;
        try { if (Date.now() - fs.statSync(d).mtimeMs > STALE) fs.rmSync(d, { recursive: true, force: true }); } catch {}
      }
    }
    if (slot === null) await new Promise(r => setTimeout(r, 3000));
  }
  try { return await fn(); } finally { fs.rmSync(slot, { recursive: true, force: true }); }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href && process.argv.length > 2) {
  const cmd = process.argv.slice(2).join(' ');
  const code = await withBrowser(() => new Promise((res, reject) => spawn(cmd, { shell: true, stdio: 'inherit', windowsHide: true }).on('error', reject).on('exit', c => res(c ?? 1))));
  process.exit(code);
}
