const { spawn } = require('node:child_process');
const { resolve, join } = require('node:path');

async function renderVideo(dir, args = process.argv.slice(2)) {
  const root = resolve(__dirname, '../..');
  const index = args.indexOf('--stills');
  const mp4 = args.includes('--mp4');
  if ((index < 0) === !mp4) throw new Error('Choose --stills 1,5,12 or --mp4.');
  const times = index < 0 ? [] : (args[index + 1] || '').split(',').map(t => {
    if (!t.trim() || !Number.isFinite(Number(t)) || Number(t) < 0) throw new Error('Invalid time in seconds.');
    return String(Number(t) * 1000);
  });
  const script = join(root, mp4 ? 'render.mjs' : 'stills.mjs');
  await new Promise((accept, rejectFn) => {
    const child = spawn(process.execPath, [script, join(resolve(dir), 'index.html'), ...times], { stdio: 'inherit', windowsHide: true });
    child.on('error', rejectFn);
    child.on('exit', code => code === 0 ? accept() : rejectFn(new Error('Render failed: ' + code)));
  });
}

module.exports = renderVideo;
if (require.main === module) {
  const [dir, ...args] = process.argv.slice(2);
  if (!dir || dir.startsWith('--')) {
    console.error('Usage: node formats/mural/render.cjs film-folder --stills 1,5,12');
    process.exitCode = 1;
  } else renderVideo(dir, args).catch(error => { console.error('Error: ' + error.message); process.exitCode = 1; });
}
