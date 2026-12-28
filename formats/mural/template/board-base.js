// Board template. Swap cards, words and photos for the ones in your case.
const VERTICAL = false;
const PHOTO = VERTICAL ? [900, 1040] : [1140, 860];
const GAP = VERTICAL ? [1250, 1500] : [1500, 1180];
// place(column, row): close neighbours keep the camera moves short.
const place = (column, row) => [700 + column * GAP[0], 700 + row * GAP[1]];

const Q = BOARD.build({
  screen: VERTICAL ? [1080, 1920] : [1920, 1080], focusY: VERTICAL ? 780 : 455,
  start: 'scene', popIn: true, fullScreen: true, wall: true, pace: .6,
  cards: [
    // photo: size changes the ratio, photoFocus (0 to 1) picks the crop height.
    { id: 'scene', pos: place(0, 0), type: 'photo', size: PHOTO, src: 'assets/scene.jpg', caption: 'The scene', date: { text: '1990', at: at('1990') } },
    { id: 'clue', pos: place(1, 0), type: 'photo', size: PHOTO, src: 'assets/clue.jpg', caption: 'The clue', tags: [{ text: 'Original', at: at('original') }] },
    // document: short lines from the real paper; a mark lights up the quoted line.
    { id: 'paper', pos: place(1, 1), type: 'document', size: [1000, 800], title: 'Report', lineSize: 62, lines: ['In: 1:24 am', 'Out: 2:45 am'], marks: [{ line: 1, at: at('left') }] },
    // a photo without src becomes a silhouette; mystery adds the question mark.
    { id: 'suspect', pos: place(0, 1), type: 'photo', size: PHOTO, mystery: true, caption: 'Suspect' },
  ],
  steps: [
    { t: at('clue'), focus: 'clue', thread: true },
    { t: at('report'), focus: 'paper', thread: true },
  ],
  finale: { target: 'suspect', t: at('every'), dur: 1.4, closeUp: { t: at('nobody'), dur: .5, zoom: 1.1 } },
});

window.FILM = {
  format: VERTICAL ? '9:16' : '16:9', fps: 30, locale: 'en-US',
  audio: 'voiceover.mp3', scene: Q.scene, preload: Q.preload, vignette: false,
  caption: { numbers: true }, captionY: VERTICAL ? .8 : .88, captionBand: true, creditTop: true,
  // One credit per photo, while it is on screen.
  layers: [
    { type: 'source', text: 'Photo: author / license', in: 0, out: at('clue') },
    { type: 'source', text: 'Photo: another author / CC0', in: at('clue'), out: at('report') },
  ],
};
