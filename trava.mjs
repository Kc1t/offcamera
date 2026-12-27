import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = fileURLToPath(new URL('./out/trava/', import.meta.url)), VAGAS = 2, VELHA = 20 * 60 * 1000;

export async function comNavegador(fn) {
  fs.mkdirSync(RAIZ, { recursive: true });
  let vaga = null;
  while (vaga === null) {
    for (let i = 0; i < VAGAS && vaga === null; i++) {
      const d = `${RAIZ}/vaga${i}`;
      try { fs.mkdirSync(d); vaga = d; }
      catch (erro) {
        if (erro.code !== 'EEXIST') throw erro;
        try { if (Date.now() - fs.statSync(d).mtimeMs > VELHA) fs.rmSync(d, { recursive: true, force: true }); } catch {}
      }
    }
    if (vaga === null) await new Promise(r => setTimeout(r, 3000));
  }
  try { return await fn(); } finally { fs.rmSync(vaga, { recursive: true, force: true }); }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href && process.argv.length > 2) {
  const cmd = process.argv.slice(2).join(' ');
  const code = await comNavegador(() => new Promise((res, reject) => spawn(cmd, { shell: true, stdio: 'inherit', windowsHide: true }).on('error', reject).on('exit', c => res(c ?? 1))));
  process.exit(code);
}
