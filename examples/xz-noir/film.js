const { MONO } = window.SCENE_KIT;
const DUR = 43.4;

function stopwatch(g, t, c, H) {
  const { clamp, ease, COLOR } = H, cy = -90, r = 170;
  g.save(); g.translate(0, cy);
  const metal = g.createLinearGradient(-r, -r, r, r);
  for (const [p, color] of [[0, '#211d19'], [.2, '#9b8d76'], [.33, '#373432'], [.64, '#151411'], [.86, '#746b5c'], [1, '#221f1e']]) metal.addColorStop(p, color);
  g.fillStyle = metal; g.fillRect(-18, -r - 49, 36, 49);
  H.box(g, -36, -r - 61, 72, 27, 5, { background: COLOR.ink });
  g.fillStyle = '#a79b88'; for (let x = -30; x <= 30; x += 6) g.fillRect(x, -r - 58, 2, 21);
  g.lineWidth = 18; g.strokeStyle = metal; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke();
  g.lineWidth = 3; g.strokeStyle = COLOR.ink; g.beginPath(); g.arc(0, 0, r - 15, 0, 7); g.stroke();
  for (let i = 0; i < 60; i++) {
    const largest = i % 5 === 0;
    g.fillStyle = COLOR.ink; g.fillRect(largest ? -3 : -1, -r + 22, largest ? 6 : 2, largest ? 21 : 10);
    g.rotate(Math.PI / 30);
  }
  g.restore();
  const u = ease.out((t - at('meio') + .2) / .9), ang = -Math.PI / 2 + Math.PI * clamp(u);
  g.fillStyle = 'rgba(216,30,30,.25)'; g.beginPath(); g.moveTo(0, cy); g.arc(0, cy, r - 17, -Math.PI / 2, ang); g.closePath(); g.fill();
  g.save(); g.translate(0, cy); g.rotate(ang);
  g.fillStyle = COLOR.red; g.beginPath(); g.moveTo(-36, -7); g.lineTo(r - 22, 0); g.lineTo(-36, 7); g.fill();
  g.fillStyle = COLOR.ink; g.beginPath(); g.arc(0, 0, 14, 0, 7); g.fill();
  g.fillStyle = '#af9b74'; g.beginPath(); g.arc(-1, -1, 6, 0, 7); g.fill(); g.restore();
}

function compression(g, t, c, H) {
  const u = H.ease.inOut(H.clamp((t - at('comprime')) / 1.2));
  const total = 28, blocks = Math.round(total * (1 - .7 * u));
  g.fillStyle = '#639fbf';
  for (let i = 0; i < blocks; i++) g.fillRect(-350 + i * 25, -10, 20, 58);
}

const accounts = [[-330, 430], [330, 430], [0, 560]];
function envelopes(g, t, c, H) {
  accounts.forEach(([x, y], k) => {
    const tC = at('contas') + k * .35; if (t < tC) return;
    const q = H.ease.back(H.enter(t, tC, .3));
    g.save(); g.translate(x, y); g.scale(q, q);
    H.paper(g, accounts[k], H.COLOR.white, 340, 140);
    H.pushpin(g, -95, -54, .62);
    g.strokeStyle = H.COLOR.ink; g.lineWidth = 6; g.strokeRect(-140, -40, 90, 64);
    g.beginPath(); g.moveTo(-140, -40); g.lineTo(-95, -2); g.lineTo(-50, -40); g.stroke();
    H.text(g, 'conta', 50, -18, 44, { color: H.COLOR.ink, outline: false, weight: 800 });
    H.text(g, 'nova', 50, 28, 44, { color: H.COLOR.red, outline: false, weight: 800 });
    g.restore();
  });
}

function magnifierOnLog(g, t, c, H) {
  const t0 = at('puxa'), t1 = at('acha'); if (t < t0 - .3) return;
  const u = H.ease.inOut((t - t0) / (t1 - t0));
  g.save(); g.globalAlpha = H.clamp((t - t0 + .3) / .3);
  H.magnifier(g, H.lerp(-260, 120, u), H.lerp(-50, 142, u), 66); g.restore();
}

const Q = BOARD.build({
  start: 'v2024', popIn: true, fullScreen: true, wall: true, focusY: 760, pace: .6,
  cards: [
    { id: 'titulo', pos: [1500, 450], type: 'note', tape: 'left', title: 'CASO XZ', sub: '2021 a 2024' },
    { id: 'meio', pos: [700, 1150], type: 'icon', pinDx: 271, fold: true, value: '0,5 s', sub: 'de atraso', draw: stopwatch },
    { id: 'jia', pos: [1500, 3000], type: 'photo', pinDx: 174, mystery: true, caption: 'JIA TAN', date: { text: '2021', at: at('2021.') - .1 },
      tags: [{ text: 'Desconhecido', at: at('Sumiu.') - .05, y: 128, size: 60 }] },
    { id: 'logo', pos: [2250, 1150], type: 'photo', src: 'assets/xz-logo-jia-tan.png', caption: 'LOGO DO XZ', pinDx: 160,
      tags: [{ text: 'feito pelo Jia Tan', at: at('ajudar') + .4 }] },
    { id: 'xz', pos: [650, 2100], type: 'terminal', pinDx: -186, title: 'xz', titleFont: MONO, titleSize: 120, lines: ['$ xz -z backup.tar'], footer: 'em quase todo Linux', draw: compression },
    { id: 'contas', pos: [2350, 2200], type: 'photo', src: 'assets/xz-noir-maintainer.jpg', caption: 'MANTENEDOR', size: [600, 700], marginBottom: 300, zoom: .88, focusDy: 80,
      tags: [{ text: 'sozinho', at: at('sobrecarregado.') - .1 }], draw: envelopes },
    { id: 'v2023', pos: [550, 3250], type: 'document', zoom: 1.17, focusDx: 31, pinDx: -315, fold: true, title: 'xz 5.4.2', size: [760, 600],
      lines: ['versão estável', 'assinada por:', { text: 'Jia Tan', size: 76, color: '#d81e1e' }],
      marks: [{ line: 2, at: at('assina') }], date: { text: '2023', at: at('2023,') - .1, side: 'right' } },
    { id: 'v2024', pos: [2450, 3500], type: 'document', tape: 'right', title: 'xz 5.6.0', size: [800, 760], step: 88,
      lines: ['tests/files/', 'bad-3-corrupt_lzma2.xz', 'm4/build-to-host.m4', 'acesso remoto: sshd'],
      marks: [{ line: 1, at: at('escondida') }], circles: [{ at: at('remoto'), x: -28, y: 144, rx: 318, ry: 62 }],
      tags: [{ text: 'Porta dos fundos', at: at('porta') - .05, y: 285, size: 66 }], date: { text: 'fev 2024', at: at('Fevereiro') - .1 } },
    { id: 'rack', pos: [650, 4250], type: 'photo', src: 'assets/xz-noir-servers.jpg', caption: 'SERVIDORES', pinDx: -150 },
    { id: 'engenheiro', pos: [2350, 4500], type: 'photo', src: 'assets/xz-noir-engineer.jpg', caption: 'O ENGENHEIRO', pinDx: 120 },
    { id: 'freund', pos: [650, 5250], type: 'terminal', pinDx: 324, tape: 'left', title: 'Andres Freund', sub: 'engenheiro', size: [860, 640],
      lines: ['$ ssh servidor', 'login 0,5 s mais lento', 'sshd usando CPU demais', 'valgrind: erro na liblzma'],
      typeAt: at('percebe'), alert: { line: 3, at: at('acha') }, draw: magnifierOnLog },
    { id: 'email', pos: [2200, 5500], type: 'document', tape: 'left', title: 'O alerta', size: [860, 700], step: 100, pinDx: -140,
      lines: ['29 de março de 2024', 'lista oss-security', 'xz 5.6.0 e 5.6.1:', { text: 'porta dos fundos', size: 68, color: '#d81e1e' }],
      marks: [{ line: 3, at: at('antes') + .35 }] },
  ],
  steps: [
    { t: at('porta'), focus: 'v2024', zoom: 1.28, dx: 0, dy: 280, punch: true, dur: .35 },
    { t: at('meio'), focus: 'meio', punch: true },
    { t: at('2021.') + .2, overview: true, dur: 1 },
    { t: at('Jia'), focus: 'jia', zoom: 1.15, punch: true },
    { t: at('ajudar'), focus: 'logo', thread: true },
    { t: at('xz,'), focus: 'xz', thread: true },
    { t: at('Linux.'), focus: 'xz', zoom: 1.4, dx: -220, dy: 230, dur: .3 },
    { t: at('único'), focus: 'contas', thread: true },
    { t: at('cobrando'), focus: 'contas', zoom: 1.2, punch: true, dur: .3 },
    { t: at('2023,'), focus: 'v2023', thread: true },
    { t: at('assina'), focus: 'v2023', zoom: 1.5, dx: -170, dy: 135, punch: true, dur: .35 },
    { t: at('Fevereiro'), focus: 'v2024', thread: true },
    { t: at('escondida'), focus: 'v2024', zoom: 1.3, dx: 0, dy: -32, dur: .35 },
    { t: at('servidores.'), focus: 'rack', thread: true },
    { t: at('engenheiro,'), focus: 'engenheiro', thread: true },
    { t: at('login'), focus: 'freund', thread: true },
    { t: at('lento.'), focus: 'freund', zoom: 1.25, punch: true, dur: .3 },
    { t: at('antes'), focus: 'email', thread: true, zoom: 1.1 },
    { t: at('Jia', 3), focus: 'jia', thread: true },
    { t: at('Sumiu.'), focus: 'jia', zoom: 1.2, punch: .1, dur: .25 },
  ],
  threads: [
    { from: 'freund', to: 'meio', t: at('meio', 2) },
    { from: 'v2023', to: 'jia', t: at('assina') + .4 },
    { from: 'v2024', to: 'jia', t: at('escondida') + .4 },
  ],
  finale: { target: 'jia', t: at('servidor', 2, .28), dur: 2.4 },
});

window.FILM = {
  format: '9:16', captionY: .8, captionBand: true, locale: 'pt-BR', fps: 30, duration: DUR,
  audio: 'voiceover.mp3',
  vignette: false,
  preload: Q.preload,
  caption: { highlights: ['Jia', 'Tan.', 'Tan?', 'xz,', 'Linux.', 'Andres', 'Freund,', 'porta', 'fundos', 'fundos.', 'meio', 'segundo'], numbers: true },
  scene: Q.scene,
  layers: [
  ],
};
