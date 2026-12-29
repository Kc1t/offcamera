const { film } = Explainer;
const { person, pet, place, prop, camera, word, count } = Cartoon;

// Cast: each look is described once and reused in every scene.
const LEO = { hair: 'short', hairColor: '#3f2a25', skin: 'tan', top: '#2f8fe0', seed: 1 };
const ANA = { hair: 'long', hairColor: '#7a3b2e', skin: 'light', top: '#ff8a5c', sleeves: 'short', seed: 2 };
const KID = { hair: 'spiky', hairColor: '#c65a2e', skin: 'light', top: '#e4504a', stripes: '#ffffff', leg: 86, torso: 150, width: 138, headW: 160, headH: 182, seed: 3 };
const DRA = { hair: 'bun', hairColor: '#cfd4da', skin: 'brown', top: '#6cc5a1', coat: '#f6f8fb', glasses: '#33363d', seed: 4 };
const RUI = { hair: 'curly', hairColor: '#2b2224', skin: 'dark', top: '#ffc93c', seed: 5 };
const BIA = { hair: 'bob', hairColor: '#2c2a3a', skin: 'light', top: '#3fb6a8', blush: '#ffb8a8', seed: 6 };
const BETO = { hair: 'bald', hairColor: '#8d8f98', skin: 'light', top: '#a77be0', seed: 7 };
const TOM = { hair: 'short', hairColor: '#3a2620', beard: '#3a2620', skin: 'brown', top: '#5a6acf', seed: 8 };
const GROUP = [ANA, RUI, BETO, BIA, TOM];
const CROWD = [ANA, RUI, BETO, BIA, TOM, LEO, { ...ANA, hair: 'bun', top: '#e4504a', seed: 9 }, { ...BETO, hair: 'tuft', top: '#ffc93c', seed: 10 }, { ...BIA, hairColor: '#b5562f', top: '#5a6acf', seed: 11 }, { ...RUI, top: '#ff8a5c', seed: 12 }];
const CATCHES = [1, 3, 4, 6, 9];
const DOGS = Array.from({ length: 29 }, (_, i) => ({ seed: i + 1, ...[{}, { fur: '#8a5a3c', ear: '#5f3b27', collar: '#3d8bff' }, { fur: '#d9dde4', ear: '#8f97a6', light: '#ffffff', collar: '#ffb02e' }, { fur: '#4a4750', ear: '#33313a', light: '#e9d9c4', collar: '#3fb6a8' }][(i * 5 + (i >> 2)) % 4] }));
const STILL = new Set([2, 7, 11, 16, 18, 22, 25, 27]);

film({
  audio: 'voiceover.mp3',
  caption: true,
  flat: true,
  scenes: [
    // The yawn is already open on the first frame.
    [0, (g, t, m, T) => camera(g, T, [[0, 960, 560, 1.45], [at('você'), 960, 600, 1.12]], () => {
      place(g, { wall: '#cfe6ea', y: 830 });
      prop(g, 'window', { x: 480, y: 560 }); prop(g, 'shelf', { x: 1450, y: 420 }); prop(g, 'lamp', { x: 1500, y: 880 });
      prop(g, 'sofa', { x: 960, y: 930, scale: 1.35 });
      person(g, T, LEO, { x: 960, y: 985, scale: 1.15, beats: [[-.55, { mood: 'yawn', pose: 'mouth', yawn: 1.6 }], [at('você'), { mood: 'curious', pose: 'rest', look: 'viewer' }], [at('vontade'), { mood: 'proud', pose: 'hips' }]] });
    })],
    // It travels from one person to the next.
    [at('Bocejo'), (g, t, m, T) => {
      place(g, { wall: '#ffe0bd', floor: '#d9b98f', y: 850 });
      prop(g, 'clock', { x: 960, y: 170 }); prop(g, 'plant', { x: 110, y: 930 }); prop(g, 'plant', { x: 1810, y: 930, leaf: '#8cc78f' });
      GROUP.forEach((who, i) => person(g, T, who, { x: 340 + i * 310, y: 940, scale: 1.02, look: i ? 'left' : 'viewer', beats: [[0, {}], [at('pega') - .3 + i * .24, { mood: 'yawn', pose: i % 2 ? 'mouth' : 'rest', yawn: 1.6, look: 'viewer' }]] }));
    }],
    // Five in ten yawn while the number stays on screen.
    [at('laboratório'), (g, t, m, T) => {
      place(g, { wall: '#d9e4f5', floor: '#bccbe3', y: 800 });
      prop(g, 'screen', { x: 420, y: 395, w: 520, h: 350, stand: 0, paint: (g, w, h) => { place(g, { wall: '#cfe6ea', floor: '#cfe6ea', base: null }); Cartoon.block(g, -w / 2, -h, w, h, 0, '#cfe6ea'); person(g, T, LEO, { x: 0, y: 190, scale: .86, beats: [[at('laboratório') - .3, { mood: 'yawn', pose: 'mouth', yawn: 5 }]] }); } });
      word(g, T - at('40'), '40 a 60%', { x: 1270, y: 225, size: 230, color: '#3d5fc4' });
      CROWD.forEach((who, i) => person(g, T, who, { x: 150 + i * 180, y: 925, scale: .74, look: i < 3 ? 'up' : 'up-left', beats: [[0, {}], [at('bocejam') + (CATCHES.includes(i) ? CATCHES.indexOf(i) * .13 : 9), { mood: 'yawn', look: 'viewer', yawn: 1.7, pose: i % 4 === 1 ? 'mouth' : 'rest' }]] }));
    }],
    // The kid does not catch it, until the birthday.
    [at('Criança'), (g, t, m, T) => camera(g, T, [[0, 960, 540, 1], [at('aparece'), 1190, 640, 1.35]], () => {
      place(g, { wall: '#d3ecd2', floor: '#e8cfa6', y: 850 });
      prop(g, 'window', { x: 380, y: 520 }); prop(g, 'rug', { x: 960, y: 985, w: 1100, color: '#d9b98a' }); prop(g, 'plant', { x: 1700, y: 940 });
      person(g, T, ANA, { x: 760, y: 942, scale: 1.14, beats: [[0, { look: 'right' }], [at('pequena'), { mood: 'yawn', pose: 'stretch', yawn: 1.1 }], [at('Isso'), { mood: 'curious', pose: 'rest', look: 'down-right' }], [at('anos'), { mood: 'laugh', pose: 'rest' }]] });
      person(g, T, KID, { x: 1190, y: 942, scale: 1.14, flip: true, beats: [[0, { look: 'up-left', mood: 'curious' }], [at('não'), { mood: 'happy', pose: 'hips', look: 'viewer' }], [at('4', 1) + .12, { mood: 'yawn', pose: 'stretch', yawn: 1.4 }]] });
      word(g, T - at('4', 1), '4 anos', { x: 1560, y: 330, size: 130, color: '#2f7d52' });
    })],
    // Person first, dog right after.
    [at('E', 1), (g, t, m, T) => camera(g, T, [[0, 960, 540, 1], [at('cachorro') - .1, 1250, 700, 1.6]], () => {
      place(g, { wall: '#ffd9d0', floor: '#e2b79d', y: 850 });
      prop(g, 'window', { x: 1330, y: 500, night: true }); prop(g, 'lamp', { x: 330, y: 940 });
      person(g, T, TOM, { x: 760, y: 942, scale: 1.12, beats: [[0, { look: 'down-right' }], [at('estranho') - .1, { mood: 'yawn', pose: 'mouth', yawn: 1 }], [at('pega', 3), { mood: 'shocked', pose: 'rest', look: 'down-right' }]] });
      pet(g, T, {}, { x: 1230, y: 942, scale: 1.2, beats: [[0, { mood: 'curious', look: 'up-left' }], [at('pega', 3) - .15, { mood: 'yawn', look: 'viewer', yawn: 1.3 }]] });
    })],
    // 29 dogs, 21 yawns.
    [at('Num'), (g, t, m, T) => {
      place(g, { wall: '#bfe3c0', floor: '#a9d6ab', base: null, y: 0 });
      let n = 0;
      DOGS.forEach((who, i) => {
        const row = i < 14 ? Math.floor(i / 7) : 2 + Math.floor((i - 14) / 8), first = [0, 7, 14, 22][row], total = [7, 7, 8, 7][row], late = STILL.has(i) ? 99 : n++ * .035;
        pet(g, T, who, { x: 1240 + ((i - first) - (total - 1) / 2) * 158, y: 262 + row * 212, scale: .42, wag: false, beats: [[0, { look: 'left' }], [at('21') + .1 + late, { mood: 'yawn', look: 'viewer', yawn: 2.1 }]] });
      });
      if (T < at('21')) { count(g, T - at('29'), { to: 29, x: 330, y: 400, size: 330, color: '#2f7d52' }); word(g, T - at('cachorros'), 'Cachorros', { x: 330, y: 620, size: 84, color: '#2f7d52' }); }
      else { count(g, T - at('21') + .001, { to: 21, x: 330, y: 400, size: 330, color: '#d1493f' }); word(g, T - at('bocejaram'), 'Bocejaram', { x: 330, y: 620, size: 84, color: '#d1493f' }); }
    }],
    // Nobody knows why.
    [at('O', 2), (g, t, m, T) => {
      place(g, { wall: '#d9e4f5', floor: '#bccbe3', y: 850 });
      prop(g, 'screen', { x: 1240, y: 860, w: 760, h: 500, stand: 120, paint: (g, w, h) => { Cartoon.block(g, -w / 2, -h, w, h, 0, '#3d5fc4'); word(g, T - at('motivo'), '?', { x: 0, y: -h / 2, size: 400, color: '#ffffff' }); } });
      prop(g, 'shelf', { x: 330, y: 360 });
      person(g, T, DRA, { x: 640, y: 942, scale: 1.2, beats: [[0, { look: 'up-right', mood: 'skeptical', pose: 'think' }], [at('Ninguém'), { pose: 'shrug', mood: 'worried', look: 'viewer' }]] });
    }],
    // The narrator shows up and falls for it too.
    [at('ainda') + .75, (g, t, m, T) => camera(g, T, [[0, 960, 560, 1.18], [at('Agora'), 960, 610, 1.5]], () => {
      place(g, { wall: '#4d5a8c', floor: '#3b4570', base: '#6672a3', y: 850 });
      prop(g, 'window', { x: 420, y: 560, night: true }); prop(g, 'shelf', { x: 1480, y: 400 });
      person(g, T, { ...BETO, hair: 'tuft', hairColor: '#4a2f27', glasses: '#26282e' }, { x: 960, y: 985, scale: 1.2, talk: true, beats: [[0, { mood: 'curious' }], [at('E', 2) + .1, { mood: 'yawn', pose: 'stretch', yawn: .95 }], [at('pronto'), { mood: 'sleepy', pose: 'rest', look: 'viewer' }], [at('sono') + .3, { mood: 'yawn', pose: 'rest', yawn: 3 }]] });
      prop(g, 'table', { x: 960, y: 1080, w: 900, h: 150, color: '#8d6548' }); prop(g, 'mic', { x: 1130, y: 902, scale: .9 }); prop(g, 'mug', { x: 700, y: 902 });
    })],
  ],
}).catch(error => {
  const notice = document.createElement('output');
  notice.id = 'error';
  notice.textContent = error.message;
  document.body.append(notice);
});
