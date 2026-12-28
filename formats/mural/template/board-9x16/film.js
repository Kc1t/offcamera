const SCREEN = [1080, 1920];
const LENGTH = 8;
const Q = BOARD.build({
  screen: SCREEN, focusY: 768, start: 'clue', wall: true, fullScreen: true,
  cards: [
    { id: 'clue', type: 'sticker', shape: 'circle', icon: 'search', caption: 'THE CLUE', pos: [700, 700] },
    { id: 'proof', type: 'document', title: 'THE DOCUMENT', lines: ['One date.', 'One link.'], pos: [1900, 1100] },
  ],
  steps: [{ t: at('reveals'), focus: 'proof', thread: true }],
  finale: { target: 'proof', t: at('everything'), dur: 1, closeUp: { t: 7.2, dur: .5, zoom: 1 } },
});
window.FILM = {
  format: '9:16', size: SCREEN, duration: LENGTH, fps: 30,
  scene: Q.scene, preload: Q.preload, layers: [], captions: [],
};
