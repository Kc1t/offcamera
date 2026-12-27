const { spawn } = require('node:child_process');
const { resolve, join } = require('node:path');

async function renderizar(pasta, args = process.argv.slice(2)) {
  const raiz = resolve(__dirname, '../..');
  const indice = args.indexOf('--stills');
  const mp4 = args.includes('--mp4');
  if ((indice < 0) === !mp4) throw new Error('Escolha --stills 1,5,12 ou --mp4.');
  const tempos = indice < 0 ? [] : (args[indice + 1] || '').split(',').map(t => {
    if (!t.trim() || !Number.isFinite(Number(t)) || Number(t) < 0) throw new Error('Instante inválido em segundos.');
    return String(Number(t) * 1000);
  });
  const script = join(raiz, mp4 ? 'render.mjs' : 'stills.mjs');
  await new Promise((aceitar, rejeitar) => {
    const filho = spawn(process.execPath, [script, join(resolve(pasta), 'index.html'), ...tempos], { stdio: 'inherit', windowsHide: true });
    filho.on('error', rejeitar);
    filho.on('exit', codigo => codigo === 0 ? aceitar() : rejeitar(new Error('Renderização falhou: ' + codigo)));
  });
}

module.exports = renderizar;
if (require.main === module) {
  const [pasta, ...args] = process.argv.slice(2);
  if (!pasta || pasta.startsWith('--')) {
    console.error('Uso: node formatos/mural/render.cjs pasta-do-filme --stills 1,5,12');
    process.exitCode = 1;
  } else renderizar(pasta, args).catch(erro => { console.error('Erro: ' + erro.message); process.exitCode = 1; });
}
