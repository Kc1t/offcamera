import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { testKey } from './setup.mjs';
import { localKey } from './voice/narrate.mjs';

const MIN_NODE = 22;
const items = [];
const item = (ok, name, help, required = true) => items.push({ ok, name, help, required });

item(Number(process.versions.node.split('.')[0]) >= MIN_NODE, 'Node.js ' + process.versions.node,
  'Install version ' + MIN_NODE + ' or newer from https://nodejs.org');

let browser;
try {
  const { findBrowser } = await import('./browser.mjs');
  item(true, 'Dependencies installed');
  browser = findBrowser();
} catch {
  item(false, 'Dependencies installed', 'Run: npm install');
}
item(Boolean(browser && existsSync(browser)), 'Browser that draws the frames', 'Run: npx playwright install chromium');

const key = process.env.FISH_API_KEY || localKey();
if (!key) item(false, 'Fish Audio key', 'Only needed without the Fish connection (MCP). To use a key: npm run setup', false);
else {
  const { ok, rejected, status } = await testKey(key);
  item(ok, 'Fish Audio key', rejected ? 'Fish rejected the key. With the Fish connection (MCP) you do not need it. For another key: npm run setup'
    : status ? 'Fish answered HTTP ' + status + '. Try again in a moment' : 'Could not reach Fish. Check your connection', false);
}
item(spawnSync(process.env.FFMPEG || 'ffmpeg', ['-version'], { windowsHide: true, stdio: 'ignore' }).status === 0,
  'FFmpeg', 'Joins the narration, cuts the silences and exports the MP4: https://ffmpeg.org/download.html');

for (const { ok, name, help, required } of items)
  console.log((ok ? '[ok]       ' : required ? '[missing]  ' : '[optional] ') + name + (ok ? '' : '\n         ' + help));
const missing = items.filter(i => !i.ok && i.required).length;
console.log(missing ? '\nStill to fix: ' + missing + '. Then run again: npm run check' : '\nAll set on this computer. Ask your AI for a video.');
process.exitCode = missing ? 1 : 0;
