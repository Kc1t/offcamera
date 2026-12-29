// Template: describe each character once, then direct them with beats tied to words. One idea per scene.
const { film } = Explainer;
const { person, pet, place, prop, camera, word } = Cartoon;

const ANA = { hair: 'long', hairColor: '#7a3b2e', skin: 'light', top: '#ff8a5c', sleeves: 'short', seed: 1 };
const RUI = { hair: 'curly', hairColor: '#2b2224', skin: 'dark', top: '#ffc93c', glasses: '#26282e', seed: 2 };

film({
  audio: 'voiceover.mp3',
  caption: true,
  flat: true,
  scenes: [
    // The strongest action is already happening on the first frame.
    [0, (g, t, m, T) => camera(g, T, [[0, 960, 560, 1.3], [at('second word'), 960, 560, 1]], () => {
      place(g, { wall: '#cfe6ea', y: 850 });
      prop(g, 'window', { x: 420, y: 540 }); prop(g, 'plant', { x: 1640, y: 940 });
      person(g, T, ANA, { x: 760, y: 942, scale: 1.15, beats: [[0, { mood: 'shocked', pose: 'scared' }], [at('second word'), { mood: 'curious', pose: 'point', look: 'right' }]] });
      pet(g, T, {}, { x: 1230, y: 942, scale: 1.1, beats: [[0, { look: 'up-left' }], [at('second word') + .2, { mood: 'happy' }]] });
    })],
    // `talk: true` moves the mouth with the narration. In a dialogue, use the speaker number: `talk: 0`, `talk: 1`.
    [at('third word'), (g, t, m, T) => {
      place(g, { wall: '#ffe0bd', y: 850 });
      person(g, T, RUI, { x: 640, y: 942, scale: 1.2, talk: true, beats: [[0, { mood: 'happy', pose: 'show', look: 'viewer' }]] });
      word(g, T - at('number'), '40%', { x: 1330, y: 470, size: 300, color: '#d1493f' });
    }],
  ],
}).catch(error => {
  const notice = document.createElement('output');
  notice.id = 'error';
  notice.textContent = error.message;
  document.body.append(notice);
});
