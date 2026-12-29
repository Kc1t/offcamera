const { film } = Explainer;
const { person, place, prop, camera, word, block, dot } = Cartoon;

// Two voices from the same call. `talk: 0` and `talk: 1` follow the speaker marks of script.txt.
const CAIO = { hair: 'short', hairColor: '#3f2a25', skin: 'tan', top: '#2f8fe0', glasses: '#26282e', seed: 1 };
const NINA = { hair: 'curly', hairColor: '#4a2a22', skin: 'brown', top: '#ffb02e', seed: 6 };

// 5 x 3 computers on the wall. `infected` from 0 to 1 says how many already turned red.
function computers(g, w, h, infected) {
  block(g, -w / 2, -h, w, h, 0, '#22304f');
  for (let i = 0; i < 15; i++) {
    const x = -w / 2 + 92 + (i % 5) * ((w - 184) / 4), y = -h + 82 + Math.floor(i / 5) * ((h - 150) / 2), bad = (i * 7 % 15) / 15 < infected;
    block(g, x - 50, y - 36, 100, 66, 10, bad ? '#e4504a' : '#7fd0c0'); block(g, x - 62, y + 36, 124, 10, 5, '#aeb6c2');
    if (bad) { dot(g, x - 13, y - 7, 6, '#fff'); dot(g, x + 13, y - 7, 6, '#fff'); block(g, x - 16, y + 10, 32, 7, 3, '#fff'); }
  }
}
function studio(g, T, screen, caio, nina) {
  place(g, { wall: '#b9d9ea', floor: '#8fb6cf', y: 850 });
  prop(g, 'screen', { x: 960, y: 700, w: 760, h: 520, stand: 0, color: '#141b30', paint: screen });
  prop(g, 'plant', { x: 90, y: 930 }); prop(g, 'lamp', { x: 1830, y: 930 });
  person(g, T, CAIO, { x: 400, y: 942, scale: 1.2, talk: 0, beats: caio });
  person(g, T, NINA, { x: 1520, y: 942, scale: 1.2, flip: true, talk: 1, beats: nina });
}
const spread = (T, from, to) => Math.max(0, Math.min(1, (T - from) / (to - from)));

film({
  audio: 'voiceover.mp3',
  caption: true,
  flat: true,
  scenes: [
    [0, (g, t, m, T) => studio(g, T, (g, w, h) => {
      if (T < at('Gastando')) return computers(g, w, h, .72 - .72 * spread(T, at('parou'), at('hacker')) + .9 * spread(T, at('travando'), at('mundo')));
      block(g, -w / 2, -h, w, h, 0, '#2f7d52'); word(g, T - at('dez', 1), 'US$ 10', { x: 0, y: -h / 2, size: 200, color: '#ffffff' });
    }, [[0, { mood: 'curious', pose: 'show', look: 'right' }], [at('anos'), { mood: 'happy', pose: 'up', look: 'viewer' }], [at('travando'), { mood: 'worried', pose: 'point', look: 'right' }], [at('Gastando'), { mood: 'proud', pose: 'hips', look: 'viewer' }]],
      [[0, { mood: 'calm', look: 'left' }], [at('travando') + .1, { mood: 'worried' }], [at('Gastando') + .1, { mood: 'curious' }]])],
    // The camera goes to whoever speaks.
    [at('Dez', 2) - .1, (g, t, m, T) => camera(g, T, [[0, 960, 560, 1.7]], () => {
      place(g, { wall: '#ffd08a', floor: '#e3a95c', y: 850 });
      person(g, T, NINA, { x: 960, y: 960, scale: 1.2, flip: true, talk: 1, beats: [[0, { mood: 'curious', look: 'left' }], [at('Dez', 2), { mood: 'shocked', pose: 'scared', look: 'viewer', jump: 34 }]] });
    })],
    [at('Maio') - .1, (g, t, m, T) => studio(g, T, (g, w, h) => {
      if (T < at('vírus')) { block(g, -w / 2, -h, w, h, 0, '#22304f'); return word(g, T - at('2017') + .2, '2017', { x: 0, y: -h / 2, size: 230, color: '#ffffff' }); }
      if (T < at('começa')) { block(g, -w / 2, -h, w, h, 0, '#e4504a'); return word(g, T - at('WannaCry'), 'WannaCry', { x: 0, y: -h / 2, size: 116, color: '#ffffff' }); }
      if (T < at('pede')) return computers(g, w, h, spread(T, at('começa'), at('computadores') + .4));
      block(g, -w / 2, -h, w, h, 0, '#22304f'); if (T > at('resgate')) word(g, T - at('resgate'), 'Resgate', { x: 0, y: -h / 2 - 60, size: 130, color: '#ffffff' }); word(g, T - at('bitcoin'), 'Bitcoin', { x: 0, y: -h / 2 + 80, size: 100, color: '#ffb02e' });
    }, [[0, { mood: 'angry', look: 'viewer' }], [at('WannaCry'), { mood: 'worried', pose: 'point', look: 'right' }], [at('Ele'), { mood: 'worried', pose: 'show', look: 'viewer' }], [at('resgate'), { mood: 'skeptical', pose: 'hips' }]],
      [[0, { mood: 'curious', look: 'left' }], [at('começa'), { mood: 'worried', look: 'left' }], [at('resgate'), { mood: 'shocked', pose: 'scared', look: 'viewer' }]])],
  ],
}).catch(error => {
  const notice = document.createElement('output');
  notice.id = 'error';
  notice.textContent = error.message;
  document.body.append(notice);
});
