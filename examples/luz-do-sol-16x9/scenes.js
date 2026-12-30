const { film } = Explainer;
const { person, place, prop, camera, word, count, block, dot, line, curve, shape } = Cartoon;

const PROF = { hair: 'short', hairColor: '#3a2620', beard: '#3a2620', skin: 'tan', top: '#f6f8fb', tie: '#d1493f', legs: '#3b4570', glasses: '#26282e', seed: 1 };
const CHILD = { leg: 86, torso: 150, width: 138, headW: 160, headH: 182 };
const KIDS = [
  { ...CHILD, hair: 'spiky', hairColor: '#c65a2e', skin: 'light', top: '#e4504a', seed: 2 },
  { ...CHILD, hair: 'long', hairColor: '#2c2a3a', skin: 'brown', top: '#3fb6a8', seed: 3 },
  { ...CHILD, hair: 'curly', hairColor: '#2b2224', skin: 'dark', top: '#ffc93c', seed: 4 },
  { ...CHILD, hair: 'bob', hairColor: '#7a3b2e', skin: 'light', top: '#9aa8d8', blush: '#ffb8a8', seed: 5 },
  { ...CHILD, hair: 'bun', hairColor: '#3a2620', skin: 'tan', top: '#7fbf84', seed: 6 },
];
const CHALK = '#fff6c4';
const LIGHT = '#ffd668';
const clamp = v => Math.max(0, Math.min(1, v));
const ease = v => 1 - (1 - clamp(v)) ** 3;

function chalkboard(g, x, y, w, h, paint) {
  prop(g, 'screen', { x, y, w, h, stand: 0, color: '#8a6446', paint: (g, w, h) => { block(g, -w / 2, -h, w, h, 0, '#2f5d50'); paint && paint(g, w, h); } });
}

function earth(g, x, y, r) {
  dot(g, x, y, r, '#3d8bff');
  dot(g, x - r * .35, y - r * .25, r * .38, '#6cc58a');
  dot(g, x + r * .3, y + r * .35, r * .3, '#6cc58a');
}

function space(g) {
  place(g, { wall: '#1f2a4d', floor: '#1f2a4d', base: null, y: 0 });
  for (let i = 0; i < 70; i++) dot(g, (i * 263) % 1920, (i * 157) % 1080, 2 + (i % 3), '#c9d4ff');
}

function classroom(g, T, { night = false, beam = 1, board } = {}) {
  place(g, { wall: night ? '#2b3560' : '#cfe6ea', floor: night ? '#3b4570' : '#e2c9a0', y: 850 });
  prop(g, 'window', { x: 300, y: 560, night });
  if (!night && beam > 0) {
    g.globalAlpha = .28 * beam;
    shape(g, [[140, 260, 0], [460, 260, 0], [1060, 1000, 0], [520, 1000, 0]], 0, LIGHT);
    g.globalAlpha = 1;
  }
  chalkboard(g, 1240, 560, 900, 380, board || ((g, w, h) => {
    earth(g, -w / 2 + 150, -h / 2, 60);
    dot(g, w / 2 - 150, -h / 2, 80, LIGHT);
    line(g, [[-w / 2 + 230, -h / 2], [w / 2 - 250, -h / 2]], CHALK, 8);
  }));
  prop(g, 'clock', { x: 620, y: 150, scale: .6, hour: 9, minute: 40 });
}

function desks(g, T, beats, { look = 'left', scale = .82 } = {}) {
  KIDS.slice(0, 4).forEach((kid, i) => person(g, T, kid, { x: 1100 + i * 190, y: 940, scale, look, beats: beats(i) }));
  prop(g, 'table', { x: 1195, y: 960, w: 380, h: 120, color: '#c98f5e' });
  prop(g, 'table', { x: 1575, y: 960, w: 380, h: 120, color: '#c98f5e' });
}

film({
  audio: 'voiceover.mp3',
  caption: true,
  flat: true,
  scenes: [
    [0, (g, t, m, T) => camera(g, T, [[0, 760, 540, 1.25], [at('minutos'), 960, 540, 1]], () => {
      classroom(g, T, { board: (g, w, h) => { dot(g, w / 2 - 130, -h + 110, 60, LIGHT); word(g, T - at('8'), '8 min', { x: -40, y: -h / 2, size: 180, color: CHALK }); } });
      person(g, T, PROF, { x: 720, y: 940, scale: 1.05, flip: true, talk: true, beats: [[0, { mood: 'happy', pose: 'point', look: 'right' }], [at('minutos'), { mood: 'proud', pose: 'show', look: 'viewer' }]] });
      desks(g, T, i => [[0, { mood: 'curious', look: 'left' }], [at('8') + .15 + i * .12, { mood: 'shocked', look: 'up-left' }]]);
    })],

    [at('turma'), (g, t, m, T) => {
      place(g, { wall: '#d9e4f5', floor: '#bccbe3', y: 850 });
      chalkboard(g, 1180, 760, 1100, 560, (g, w, h) => {
        const p = ease((T - at('rapida')) / .35);
        if (p > 0) {
          line(g, [[-w / 2 + 60, -h / 2], [-w / 2 + 60 + (w - 160) * p, -h / 2]], CHALK, 14);
          dot(g, -w / 2 + 60 + (w - 160) * p, -h / 2, 26, LIGHT);
        }
      });
      person(g, T, PROF, { x: 430, y: 945, scale: 1.3, talk: true, beats: [[0, { mood: 'happy', pose: 'wave', look: 'viewer' }], [at('rapida'), { mood: 'proud', pose: 'up', look: 'right' }]] });
    }],

    [at('anda'), (g, t, m, T) => {
      place(g, { wall: '#ffe0bd', floor: '#d9b98f', y: 850 });
      chalkboard(g, 1130, 800, 1300, 640, (g, w, h) => {
        count(g, T - at('300'), { to: 300, suffix: ' mil', x: 0, y: -h / 2 - 40, size: 230, color: CHALK });
        word(g, T - at('quilometros'), 'km/s', { x: 0, y: -h / 2 + 150, size: 110, color: LIGHT });
      });
      person(g, T, PROF, { x: 260, y: 945, scale: 1.15, talk: true, beats: [[0, { mood: 'curious', pose: 'show', look: 'right' }], [at('segundo') - .2, { mood: 'proud', pose: 'point', look: 'viewer' }]] });
    }],

    [at('Em'), (g, t, m, T) => {
      space(g);
      const t0 = at('segundo', 2), a = clamp(T - t0) * 7 * Math.PI * 2 - Math.PI / 2;
      earth(g, 720, 500, 190);
      if (T >= t0) {
        curve(g, 720, 500, 260, a - 1.4, a, LIGHT, 16);
        dot(g, 720 + Math.cos(a) * 260, 500 + Math.sin(a) * 260, 22, '#ffffff');
      }
      count(g, T - t0, { to: 7, dur: 1, suffix: 'x', x: 1450, y: 470, size: 300, color: LIGHT });
    }],

    [at('so'), (g, t, m, T) => camera(g, T, [[0, 520, 500, 1.35], [at('150') - .2, 960, 520, 1]], () => {
      space(g);
      prop(g, 'sun', { x: 260, y: 500, scale: 1.6, color: LIGHT });
      earth(g, 1680, 500, 48);
      const p = ease((T - at('150')) / .6);
      for (let x = 500; x < 500 + 1110 * p; x += 60) line(g, [[x, 500], [x + 30, 500]], '#c9d4ff', 8);
      count(g, T - at('150'), { to: 150, suffix: ' mi km', x: 1090, y: 380, size: 130, color: '#ffffff' });
    })],

    [at('isso'), (g, t, m, T) => camera(g, T, [[0, 960, 540, 1], [at('20'), 1020, 520, 1.12]], () => {
      place(g, { wall: '#ffe0bd', floor: '#d9b98f', y: 850 });
      prop(g, 'clock', { x: 1330, y: 360, scale: 2.1, hour: 12, minute: 8.33 * clamp((T - at('isso')) / 2.6) });
      word(g, T - at('20'), '8 min 20 s', { x: 1330, y: 760, size: 120, color: '#d1493f' });
      person(g, T, KIDS[0], { x: 600, y: 945, scale: 1.4, beats: [[0, { mood: 'curious', pose: 'think', look: 'right' }], [at('20') + .15, { mood: 'shocked', pose: 'scared', look: 'viewer' }]] });
    })],

    [at('lua', 1, -.6), (g, t, m, T) => {
      space(g);
      earth(g, 460, 500, 170);
      dot(g, 1520, 470, 70, '#d7dbe3');
      dot(g, 1500, 450, 14, '#b9bfca');
      dot(g, 1545, 495, 10, '#b9bfca');
      const p = clamp((T - at('chega')) / 1.28);
      if (p > 0 && p < 1) dot(g, 1440 - 790 * p, 480, 20, '#ffffff');
      if (p > 0) line(g, [[1440, 480], [1440 - 790 * p, 480]], LIGHT, 8);
      word(g, T - at('segundo', 3), '1,3 s', { x: 1000, y: 260, size: 170, color: LIGHT });
    }],

    [at('algumas', 1, -.45), (g, t, m, T) => camera(g, T, [[0, 960, 600, 1.15], [at('milhares'), 960, 540, 1]], () => {
      classroom(g, T, { night: true });
      for (let i = 0; i < 46; i++) {
        const shown = T >= at('estrelas') - .3 + (i % 12) * .06;
        if (shown) dot(g, 80 + (i * 397) % 1760, 60 + (i * 131) % 330, 5 + (i % 4) * 2, i % 5 ? '#fff3c4' : '#ffffff');
      }
      person(g, T, PROF, { x: 560, y: 940, scale: 1.05, talk: true, beats: [[0, { mood: 'happy', pose: 'up', look: 'up' }]] });
      desks(g, T, i => [[0, { mood: 'curious', look: 'up' }], [at('milhares') + i * .14, { mood: 'shocked', pose: i % 2 ? 'up' : 'rest', look: 'up' }]]);
    })],

    [at('sumisse', 1, -.4), (g, t, m, T) => {
      const gone = T >= at('agora'), dark = T >= at('depois') - .1;
      place(g, { wall: dark ? '#2f3f6e' : '#a9dcf3', floor: dark ? '#3f6b4c' : '#7fbf84', y: 820 });
      if (!gone) prop(g, 'sun', { x: 1450, y: 260, scale: 1.2, color: LIGHT });
      if (!dark) {
        g.globalAlpha = .3;
        shape(g, [[1380, 230, 0], [1520, 290, 0], [1000, 960, 0], [420, 960, 0]], 0, LIGHT);
        g.globalAlpha = 1;
      }
      prop(g, 'tree', { x: 1700, y: 830, scale: 1.3 });
      KIDS.slice(1, 4).forEach((kid, i) => person(g, T, kid, { x: 420 + i * 240, y: 945, scale: 1.05, beats: [[0, { mood: 'happy', look: 'up-right' }], [at('agora') + .2 + i * .1, { mood: 'curious', look: 'up-right' }], [at('depois') + i * .12, { mood: 'shocked', pose: 'scared', look: 'viewer' }]] }));
      if (gone && !dark) word(g, T - at('perceber'), '8:00', { x: 1450, y: 600, size: 150, color: '#d1493f' });
    }],

    [at('seja', 1, -.3), (g, t, m, T) => camera(g, T, [[0, 960, 540, 1], [at('passado'), 700, 520, 1.3]], () => {
      classroom(g, T);
      person(g, T, PROF, { x: 640, y: 940, scale: 1.05, talk: true, beats: [[0, { mood: 'happy', pose: 'show', look: 'right' }], [at('passado'), { mood: 'laugh', pose: 'cheer', look: 'viewer' }]] });
      desks(g, T, i => [[0, { mood: 'curious', look: 'left' }], [at('sempre') + i * .13, { mood: 'laugh', pose: i % 2 ? 'cheer' : 'rest', look: 'left' }]]);
    })],
  ],
}).catch(error => {
  const notice = document.createElement('output');
  notice.id = 'error';
  notice.textContent = error.message;
  document.body.append(notice);
});
