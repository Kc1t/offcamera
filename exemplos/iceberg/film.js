const { clamp, lerp, ease, MONO, entra, janela, texto, caixa, fmt } = window.CENAS;
const DUR = 66.4;
const NIVEL = [250, 1300, 2350, 3300];
const VERMELHO = '#ff3b3b', AMARELO = '#ffd21f', CIANO = '#5fe1ff', VERDE = '#3ddc84';

const CAM = [
  [0, 1650, .44], [7.9, 1650, .44], [8.8, NIVEL[0], 1], [20.8, NIVEL[0], 1], [21.9, NIVEL[1], 1], [35.6, NIVEL[1], 1],
  [36.7, NIVEL[2], 1], [47.6, NIVEL[2], 1], [48.8, NIVEL[3], 1], [62.8, NIVEL[3], 1], [64.4, NIVEL[0], 1], [65.2, NIVEL[0], 1], [DUR, 1650, .44],
];
function camera(t) {
  let i = CAM.findIndex((k, j) => j < CAM.length - 1 && t >= k[0] && t <= CAM[j + 1][0]);
  if (i < 0) i = t < CAM[0][0] ? 0 : CAM.length - 2;
  const [t0, y0, z0] = CAM[i], [t1, y1, z1] = CAM[i + 1], u = ease.inOut((t - t0) / (t1 - t0 || 1));
  const viaja = z0 === 1 && z1 === 1 && y0 !== y1 ? 1 - .3 * Math.sin(Math.PI * u) : 1;
  return { y: lerp(y0, y1, u), z: Math.exp(lerp(Math.log(z0), Math.log(z1), u)) * viaja };
}

const PONTA = [[420, 0], [452, -110], [497, -168], [530, -262], [578, -205], [612, -150], [650, -62], [690, 0]];
const CORPO = [[690, 0], [822, 250], [958, 800], [1004, 1400], [944, 2000], [862, 2600], [722, 3150], [604, 3540], [540, 3650], [470, 3500], [330, 3050], [190, 2400], [108, 1700], [80, 1100], [168, 500], [300, 150], [420, 0]];
function poligono(g, pts) { g.beginPath(); pts.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); }

function fundo(g) {
  const ceu = g.createLinearGradient(0, -1700, 0, 0); ceu.addColorStop(0, '#01040b'); ceu.addColorStop(1, '#0c2a47');
  g.fillStyle = ceu; g.fillRect(-3000, -1800, 7000, 1800);
  const mar = g.createLinearGradient(0, 0, 0, 3800); mar.addColorStop(0, '#0f6a99'); mar.addColorStop(.25, '#0a3f66'); mar.addColorStop(.6, '#041b33'); mar.addColorStop(1, '#010409');
  g.fillStyle = mar; g.fillRect(-3000, 0, 7000, 5200);
  for (let k = 0; k < 140; k++) {
    const x = -900 + 2900 * rnd(k), y = 3900 * rnd(k + 300), r = 1.5 + 2.5 * rnd(k + 600);
    g.fillStyle = `rgba(190,235,255,${.08 + .14 * rnd(k + 900)})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  for (let k = 0; k < 5; k++) {
    const x = 120 + k * 210, raio = g.createLinearGradient(0, 0, 0, 900); raio.addColorStop(0, 'rgba(160,230,255,.10)'); raio.addColorStop(1, 'rgba(160,230,255,0)');
    g.fillStyle = raio; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 70, 0); g.lineTo(x + 250, 900); g.lineTo(x + 120, 900); g.closePath(); g.fill();
  }
}

function iceberg(g) {
  const corpo = g.createLinearGradient(0, 0, 0, 3650); corpo.addColorStop(0, 'rgba(190,240,255,.62)'); corpo.addColorStop(.5, 'rgba(90,170,210,.34)'); corpo.addColorStop(1, 'rgba(40,80,110,.30)');
  poligono(g, CORPO); g.fillStyle = corpo; g.fill(); g.lineWidth = 5; g.strokeStyle = 'rgba(200,245,255,.45)'; g.stroke();
  const ponta = g.createLinearGradient(420, -262, 690, 0); ponta.addColorStop(0, '#ffffff'); ponta.addColorStop(1, '#b8e4f5');
  poligono(g, PONTA); g.fillStyle = ponta; g.fill();
  g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-3000, -3, 7000, 6);
}

function divisorias(g, a) {
  if (a <= 0) return;
  [780, 1830, 2830].forEach((y, k) => {
    g.save(); g.globalAlpha = a; g.setLineDash([26, 20]); g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,.55)';
    g.beginPath(); g.moveTo(-200, y); g.lineTo(1280, y); g.stroke(); g.restore();
    g.save(); g.globalAlpha = a; texto(g, String(k + 2), -120, y - 110, 150, { cor: CIANO }); g.restore();
  });
  g.save(); g.globalAlpha = a; texto(g, '1', -120, -110, 150, { cor: CIANO }); g.restore();
}

function cabecalho(g, Y, nivel, ano, nome, t, tIn, tOut) {
  const a = janela(t, tIn, tOut, .3); if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  texto(g, `NÍVEL ${nivel}`, 540, Y - 750, 50, { cor: CIANO, peso: 800, contorno: '#00131f' });
  const s = .85 + .15 * ease.back(entra(t, tIn, .4));
  g.save(); g.translate(540, Y - 630); g.scale(s, s); texto(g, ano, 0, 0, 160, { brilho: 'rgba(95,225,255,.55)' }); g.restore();
  texto(g, nome, 540, Y - 492, 68, { peso: 800, max: 940 });
  g.restore();
}

function marte(g, Y, t) {
  const cx = 700, cy = Y - 150, a = janela(t, 9.2, 20.6, .35); if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  const atm = g.createRadialGradient(cx, cy, 120, cx, cy, 175); atm.addColorStop(0, 'rgba(255,140,90,.35)'); atm.addColorStop(1, 'rgba(255,140,90,0)');
  g.fillStyle = atm; g.beginPath(); g.arc(cx, cy, 175, 0, 7); g.fill();
  const p = g.createRadialGradient(cx - 45, cy - 45, 20, cx, cy, 125); p.addColorStop(0, '#ff9a5c'); p.addColorStop(1, '#8a2b12');
  g.fillStyle = p; g.beginPath(); g.arc(cx, cy, 125, 0, 7); g.fill();
  const tP = em('sonda'), tFim = em('perde') + 1.6, u = clamp((t - tP) / (tFim - tP));
  const sx = lerp(170, cx - 118, ease.inOut(u)), sy = lerp(cy - 260, cy - 20, ease.inOut(u));
  g.setLineDash([12, 12]); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.5)';
  g.beginPath(); g.moveTo(170, cy - 260); g.quadraticCurveTo(cx - 250, cy - 230, cx - 118, cy - 20); g.stroke(); g.setLineDash([]);
  if (u < 1) {
    g.save(); g.translate(sx, sy); g.fillStyle = '#e8eef2'; g.fillRect(-16, -12, 32, 24); g.fillStyle = CIANO; g.fillRect(-58, -7, 38, 14); g.fillRect(20, -7, 38, 14); g.restore();
  } else {
    const f = clamp((t - tFim) / .6);
    g.fillStyle = `rgba(255,210,120,${(1 - f) * .9})`; g.beginPath(); g.arc(cx - 118, cy - 20, 20 + 80 * f, 0, 7); g.fill();
  }
  const tu = em('libras'), b = janela(t, tu, 20.6, .3);
  if (b > 0) {
    g.globalAlpha = a * b;
    texto(g, 'lbf·s', 300, Y + 130, 92, { cor: AMARELO, fonte: MONO, peso: 700 });
    if (t >= em('newtons.')) { texto(g, '≠', 540, Y + 130, 110, { cor: VERMELHO }); texto(g, 'N·s', 780, Y + 130, 92, { cor: AMARELO, fonte: MONO, peso: 700 }); }
  }
  g.restore();
}

function foguete(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = '#f2f5f7'; g.beginPath(); g.moveTo(0, -150); g.quadraticCurveTo(38, -95, 34, 0); g.lineTo(34, 110); g.lineTo(-34, 110); g.lineTo(-34, 0); g.quadraticCurveTo(-38, -95, 0, -150); g.fill();
  g.fillStyle = '#c8d2da'; g.fillRect(-58, 40, 22, 84); g.fillRect(36, 40, 22, 84);
  g.fillStyle = '#25313a'; g.fillRect(-34, -10, 68, 12);
  const f = g.createLinearGradient(0, 110, 0, 230); f.addColorStop(0, '#fff3b0'); f.addColorStop(.4, '#ff9d2e'); f.addColorStop(1, 'rgba(255,60,20,0)');
  g.fillStyle = f; g.beginPath(); g.moveTo(-26, 110); g.lineTo(26, 110); g.lineTo(0, 235); g.closePath(); g.fill();
  g.restore();
}

function ariane(g, Y, t) {
  const a = janela(t, 22.0, 35.5, .35); if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  const tSobe = em('foguete'), tBum = em('explode');
  if (t < tBum + .05) {
    const u = ease.out((t - tSobe + .4) / 1.6);
    foguete(g, 540, lerp(Y + 250, Y - 160, u), .9);
  }
  const f = clamp((t - tBum) / 1.4);
  if (t >= tBum && f < 1) {
    const cy = Y - 160 + (1 - ease.out((tBum - tSobe + .4) / 1.6)) * 0;
    const brilho = g.createRadialGradient(540, cy, 10, 540, cy, 80 + 300 * f); brilho.addColorStop(0, `rgba(255,240,180,${1 - f})`); brilho.addColorStop(.5, `rgba(255,120,40,${.8 * (1 - f)})`); brilho.addColorStop(1, 'rgba(255,60,20,0)');
    g.fillStyle = brilho; g.beginPath(); g.arc(540, cy, 80 + 300 * f, 0, 7); g.fill();
    for (let k = 0; k < 28; k++) {
      const ang = rnd(k + 40) * Math.PI * 2, v = 380 + 420 * rnd(k + 80), d = (t - tBum);
      const x = 540 + Math.cos(ang) * v * d, y = cy + Math.sin(ang) * v * d + 500 * d * d;
      g.fillStyle = `rgba(255,${150 + 80 * rnd(k)},90,${1 - f})`; g.fillRect(x - 6, y - 6, 12, 12);
    }
  }
  const tBits = em('64'), b = janela(t, tBits, 35.5, .3);
  if (b > 0) {
    g.globalAlpha = a * b;
    const x0 = 70, w = 940 / 64, yB = Y - 300, tCabe = em('coube');
    texto(g, '64 bits', 70, yB - 70, 60, { alinhar: 'left', cor: CIANO, peso: 800 });
    for (let k = 0; k < 64; k++) {
      let q = clamp((t - tBits - k * .012) / .25); if (q <= 0) continue;
      let y = yB, cor = CIANO, x = x0 + k * w;
      if (t >= tCabe) {
        const d = t - tCabe - (k % 16) * .01;
        if (k < 16) { const m = ease.inOut(d / .6); x = lerp(x, 330 + k * w * 1.6, m); y = lerp(yB, Y - 10, m); cor = VERDE; }
        else if (d > .15) { const dd = clamp((t - tCabe - .15) / .7); y = yB + 80 * ease.out(dd); cor = VERMELHO; q *= 1 - dd; }
      }
      g.globalAlpha = a * b * q * (y > Y + 300 ? 0 : 1); g.fillStyle = cor; g.fillRect(x + 1, y, w - 3, 64);
    }
    g.globalAlpha = a * b;
    if (t >= em('16.')) { caixa(g, 316, Y - 26, 16 * w * 1.6 + 26, 96, 10, { borda: '#ffffff', grossura: 5 }); texto(g, '16 bits', 540, Y + 140, 60, { cor: '#ffffff', peso: 800 }); }
  }
  g.restore();
}

function knight(g, Y, t) {
  const a = janela(t, 37.0, 47.5, .35); if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  const tServ = em('deploy'), tVelho = em('esquece'), s = janela(t, tServ, em('45') - .3, .3);
  if (s > 0) {
    g.globalAlpha = a * s;
    for (let k = 0; k < 8; k++) {
      const x = 92 + k * 116, y = Y - 300, q = ease.back(entra(t, tServ + k * .06, .35)), velho = k === 7 && t >= tVelho;
      g.save(); g.translate(x + 48, y + 120); g.scale(q, q);
      caixa(g, -48, -120, 96, 240, 12, { fundo: velho ? '#4a0c0c' : '#0e2a1f', borda: velho ? VERMELHO : VERDE, grossura: 5 });
      for (let r = 0; r < 4; r++) { g.fillStyle = velho ? VERMELHO : VERDE; g.fillRect(-30, -95 + r * 52, 60, 10); }
      g.restore();
    }
    if (t >= tVelho) texto(g, 'código velho', 92 + 7 * 116 + 48, Y - 20, 46, { cor: VERMELHO, peso: 800, alinhar: 'right' });
  }
  const tG = em('45'), gA = janela(t, tG, 47.5, .3);
  if (gA > 0) {
    g.globalAlpha = a * gA;
    const x0 = 90, x1 = 990, yTop = Y - 330, yBot = Y + 120, u = clamp((t - tG) / 4.2);
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.25)'; for (let r = 0; r <= 4; r++) { g.beginPath(); g.moveTo(x0, yTop + r * (yBot - yTop) / 4); g.lineTo(x1, yTop + r * (yBot - yTop) / 4); g.stroke(); }
    g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = VERMELHO; g.beginPath();
    const n = Math.max(2, Math.floor(80 * u));
    for (let k = 0; k <= n; k++) { const p = k / 80, x = lerp(x0, x1, p), y = yTop + 30 + (yBot - yTop - 40) * (p < .25 ? .04 * Math.sin(p * 40) : ease.inOut((p - .25) / .75)) + 7 * Math.sin(k * 2.3); k ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
    const min = Math.round(45 * u);
    caixa(g, 720, yTop - 120, 270, 96, 48, { fundo: 'rgba(0,0,0,.55)', borda: '#ffffff', grossura: 4 });
    texto(g, `${min} min`, 855, yTop - 72, 62, { fonte: MONO, peso: 700, contorno: false });
  }
  g.restore();
}

function radar(g, Y, t) {
  const a = janela(t, 49.4, 62.7, .4); if (a <= 0) return;
  const cx = 540, cy = Y - 150, R = 230;
  g.save(); g.globalAlpha = a;
  g.fillStyle = 'rgba(0,30,12,.85)'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  g.lineWidth = 4; g.strokeStyle = 'rgba(80,255,140,.55)';
  for (const r of [R, R * .66, R * .33]) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
  g.beginPath(); g.moveTo(cx - R, cy); g.lineTo(cx + R, cy); g.moveTo(cx, cy - R); g.lineTo(cx, cy + R); g.stroke();
  const ang = (t - 49.4) * 2.2, var_ = g.createConicGradient ? g.createConicGradient(ang - .9, cx, cy) : null;
  if (var_) { var_.addColorStop(0, 'rgba(80,255,140,0)'); var_.addColorStop(.14, 'rgba(80,255,140,.45)'); var_.addColorStop(.15, 'rgba(80,255,140,0)'); g.fillStyle = var_; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); }
  const tM = em('cinco'), tSol = em('Era'), tFalso = em('alarme');
  for (let k = 0; k < 5; k++) {
    const q = entra(t, tM + k * .14, .2); if (q <= 0) continue;
    const bx = cx - 120 + k * 58, by = cy - 120 + 26 * Math.sin(k * 1.9), falso = t >= tSol;
    g.globalAlpha = a * q * (falso ? .35 : 1); g.fillStyle = falso ? '#9aa7a0' : VERMELHO;
    g.beginPath(); g.arc(bx, by, 16, 0, 7); g.fill();
  }
  g.globalAlpha = a;
  if (t >= tSol) {
    const s = janela(t, tSol, 62.7, .5), sol = g.createRadialGradient(cx + 170, cy - 150, 10, cx + 170, cy - 150, 150);
    sol.addColorStop(0, `rgba(255,236,150,${.95 * s})`); sol.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = sol; g.beginPath(); g.arc(cx + 170, cy - 150, 150, 0, 7); g.fill();
  }
  if (t >= tFalso) {
    const q = ease.back(entra(t, tFalso, .35));
    g.save(); g.translate(cx, cy + R + 100); g.scale(q, q);
    caixa(g, -300, -58, 600, 116, 14, { fundo: 'rgba(5,40,20,.92)', borda: VERDE, grossura: 6 });
    texto(g, 'ALARME FALSO', 0, 2, 70, { cor: VERDE, contorno: false });
    g.restore();
  }
  g.restore();
}

function placar(g, t) {
  const a = janela(t, 8.9, 63.6, .4); if (a <= 0) return;
  const marcos = [[em('125'), 0, 125], [em('370'), 125, 495], [em('440'), 495, 935]];
  let v = 0; for (const [t0, de, ate] of marcos) if (t >= t0) v = lerp(de, ate, ease.out((t - t0) / .7));
  const pulso = Math.max(0, ...marcos.map(([t0]) => t >= t0 ? 1 - clamp((t - t0) / .5) : 0));
  g.save(); g.globalAlpha = a;
  caixa(g, 150, 46, 780, 112, 56, { fundo: 'rgba(10,0,0,.72)', borda: pulso > 0 ? `rgba(255,59,59,${.4 + .6 * pulso})` : 'rgba(255,255,255,.25)', grossura: 5 });
  texto(g, 'PREJUÍZO', 200, 102, 44, { alinhar: 'left', cor: '#ffb3b3', peso: 800, contorno: false });
  texto(g, `US$ ${fmt(Math.round(v))} mi`, 890, 104, 70 * (1 + .12 * pulso), { alinhar: 'right', cor: '#ffffff', contorno: false });
  g.restore();
}

function titulo(g, t) {
  const a = Math.max(janela(t, -1, 7.7, .35), janela(t, 65.5, undefined, .5)); if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  texto(g, 'O ICEBERG', 540, 150, 118, { brilho: 'rgba(95,225,255,.5)' });
  texto(g, 'DOS BUGS MAIS CAROS', 540, 262, 74, { cor: AMARELO, peso: 900, max: 960 });
  g.restore();
}

function fundoDoIceberg(g, t) {
  const a = janela(t, em('fundo') - .1, 8.0, .3); if (a <= 0) return;
  const p = .5 + .5 * Math.sin((t - em('fundo')) * 6);
  const brilho = g.createRadialGradient(540, 3480, 10, 540, 3480, 420); brilho.addColorStop(0, `rgba(255,50,50,${.75 * a})`); brilho.addColorStop(1, 'rgba(255,50,50,0)');
  g.fillStyle = brilho; g.beginPath(); g.arc(540, 3480, 420, 0, 7); g.fill();
  g.save(); g.globalAlpha = a; texto(g, '?', 540, 3440, 300 + 20 * p, { cor: '#ffffff', brilho: 'rgba(255,40,40,.8)' }); g.restore();
}

function seuBug(g, t) {
  const tB = em('aquele'), a = janela(t, tB, DUR - .3, .3); if (a <= 0) return;
  const q = ease.back(entra(t, tB, .4));
  g.save(); g.globalAlpha = a; g.translate(555, -390); g.scale(q, q);
  caixa(g, -230, -62, 460, 124, 62, { fundo: AMARELO, borda: '#ffffff', grossura: 6, sombra: true });
  texto(g, 'SEU BUG', 0, 4, 76, { cor: '#111', contorno: false });
  g.strokeStyle = AMARELO; g.lineWidth = 8; g.beginPath(); g.moveTo(-20, 62); g.lineTo(-20, 140); g.stroke();
  g.restore();
}

window.FILM = {
  formato: '9:16', locale: 'pt-BR', fps: 30, duration: DUR,
  audio: 'voiceover.mp3',
  vinheta: false,
  legenda: { destaques: ['NASA', 'Marte', 'Ariane', 'Knight', 'Capital', 'Stanislav', 'Petrov,', 'superfície.'], numeros: true },
  cena(g, t) {
    const c = camera(t);
    g.save(); g.translate(540, 960); g.scale(c.z, c.z); g.translate(-540, -c.y);
    fundo(g); iceberg(g);
    divisorias(g, Math.max(janela(t, -1, 8.2, .4), janela(t, 65.6, undefined, .5)));
    fundoDoIceberg(g, t);
    cabecalho(g, NIVEL[0], 1, '1999', 'Mars Climate Orbiter', t, 8.9, 20.7);
    cabecalho(g, NIVEL[1], 2, '1996', 'Foguete Ariane 5', t, 21.95, 35.5);
    cabecalho(g, NIVEL[2], 3, '2012', 'Knight Capital', t, 36.75, 47.5);
    cabecalho(g, NIVEL[3], 4, '1983', 'Alerta nuclear soviético', t, 48.85, 62.7);
    marte(g, NIVEL[0], t); ariane(g, NIVEL[1], t); knight(g, NIVEL[2], t); radar(g, NIVEL[3], t);
    seuBug(g, t);
    g.restore();
    const fundoEscuro = clamp((c.y - 1500) / 2000);
    if (fundoEscuro > 0) { g.fillStyle = `rgba(0,0,0,${.35 * fundoEscuro * (c.z > .9 ? 1 : 0)})`; g.fillRect(0, 0, 1080, 1920); }
    placar(g, t); titulo(g, t);
  },
  layers: [
    { type: 'mascote', lado: 'dir', tamanho: .44, in: .15, direcoes: true,
      poses: [[em('acerta.'), 'orgulho'], [em('aquele'), 'olha-isso'], [em('explode'), 'susto'], [em('perde', 2), 'susto']] },
  ],
};

function rnd(s) { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
