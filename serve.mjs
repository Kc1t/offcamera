import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createFileServer } from './capture.mjs';

const DEFAULT_PORT = 8000;
const openPage = process.argv.includes('--open');
const args = process.argv.slice(2).filter(a => a !== '--open');
const port = Number(args.find(a => /^\d+$/.test(a)) || DEFAULT_PORT);
const root = fileURLToPath(new URL('.', import.meta.url));
const dir = args.find(a => !/^\d+$/.test(a)) || 'examples';
const route = relative(root, resolve(dir)).split(sep).join('/');
if (route.startsWith('..') || !existsSync(join(root, route, 'index.html'))) throw new Error('No index.html in ' + dir + '. The project must live inside the skill folder.');
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid port.');
const http = createFileServer(root);
http.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? 'Port ' + port + ' is already in use. Add another one at the end of the command, such as ' + (port + 1) : 'Error: ' + error.message);
  process.exitCode = 1;
});
http.listen(port, '127.0.0.1', () => {
  const url = 'http://127.0.0.1:' + port + '/' + route + '/';
  console.log('Preview: ' + url + '\nTo stop: Ctrl+C');
  if (!openPage) return;
  const [cmd, options] = { darwin: ['open', [url]], win32: ['cmd', ['/c', 'start', '', url]] }[process.platform] ?? ['xdg-open', [url]];
  spawn(cmd, options, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
});
