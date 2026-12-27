import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { comFilme, instantes } from './captura.mjs';

async function montarFolha({ quadros, tamanho }) {
  const tela = document.createElement('canvas');
  const g = tela.getContext('2d');
  const colunas = Math.min(3, quadros.length), largura = tamanho[0] > tamanho[1] ? 640 : 360;
  const altura = Math.round(largura * tamanho[1] / tamanho[0]), faixa = 32;
  tela.width = colunas * largura;
  tela.height = Math.ceil(quadros.length / colunas) * (altura + faixa);
  g.fillStyle = '#151619';
  g.fillRect(0, 0, tela.width, tela.height);
  g.fillStyle = '#f0ece8';
  g.font = '17px "DM Mono", monospace';
  for (const [i, { ms, png }] of quadros.entries()) {
    const img = new Image();
    img.src = 'data:image/png;base64,' + png;
    await img.decode();
    const x = i % colunas * largura, y = Math.floor(i / colunas) * (altura + faixa);
    g.drawImage(img, x, y, largura, altura);
    g.fillText(ms + ' ms', x + 16, y + altura + 22);
  }
  const jpg = tela.toDataURL('image/jpeg', .94);
  if (!jpg.startsWith('data:image/jpeg')) throw new Error('Folha grande demais. Reduza o número de instantes.');
  return jpg.split(',')[1];
}

const [entrada, ...valores] = process.argv.slice(2);
try {
  await comFilme(entrada, async ({ pagina, total, pasta, capturar, tamanho, motor }) => {
    const tempos = instantes(total, valores);
    const destino = join(pasta, 'quadros');
    await mkdir(destino, { recursive: true });
    const quadros = [];
    const inicio = performance.now();
    for (const ms of tempos) {
      const png = await capturar(ms, join(destino, String(ms).padStart(6, '0') + '.png'));
      quadros.push({ ms, png: png.toString('base64') });
    }
    const media = (performance.now() - inicio) / tempos.length;
    const jpg = await pagina.evaluate(montarFolha, { quadros, tamanho });
    const folha = join(pasta, 'folha.jpg');
    await writeFile(folha, Buffer.from(jpg, 'base64'));
    console.log('Folha: ' + folha);
    console.log('Motor: ' + motor + '. Tela: ' + tamanho.join(' × ') + '.');
    console.log('Média de seek e captura: ' + media.toFixed(1).replace('.', ',') + ' ms por quadro.');
  });
} catch (erro) {
  console.error('Erro: ' + erro.message);
  process.exitCode = 1;
}
