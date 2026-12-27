import { fileURLToPath } from 'node:url';
import { servidor } from './captura.mjs';

const PORTA_PADRAO = 8000;
const porta = Number(process.argv[2] || PORTA_PADRAO);
if (!Number.isInteger(porta) || porta < 1 || porta > 65535) throw new Error('Porta inválida.');
const http = servidor(fileURLToPath(new URL('.', import.meta.url)));
http.on('error', erro => { console.error('Erro: ' + erro.message); process.exitCode = 1; });
http.listen(porta, '127.0.0.1', () => console.log('Exemplos: http://127.0.0.1:' + porta + '/exemplos/'));
