import { spawn, spawnSync } from 'node:child_process';
import { constants, copyFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { localKey } from './voice/narrate.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const SIGNUP_PAGE = 'https://fish.audio/?fpr=wl1ol9';
const KEYS_PAGE = 'https://fish.audio/app/developers/api-keys';
const WAIT_MINUTES = 15;

// Never overwrites: a .env that already exists may hold a key.
export function prepareEnv(dir) {
  const file = join(dir, '.env');
  try {
    copyFileSync(join(dir, '.env.example'), file, constants.COPYFILE_EXCL);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
  return file;
}

// VS Code first, then the system text editor. A new window keeps the key away from an AI connected to the current one.
export function editors(file, { platform = process.platform, env = process.env, exists = existsSync } = {}) {
  const at = ['-n', '-g', file + ':1:' + ('FISH_API_KEY='.length + 1)];
  if (platform === 'win32') {
    const places = [env.LOCALAPPDATA && join(env.LOCALAPPDATA, 'Programs'), env.ProgramFiles, env['ProgramFiles(x86)']];
    return [
      ...places.filter(Boolean).map(p => join(p, 'Microsoft VS Code', 'Code.exe')).filter(p => exists(p)).map(p => ({ name: 'VS Code', command: p, args: at, detached: true })),
      { name: 'Notepad', command: 'notepad.exe', args: [file], detached: true },
    ];
  }
  if (platform === 'darwin') {
    const inside = 'Visual Studio Code.app/Contents/Resources/app/bin/code';
    return [
      { name: 'VS Code', command: 'code', args: at },
      ...['/Applications', join(env.HOME ?? '', 'Applications')].map(p => join(p, inside)).filter(p => exists(p)).map(p => ({ name: 'VS Code', command: p, args: at })),
      { name: 'TextEdit', command: 'open', args: ['-e', file] },
    ];
  }
  return [{ name: 'VS Code', command: 'code', args: at }, { name: 'the text editor', command: 'xdg-open', args: [file] }];
}

function launch({ command, args, detached }) {
  if (!detached) return spawnSync(command, args, { stdio: 'ignore', timeout: 20_000 }).status === 0;
  return new Promise(done => {
    const child = spawn(command, args, { detached: true, stdio: 'ignore' });
    child.once('error', () => done(false));
    child.once('spawn', () => { child.unref(); done(true); });
  });
}

export async function testKey(key) {
  try {
    const r = await fetch('https://api.fish.audio/model?self=true&page_size=1', { headers: { Authorization: 'Bearer ' + key }, signal: AbortSignal.timeout(10_000) });
    return { ok: r.ok, rejected: r.status === 401 || r.status === 403, status: r.status };
  } catch {
    return { ok: false, rejected: false };
  }
}

async function waitForKey(before) {
  const end = Date.now() + WAIT_MINUTES * 60_000;
  let last;
  while (Date.now() < end) {
    await sleep(1000);
    const key = localKey();
    if (key && key !== before && key === last) return true;
    last = key;
  }
  return false;
}

async function main() {
  if (!existsSync(join(root, 'node_modules', 'playwright'))) {
    if (!process.env.npm_execpath) throw new Error('Run it as: npm run setup');
    console.log('Installing dependencies...');
    const r = spawnSync(process.execPath, [process.env.npm_execpath, 'install'], { cwd: root, stdio: 'inherit' });
    if (r.status) throw new Error('npm install failed. Fix the error above and run again: npm run setup');
  }

  const file = prepareEnv(root);
  const before = localKey();
  if (!process.env.FISH_API_KEY && (!before || (await testKey(before)).rejected)) {
    let opened;
    for (const editor of editors(file)) if (await launch(editor)) { opened = editor.name; break; }
    console.log('\n' + (before ? 'Fish rejected the key in .env.' : 'The .env file is ready.') + (opened ? ' It is open in ' + opened + '.' : ' Open it in any text editor.'));
    console.log('  1. No Fish Audio account yet? Create one at ' + SIGNUP_PAGE + ' (affiliate link)');
    console.log('  2. Create a key at ' + KEYS_PAGE + ' (type Scoped, permission Standard Inference)');
    console.log('  3. Paste it right after FISH_API_KEY= and save');
    console.log('  Fish API credit is separate from the site credits. New accounts may get some at https://fish.audio/app/developers/get-started/');
    console.log('  File: ' + file);
    if (!process.stdin.isTTY) {
      console.log('\nAfter saving, run: npm run check');
      return;
    }
    console.log('\nWaiting for you to save the key... (Ctrl+C to leave)');
    if (!await waitForKey(before)) {
      console.log('No key yet. When you save it, run: npm run check');
      process.exitCode = 1;
      return;
    }
  }
  console.log();
  process.exitCode = spawnSync(process.execPath, [join(root, 'check.mjs')], { cwd: root, stdio: 'inherit' }).status ?? 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
