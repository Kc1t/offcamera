const { film } = Explainer;
const { person, place, prop, camera, word, count, block, dot, line } = Cartoon;

const PROF = { hair: 'tuft', hairColor: '#4a2f27', skin: 'light', top: '#3d5fc4', tie: '#ffc93c', legs: '#2f343d', glasses: '#26282e', seed: 1 };
const CHILD = { leg: 86, torso: 150, width: 138, headW: 160, headH: 182 };
const KIDS = [
  { ...CHILD, hair: 'spiky', hairColor: '#c65a2e', skin: 'light', top: '#e4504a', seed: 2 },
  { ...CHILD, hair: 'long', hairColor: '#2c2a3a', skin: 'brown', top: '#3fb6a8', seed: 3 },
  { ...CHILD, hair: 'curly', hairColor: '#2b2224', skin: 'dark', top: '#ffc93c', seed: 4 },
  { ...CHILD, hair: 'bob', hairColor: '#7a3b2e', skin: 'light', top: '#9aa8d8', blush: '#ffb8a8', seed: 5 },
];
const PARTS = ['#e4504a', '#3fb6a8', '#e0a72e'];
const BOX = '#c98f5e';
const OPUS = '#d97757';
const SONNET = '#5a6acf';
const clamp = v => Math.max(0, Math.min(1, v));
const ease = v => 1 - (1 - clamp(v)) ** 3;
const mix = (a, b, p) => a + (b - a) * p;
const between = p => [(p.hands.left[0] + p.hands.right[0]) / 2, (p.hands.left[1] + p.hands.right[1]) / 2 + 110];

function box(g, x, y, s, color = BOX) {
  block(g, x - 90 * s, y - 130 * s, 180 * s, 130 * s, 16 * s, color);
  block(g, x - 100 * s, y - 150 * s, 200 * s, 34 * s, 12 * s, Cartoon.shade(color, -.15));
  block(g, x - 14 * s, y - 150 * s, 28 * s, 150 * s, 4 * s, Cartoon.shade(color, .25));
}

function sheet(g, x, y, s, color) {
  block(g, x - 60 * s, y - 80 * s, 120 * s, 160 * s, 10 * s, '#ffffff');
  for (let i = 0; i < 4; i++) block(g, x - 40 * s, y - 52 * s + i * 32 * s, (i === 3 ? 50 : 80) * s, 12 * s, 6 * s, color);
}

function flight(T, start, dur, from, to, lift = 160) {
  const p = ease((T - start) / dur);
  return [mix(from[0], to[0], p), mix(from[1], to[1], p) - Math.sin(Math.PI * p) * lift, p];
}

function baton(g, p, T) {
  const [x, y] = p.hands.left[1] < p.hands.right[1] ? p.hands.left : p.hands.right;
  const a = -1.2 + Math.sin(T * 6) * .35;
  line(g, [[x, y], [x + Math.cos(a) * 160, y + Math.sin(a) * 160]], '#2f343d', 10);
  dot(g, x + Math.cos(a) * 160, y + Math.sin(a) * 160, 10, '#ffffff');
}

function badge(g, T, t0, x, y, text, color, w = 270) {
  const p = ease((T - t0) / .25);
  if (p <= 0) return;
  block(g, x - w / 2 * p, y - 44, w * p, 88, 44, color);
  if (p > .7) word(g, 5, text, { x, y: y + 18, size: 54, color: '#ffffff' });
}

function laptopAt(g, x, y, lit) {
  prop(g, 'table', { x, y: y + 20, w: 300, h: 90, color: '#c98f5e' });
  prop(g, 'laptop', { x, y: y - 100, scale: .62, color: lit ? '#cfd6e2' : '#aeb6c2' });
}

function chatWindow(g, T, x, y, w, h, typed, start) {
  block(g, x, y, w, h, 28, '#ffffff');
  block(g, x, y, w, 70, [28, 28, 0, 0], '#e8ebf2');
  for (let i = 0; i < 3; i++) dot(g, x + 40 + i * 34, y + 35, 10, ['#e4504a', '#e0a72e', '#3fb6a8'][i]);
  block(g, x + 40, y + h - 130, w - 80, 90, 45, '#f1f3f8');
  const n = Math.floor(clamp((T - start) / .9) * typed.length);
  if (n > 0) word(g, 5, typed.slice(0, n), { x: x + 80, y: y + h - 70, size: 46, color: '#2f343d', align: 'left' });
  if (n === typed.length) {
    const sent = ease((T - start - 1.05) / .3);
    block(g, x + w - 140, y + h - 120, 70, 70, 35, sent > 0 ? OPUS : '#c9ced8');
    line(g, [[x + w - 120, y + h - 85], [x + w - 90, y + h - 85]], '#ffffff', 8);
    line(g, [[x + w - 102, y + h - 100], [x + w - 88, y + h - 85], [x + w - 102, y + h - 70]], '#ffffff', 8);
    if (sent >= 1) { block(g, x + w - 700, y + 110, 640, 100, 50, OPUS); word(g, 5, typed, { x: x + w - 380, y: y + 175, size: 46, color: '#ffffff' }); }
  }
}

function browser(g, x, y, s, color) {
  block(g, x - 150 * s, y - 100 * s, 300 * s, 200 * s, 18 * s, '#ffffff');
  block(g, x - 150 * s, y - 100 * s, 300 * s, 40 * s, [18 * s, 18 * s, 0, 0], color);
  block(g, x - 120 * s, y - 40 * s, 240 * s, 30 * s, 15 * s, '#eef1f6');
  for (let r = 0; r < 3; r++) block(g, x - 120 * s, y + 10 * s + r * 26 * s, (r === 2 ? 120 : 220) * s, 14 * s, 7 * s, Cartoon.shade(color, .35));
}

function contextBar(g, x, y, fill, color) {
  block(g, x - 34, y - 300, 68, 300, 20, '#1d2647');
  const h = 280 * clamp(fill);
  if (h > 0) block(g, x - 24, y - 10 - h, 48, h, 14, color);
}

film({
  audio: 'voiceover.mp3',
  caption: true,
  flat: true,
  scenes: [
    [0, (g, t, m, T) => {
      place(g, { wall: '#e3e6ec', floor: '#c9ced8', y: 850 });
      block(g, 0, 0, 640, 850, 0, '#d4d8e0');
      block(g, 636, 0, 10, 1080, 0, '#ffffff');
      person(g, T, KIDS[0], { x: 320, y: 900, scale: 1.15, beats: [[0, { mood: 'worried', look: 'down' }], [at('sozinho'), { mood: 'sad', pose: 'facepalm', look: 'down' }]] });
      laptopAt(g, 320, 960, false);
      KIDS.slice(1).forEach((kid, i) => {
        person(g, T, kid, { x: 900 + i * 360, y: 900, scale: 1.15, beats: [[0, { mood: 'curious', look: 'down' }], [at('90') + .1 + i * .12, { mood: 'happy', pose: 'cheer', look: 'viewer' }]] });
        laptopAt(g, 900 + i * 360, 960, true);
      });
      word(g, 5, '1 agente', { x: 320, y: 140, size: 80, color: '#7f8694' });
      word(g, T - at('90'), '+90%', { x: 1260, y: 180, size: 220, color: '#2f9e5b' });
    }],

    [at('truque', 1, -.25), (g, t, m, T) => camera(g, T, [[0, 960, 420, 1.6], [at('orquestracao'), 960, 540, 1]], () => {
      place(g, { wall: '#ffe0bd', floor: '#d9b98f', y: 850 });
      prop(g, 'shelf', { x: 1560, y: 330 });
      const p = person(g, T, PROF, { x: 960, y: 940, scale: 1.2, talk: true, beats: [[0, { mood: 'curious', pose: 'think', look: 'viewer' }], [at('orquestracao'), { mood: 'proud', pose: 'up', look: 'up-right' }]] });
      if (T >= at('orquestracao')) baton(g, p, T);
      KIDS.slice(0, 3).forEach((kid, i) => person(g, T, kid, { x: [380, 1540, 1780][i], y: 960, scale: .8, flip: i > 0, beats: [[0, { mood: 'curious', look: i ? 'left' : 'right' }], [at('orquestracao') + .2 + i * .12, { mood: 'happy', pose: 'cheer', look: i ? 'up-left' : 'up-right' }]] }));
    })],

    [at('voce'), (g, t, m, T) => {
      place(g, { wall: '#d9e4f5', floor: '#bccbe3', y: 850 });
      chatWindow(g, T, 120, 170, 1000, 560, 'Pesquise carros elétricos', at('prompt') - .2);
      const sent = at('prompt') + .85;
      if (T >= sent && T < sent + .7) { const [x, y] = flight(T, sent, .6, [1080, 640], [1500, 520], 120); sheet(g, x, y, .7, OPUS); }
      person(g, T, PROF, { x: 1500, y: 940, scale: 1.15, talk: true, flip: true, beats: [[0, { mood: 'curious', pose: 'rest', look: 'left' }], [sent + .5, { mood: 'happy', pose: 'hips', look: 'viewer' }]] });
      badge(g, T, at('principal'), 1500, 200, 'Opus 4', OPUS);
    }],

    [at('ele'), (g, t, m, T) => camera(g, T, [[0, 960, 540, 1], [at('quebra'), 900, 520, 1.1]], () => {
      place(g, { wall: '#d3ecd2', floor: '#e8cfa6', y: 850 });
      const p = person(g, T, PROF, { x: 900, y: 940, scale: 1.2, talk: true, beats: [[0, { mood: 'curious', pose: 'hold', look: 'up-right' }], [at('quebra'), { mood: 'proud', pose: 'hold', look: 'down' }]] });
      badge(g, T, -1, 900, 120, 'Opus 4', OPUS);
      const plan = ease((T - at('plano') + .2) / .35);
      if (plan > 0) {
        dot(g, 1100, 400, 14 * plan, '#ffffff'); dot(g, 1150, 350, 22 * plan, '#ffffff');
        block(g, 1180, 120, 520 * plan, 230 * plan, 40, '#ffffff');
        if (plan > .8) for (let r = 0; r < 3; r++) {
          word(g, 5, String(r + 1), { x: 1230, y: 180 + r * 60, size: 44, color: PARTS[r] });
          block(g, 1270, 160 + r * 60, (r === 1 ? 260 : 340), 22, 11, PARTS[r]);
        }
      }
      const at0 = between(p);
      if (T < at('quebra')) box(g, at0[0], at0[1], 1.3);
      else PARTS.forEach((color, i) => box(g, at0[0] + (i - 1) * 190 * ease((T - at('quebra')) / .35), at0[1] - 20, .8, color));
    })],

    [at('cria', 1, -.3), (g, t, m, T) => {
      place(g, { wall: '#e9e1f5', floor: '#cfc3e3', y: 850 });
      person(g, T, PROF, { x: 220, y: 940, scale: .95, talk: true, beats: [[0, { mood: 'happy', pose: 'point', look: 'right' }]] });
      KIDS.slice(0, 3).forEach((kid, i) => {
        const x = 720 + i * 450, arrive = at('subagentes') - .3 + i * .15;
        const [bx, by, p] = flight(T, at('cria') - .2 + i * .15, .5, [330, 640], [x, 820], 200);
        person(g, T, kid, { x, y: 900, scale: 1.1, beats: [[0, { mood: 'curious', look: 'left' }], [arrive + .2, { mood: 'happy', pose: 'hold', look: 'down' }], [at('tempo') + i * .08, { mood: 'proud', pose: 'hold', look: 'down' }]] });
        laptopAt(g, x, 960, true);
        if (p < 1) box(g, bx, by, .7, PARTS[i]);
        badge(g, T, at('subagentes') + i * .12, x, 140, 'Sonnet 4', SONNET, 300);
        const web = ease((T - at('buscam') - i * .12) / .3);
        if (web > 0) browser(g, x, 340, web, PARTS[i]);
      });
    }],

    [at('cada'), (g, t, m, T) => camera(g, T, [[0, 960, 540, 1], [at('chefe'), 1300, 520, 1.15]], () => {
      place(g, { wall: '#2f3f6e', floor: '#3b4570', y: 850 });
      KIDS.slice(0, 3).forEach((kid, i) => {
        const x = 260 + i * 380;
        person(g, T, kid, { x, y: 900, scale: 1.05, beats: [[0, { mood: 'happy', pose: 'hold', look: 'down' }]] });
        laptopAt(g, x, 960, true);
        contextBar(g, x + 150, 520, ease((T - at('janela') - i * .15) / 1.2) * (.75 + i * .08), PARTS[i]);
      });
      person(g, T, PROF, { x: 1560, y: 940, scale: 1.15, talk: true, flip: true, beats: [[0, { mood: 'curious', pose: 'rest', look: 'left' }], [at('chefe'), { mood: 'happy', pose: 'hips', look: 'viewer' }]] });
      contextBar(g, 1800, 520, .15, OPUS);
      word(g, T - at('janela'), 'Contexto', { x: 640, y: 140, size: 70, color: '#ffffff' });
    })],

    [at('fim'), (g, t, m, T) => {
      place(g, { wall: '#ffd9d0', floor: '#e2b79d', y: 850 });
      person(g, T, PROF, { x: 1460, y: 940, scale: 1.15, talk: true, flip: true, beats: [[0, { mood: 'curious', pose: 'rest', look: 'left' }], [at('junta'), { mood: 'proud', pose: 'show', look: 'viewer' }]] });
      const target = [1080, 330];
      KIDS.slice(0, 3).forEach((kid, i) => {
        const x = 260 + i * 300;
        person(g, T, kid, { x, y: 940, scale: .9, flip: true, beats: [[0, { mood: 'happy', pose: 'show', look: 'right' }], [at('devolvem') + .5 + i * .2, { mood: 'happy', pose: 'rest', look: 'right' }]] });
        if (T < at('junta')) { const [sx, sy] = flight(T, at('devolvem') + i * .2, .6, [x + 60, 640], [target[0] - 150 + i * 150, target[1]], 200); sheet(g, sx, sy, .9, PARTS[i]); }
      });
      if (T >= at('junta')) {
        sheet(g, target[0], target[1], 1 + .5 * ease((T - at('junta')) / .4), OPUS);
        if (T >= at('resposta')) line(g, [[target[0] + 40, target[1] + 60], [target[0] + 80, target[1] + 100], [target[0] + 160, target[1] + 10]], '#2f9e5b', 22);
      }
    }],

    [at('mas'), (g, t, m, T) => camera(g, T, [[0, 960, 540, 1.1], [at('porem'), 960, 380, 1.9]], () => {
      place(g, { wall: '#4d5a8c', floor: '#3b4570', base: '#6672a3', y: 850 });
      person(g, T, PROF, { x: 960, y: 940, scale: 1.2, talk: true, beats: [[0, { mood: 'skeptical', pose: 'mouth', look: 'viewer' }]] });
    })],

    [at('esse'), (g, t, m, T) => {
      place(g, { wall: '#f3ecd8', floor: '#d9c9a3', y: 850 });
      person(g, T, PROF, { x: 340, y: 940, scale: 1.15, talk: true, beats: [[0, { mood: 'worried', pose: 'think', look: 'right' }], [at('15') + .3, { mood: 'shocked', pose: 'facepalm', look: 'viewer' }]] });
      const stack = (x, n, c) => { for (let i = 0; i < n; i++) block(g, x - 80, 820 - i * 34, 160, 34, 17, i % 2 ? c : Cartoon.shade(c, -.12)); };
      stack(900, 1, '#9aa8d8');
      word(g, 5, 'Chat', { x: 900, y: 920, size: 64, color: '#5a5f6b' });
      stack(1450, Math.max(1, Math.round(15 * ease((T - at('15')) / .9))), '#7d8ce0');
      word(g, 5, 'Multiagente', { x: 1450, y: 920, size: 64, color: '#5a5f6b' });
      count(g, T - at('15'), { to: 15, dur: .9, suffix: 'x', x: 1720, y: 280, size: 170, color: '#d1493f' });
      word(g, T - at('tokens'), 'Tokens', { x: 1720, y: 400, size: 70, color: '#5a5f6b' });
    }],

    [at('entao'), (g, t, m, T) => {
      place(g, { wall: '#cfe6ea', floor: '#b7d6c4', y: 850 });
      prop(g, 'screen', { x: 1180, y: 790, w: 1000, h: 600, stand: 0, color: '#8a6446', paint: (g, w, h) => {
        block(g, -w / 2, -h, w, h, 0, '#2f5d50');
        const grow = ease((T - at('grandes') + .4) / .4);
        block(g, -300 * grow, -h / 2 - 180 * grow, 600 * grow, 360 * grow, 20, '#fff6c4');
        const cut = ease((T - at('dividir')) / .4);
        if (cut > 0) {
          line(g, [[0, -h / 2 - 180 * cut], [0, -h / 2 + 180 * cut]], '#2f5d50', 14);
          line(g, [[-300 * cut, -h / 2], [300 * cut, -h / 2]], '#2f5d50', 14);
        }
      } });
      person(g, T, PROF, { x: 380, y: 940, scale: 1.15, talk: true, beats: [[0, { mood: 'skeptical', pose: 'think', look: 'right' }], [at('dividir'), { mood: 'proud', pose: 'point', look: 'viewer' }]] });
    }],

    [at('perguntar', 1, -.3), (g, t, m, T) => camera(g, T, [[0, 960, 540, 1], [at('resolve'), 1100, 560, 1.15]], () => {
      place(g, { wall: '#ffe0bd', floor: '#d9b98f', y: 850 });
      prop(g, 'clock', { x: 1200, y: 190, scale: 1, hour: 10, minute: 30 });
      person(g, T, KIDS[3], { x: 520, y: 940, scale: 1, beats: [[0, { mood: 'curious', pose: 'up', look: 'right' }], [at('resolve') + .2, { mood: 'laugh', pose: 'rest', look: 'viewer' }]] });
      person(g, T, KIDS[0], { x: 1120, y: 900, scale: 1.15, flip: true, beats: [[0, { mood: 'curious', look: 'down' }], [at('agente', 3) - .1, { mood: 'proud', pose: 'show', look: 'viewer' }], [at('resolve') + .3, { mood: 'laugh', pose: 'cheer', look: 'viewer' }]] });
      laptopAt(g, 1120, 960, true);
      const reply = ease((T - at('agente', 3)) / .3);
      if (reply > 0) { block(g, 760, 330, 260 * reply, 110, 40, '#ffffff'); if (reply > .8) word(g, 5, '10:30', { x: 890, y: 405, size: 60, color: '#2f343d' }); }
      person(g, T, PROF, { x: 1650, y: 940, scale: 1.1, talk: true, flip: true, beats: [[0, { mood: 'happy', pose: 'hips', look: 'left' }], [at('resolve'), { mood: 'laugh', pose: 'hips', look: 'viewer' }]] });
    })],
  ],
}).catch(error => {
  const notice = document.createElement('output');
  notice.id = 'error';
  notice.textContent = error.message;
  document.body.append(notice);
});
