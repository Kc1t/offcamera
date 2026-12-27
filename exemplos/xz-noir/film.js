const { MONO } = window.CENAS;
const DUR = 43.4;

function cronometro(g, t, c, H) {
  const { clamp, ease, COR } = H, cy = -90, r = 170;
  g.save(); g.translate(0, cy);
  const metal = g.createLinearGradient(-r, -r, r, r);
  for (const [p, cor] of [[0, '#211d19'], [.2, '#9b8d76'], [.33, '#373432'], [.64, '#151411'], [.86, '#746b5c'], [1, '#221f1e']]) metal.addColorStop(p, cor);
  g.fillStyle = metal; g.fillRect(-18, -r - 49, 36, 49);
  H.caixa(g, -36, -r - 61, 72, 27, 5, { fundo: COR.tinta });
  g.fillStyle = '#a79b88'; for (let x = -30; x <= 30; x += 6) g.fillRect(x, -r - 58, 2, 21);
  g.lineWidth = 18; g.strokeStyle = metal; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke();
  g.lineWidth = 3; g.strokeStyle = COR.tinta; g.beginPath(); g.arc(0, 0, r - 15, 0, 7); g.stroke();
  for (let i = 0; i < 60; i++) {
    const maior = i % 5 === 0;
    g.fillStyle = COR.tinta; g.fillRect(maior ? -3 : -1, -r + 22, maior ? 6 : 2, maior ? 21 : 10);
    g.rotate(Math.PI / 30);
  }
  g.restore();
  const u = ease.out((t - em('meio') + .2) / .9), ang = -Math.PI / 2 + Math.PI * clamp(u);
  g.fillStyle = 'rgba(216,30,30,.25)'; g.beginPath(); g.moveTo(0, cy); g.arc(0, cy, r - 17, -Math.PI / 2, ang); g.closePath(); g.fill();
  g.save(); g.translate(0, cy); g.rotate(ang);
  g.fillStyle = COR.vermelho; g.beginPath(); g.moveTo(-36, -7); g.lineTo(r - 22, 0); g.lineTo(-36, 7); g.fill();
  g.fillStyle = COR.tinta; g.beginPath(); g.arc(0, 0, 14, 0, 7); g.fill();
  g.fillStyle = '#af9b74'; g.beginPath(); g.arc(-1, -1, 6, 0, 7); g.fill(); g.restore();
}

function compressao(g, t, c, H) {
  const u = H.ease.inOut(H.clamp((t - em('comprime')) / 1.2));
  const total = 28, blocos = Math.round(total * (1 - .7 * u));
  g.fillStyle = '#639fbf';
  for (let i = 0; i < blocos; i++) g.fillRect(-350 + i * 25, -10, 20, 58);
}

const contas = [[-330, 430], [330, 430], [0, 560]];
function envelopes(g, t, c, H) {
  contas.forEach(([x, y], k) => {
    const tC = em('contas') + k * .35; if (t < tC) return;
    const q = H.ease.back(H.entra(t, tC, .3));
    g.save(); g.translate(x, y); g.scale(q, q);
    H.papel(g, contas[k], H.COR.branco, 340, 140);
    H.percevejo(g, -95, -54, .62);
    g.strokeStyle = H.COR.tinta; g.lineWidth = 6; g.strokeRect(-140, -40, 90, 64);
    g.beginPath(); g.moveTo(-140, -40); g.lineTo(-95, -2); g.lineTo(-50, -40); g.stroke();
    H.texto(g, 'conta', 50, -18, 44, { cor: H.COR.tinta, contorno: false, peso: 800 });
    H.texto(g, 'nova', 50, 28, 44, { cor: H.COR.vermelho, contorno: false, peso: 800 });
    g.restore();
  });
}

function lupaNoLog(g, t, c, H) {
  const t0 = em('puxa'), t1 = em('acha'); if (t < t0 - .3) return;
  const u = H.ease.inOut((t - t0) / (t1 - t0));
  g.save(); g.globalAlpha = H.clamp((t - t0 + .3) / .3);
  H.lupa(g, H.lerp(-260, 120, u), H.lerp(-50, 142, u), 66); g.restore();
}

const Q = QUADRO.montar({
  inicio: 'v2024', telaCheia: true, parede: true, focoY: 760, ritmo: .6,
  cartoes: [
    { id: 'titulo', pos: [1500, 450], tipo: 'nota', fita: 'esq', titulo: 'CASO XZ', sub: '2021 a 2024' },
    { id: 'meio', pos: [700, 1150], tipo: 'icone', pinoDx: 271, dobra: true, valor: '0,5 s', sub: 'de atraso', desenho: cronometro },
    { id: 'jia', pos: [1500, 3000], tipo: 'foto', pinoDx: 174, misterio: true, legenda: 'JIA TAN', data: { texto: '2021', em: em('2021.') - .1 },
      carimbos: [{ texto: 'DESCONHECIDO', em: em('Sumiu.') - .05, x: -22, y: 118, tam: 61 }] },
    { id: 'logo', pos: [2250, 1150], tipo: 'foto', src: 'assets/xz-logo-jia-tan.png', legenda: 'LOGO DO XZ', pinoDx: 160,
      etiquetas: [{ texto: 'feito pelo Jia Tan', em: em('ajudar') + .4 }] },
    { id: 'xz', pos: [650, 2100], tipo: 'terminal', pinoDx: -186, titulo: 'xz', fonteTitulo: MONO, tamTitulo: 120, linhas: ['$ xz -z backup.tar'], rodape: 'em quase todo Linux', desenho: compressao },
    { id: 'contas', pos: [2350, 2200], tipo: 'foto', src: 'assets/xz-noir-mantenedor.jpg', legenda: 'MANTENEDOR', tam: [600, 700], margemBaixo: 300, zoom: .88, focoDy: 80,
      etiquetas: [{ texto: 'sozinho', em: em('sobrecarregado.') - .1 }], desenho: envelopes },
    { id: 'v2023', pos: [550, 3250], tipo: 'documento', zoom: 1.17, focoDx: 31, pinoDx: -315, dobra: true, titulo: 'xz 5.4.2', tam: [760, 600],
      linhas: ['versão estável', 'assinada por:', { texto: 'Jia Tan', tam: 76, cor: '#d81e1e' }],
      marcas: [{ linha: 2, em: em('assina') }], data: { texto: '2023', em: em('2023,') - .1, lado: 'dir' } },
    { id: 'v2024', pos: [2450, 3500], tipo: 'documento', fita: 'dir', titulo: 'xz 5.6.0', tam: [800, 760], passo: 88,
      linhas: ['tests/files/', 'bad-3-corrupt_lzma2.xz', 'm4/build-to-host.m4', 'acesso remoto: sshd'],
      marcas: [{ linha: 1, em: em('escondida') }], circulos: [{ em: em('remoto'), x: -28, y: 144, rx: 318, ry: 62 }],
      carimbos: [{ texto: 'PORTA DOS FUNDOS', em: em('porta') - .05, y: 292, tam: 70 }], data: { texto: 'fev 2024', em: em('Fevereiro') - .1 } },
    { id: 'rack', pos: [650, 4250], tipo: 'foto', src: 'assets/xz-noir-servidores.jpg', legenda: 'SERVIDORES', pinoDx: -150 },
    { id: 'engenheiro', pos: [2350, 4500], tipo: 'foto', src: 'assets/xz-noir-engenheiro.jpg', legenda: 'O ENGENHEIRO', pinoDx: 120 },
    { id: 'freund', pos: [650, 5250], tipo: 'terminal', pinoDx: 324, fita: 'esq', titulo: 'Andres Freund', sub: 'engenheiro', tam: [860, 640],
      linhas: ['$ ssh servidor', 'login 0,5 s mais lento', 'sshd usando CPU demais', 'valgrind: erro na liblzma'],
      digita: em('percebe'), alerta: { linha: 3, em: em('acha') }, desenho: lupaNoLog },
    { id: 'email', pos: [2200, 5500], tipo: 'foto', src: 'assets/xz-email-openwall.png', legenda: '29/03/2024', pinoDx: -140,
      carimbos: [{ texto: 'ALERTA', em: em('antes') + .2, x: 0, y: 40, tam: 70 }] },
  ],
  passos: [
    { t: em('porta'), foco: 'v2024', zoom: 1.28, dx: 0, dy: 280, soco: true, dur: .35 },
    { t: em('meio'), foco: 'meio', soco: true },
    { t: em('2021.') + .2, visao: true, dur: 1 },
    { t: em('Jia'), foco: 'jia', zoom: 1.15, soco: true },
    { t: em('ajudar'), foco: 'logo', fio: true },
    { t: em('xz,'), foco: 'xz', fio: true },
    { t: em('Linux.'), foco: 'xz', zoom: 1.4, dx: -220, dy: 230, dur: .3 },
    { t: em('único'), foco: 'contas', fio: true },
    { t: em('cobrando'), foco: 'contas', zoom: 1.2, soco: true, dur: .3 },
    { t: em('2023,'), foco: 'v2023', fio: true },
    { t: em('assina'), foco: 'v2023', zoom: 1.5, dx: -170, dy: 135, soco: true, dur: .35 },
    { t: em('Fevereiro'), foco: 'v2024', fio: true },
    { t: em('escondida'), foco: 'v2024', zoom: 1.3, dx: 0, dy: -32, dur: .35 },
    { t: em('servidores.'), foco: 'rack', fio: true },
    { t: em('engenheiro,'), foco: 'engenheiro', fio: true },
    { t: em('login'), foco: 'freund', fio: true },
    { t: em('lento.'), foco: 'freund', zoom: 1.25, soco: true, dur: .3 },
    { t: em('antes'), foco: 'email', fio: true, zoom: 2.6, dx: -50, dy: -250 },
    { t: em('Jia', 3), foco: 'jia', fio: true },
    { t: em('Sumiu.'), foco: 'jia', zoom: 1.2, soco: .1, dur: .25 },
  ],
  fios: [
    { de: 'freund', ate: 'meio', t: em('meio', 2) },
    { de: 'v2023', ate: 'jia', t: em('assina') + .4 },
    { de: 'v2024', ate: 'jia', t: em('escondida') + .4 },
  ],
  encontro: { alvo: 'jia', t: em('servidor', 2, .28), dur: 2.4 },
});

window.FILM = {
  formato: '9:16', captionY: .8, faixaLegenda: true, locale: 'pt-BR', fps: 30, duration: DUR,
  audio: 'voiceover.mp3',
  vinheta: false,
  precarregar: Q.precarregar,
  legenda: { destaques: ['Jia', 'Tan.', 'Tan?', 'xz,', 'Linux.', 'Andres', 'Freund,', 'porta', 'fundos', 'fundos.', 'meio', 'segundo'], numeros: true },
  cena: Q.cena,
  layers: [
  ],
};
