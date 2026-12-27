import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { servidor } from './captura.mjs';

const PORTA_PADRAO = 8000;
const abrir = process.argv.includes('--abrir');
const porta = Number(process.argv.slice(2).find(a => a !== '--abrir') || PORTA_PADRAO);
if (!Number.isInteger(porta) || porta < 1 || porta > 65535) throw new Error('Porta inválida.');
const http = servidor(fileURLToPath(new URL('.', import.meta.url)));
http.on('error', erro => {
  console.error(erro.code === 'EADDRINUSE' ? 'A porta ' + porta + ' já está em uso. Tente: npm run exemplo -- ' + (porta + 1) : 'Erro: ' + erro.message);
  process.exitCode = 1;
});
http.listen(porta, '127.0.0.1', () => {
  const url = 'http://127.0.0.1:' + porta + '/exemplos/';
  console.log('Exemplos: ' + url + '\nPara fechar: Ctrl+C');
  if (!abrir) return;
  const [cmd, args] = { darwin: ['open', [url]], win32: ['cmd', ['/c', 'start', '', url]] }[process.platform] ?? ['xdg-open', [url]];
  spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
});
