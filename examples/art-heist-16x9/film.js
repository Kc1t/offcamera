const place = (column, row) => [900 + column * 1500, 800 + row * 1180];
// Card width that keeps the picture's ratio, so no artwork is cropped.
const fit = (ratio, h = 900) => [Math.round((h - 240) * ratio + 80), h];

const Q = BOARD.build({
  screen: [1920, 1080], focusY: 455, start: 'courtyard', popIn: true, fullScreen: true, wall: true, pace: .6,
  cards: [
    { id: 'courtyard', pos: place(0, 0), type: 'photo', size: fit(1.775), src: 'assets/courtyard.jpg', caption: 'Gardner Museum, Boston', enter: 0,
      tags: [{ text: '13 works', at: 0, x: 280, y: -270, size: 80 }, { text: '81 minutes', at: at('81'), x: 370, y: 100, size: 80 }],
      date: { text: '1990', at: at('1990'), side: 'left' } },
    { id: 'fakes', pos: place(1, 0), type: 'photo', size: fit(1.2), mystery: true, caption: 'Two “officers”',
      tags: [{ text: 'In uniform', at: at('dressed'), x: 250, y: -250, size: 66 }] },
    { id: 'log', pos: place(2, 0), type: 'document', size: [1400, 880], title: 'March 18, 1990', titleSize: 100, lineSize: 76, step: 140,
      lines: ['1:24  Doorbell', '      Door opens', '      Guards tied up', '2:45  Gone'],
      marks: [{ line: 0, at: at('bell') }, { line: 1, at: at('opened') }, { line: 2, at: at('tied') }] },
    { id: 'concert', pos: place(2, 1), type: 'photo', ratio: .891, src: 'assets/concert.jpg', caption: 'The Concert', captionSize: 70,
      tags: [{ text: 'Vermeer', at: at('vermeer'), x: 190, y: -330, size: 70 }] },
    { id: 'couple', pos: place(1, 1), type: 'photo', ratio: .82, src: 'assets/couple.jpg', caption: 'A Lady and Gentleman', captionSize: 52,
      tags: [{ text: 'Rembrandt', at: at('rembrandts'), x: 130, y: -330, size: 66 }] },
    { id: 'storm', pos: place(0, 1), type: 'photo', ratio: .805, src: 'assets/storm.jpg', caption: 'Storm on the Sea', captionSize: 62,
      tags: [{ text: 'Cut out', at: at('cut'), x: 80, y: 40, size: 90 }] },
    { id: 'manet', pos: place(0, 2), type: 'photo', ratio: 1.283, src: 'assets/manet.jpg', caption: 'Chez Tortoni',
      tags: [{ text: 'Manet', at: at('manet'), x: -310, y: -330, size: 70 }] },
    { id: 'degas', pos: place(1, 2), type: 'photo', size: fit(.8, 1500), src: 'assets/poster.jpg', caption: '5 works by Degas' },
    { id: 'eagle', pos: place(2, 2), type: 'note', size: [1300, 760], title: 'Eagle', titleSize: 260, sub: 'From a Napoleonic flagpole' },
    { id: 'value', pos: place(3, 2), type: 'note', size: [1400, 760], title: '$500M', titleSize: 330, sub: 'Estimated value, at least' },
    { id: 'reward', pos: place(3, 1), type: 'note', size: [1400, 760], title: '$10M', titleSize: 330, sub: 'Reward from the museum' },
    { id: 'fbi', pos: place(4, 1), type: 'document', size: [1400, 880], title: 'FBI, 2013', titleSize: 120, lineSize: 80, step: 170,
      lines: ['Thieves: identified', 'Names: not released', 'Art: still missing'],
      marks: [{ line: 0, at: at('knew') }, { line: 1, at: at('names', 1, -.3) }] },
    { id: 'frames', pos: place(4, 0), type: 'photo', size: fit(1.5), src: 'assets/frames.jpg', caption: 'Inside the museum',
      tags: [{ text: 'Empty', at: at('empty'), x: -210, y: 170, size: 110 }] },
  ],
  steps: [
    { t: at('boston', 1, .2), focus: 'courtyard', zoom: 1.12, dy: 50, dur: .8 },
    { t: at('hours', 1, .3), focus: 'courtyard', dur: .8 },
    { t: at('two'), focus: 'fakes', thread: true },
    { t: at('rang', 1, .2), focus: 'log', thread: true },
    { t: at('both', 1, .2), focus: 'log', zoom: 1.12, dy: 60, dur: .7 },
    { t: at('were', 1, .1), focus: 'concert', thread: true },
    { t: at('three', 1, .4), focus: 'couple', thread: true, dur: .5 },
    { t: at('two', 2, .1), focus: 'storm', thread: true, dur: .5 },
    { t: at('from', 1, .3), focus: 'storm', zoom: 1.6, dy: -120, dur: .5 },
    { t: at('took', 1, .1), focus: 'manet', thread: true },
    { t: at('five', 1, .1), focus: 'degas', thread: true, zoom: .95, dy: -40, dur: .6 },
    { t: at('eagle', 1, .1), focus: 'eagle', thread: true, dur: .6 },
    { t: at('$500', 1, -.2), focus: 'value', thread: true, punch: true },
    { t: at('museum', 2), focus: 'reward', thread: true },
    { t: at('2013'), focus: 'fbi', thread: true },
    { t: at('but', 1, .3), focus: 'fbi', zoom: 1.12, dy: 50, dur: .8 },
    { t: at('one', 1, .2), overview: true, dur: .8 },
    { t: at('frames', 2), focus: 'frames', dur: .9 },
    { t: at('wall', 1, .4), focus: 'frames', zoom: 1.08, dy: 30, dur: .9 },
  ],
});

const credit = (text, from, to) => ({ type: 'source', text, in: from, out: to });

window.FILM = {
  format: '16:9', fps: 30, locale: 'en-US',
  audio: 'voiceover.mp3', scene: Q.scene, preload: Q.preload, vignette: false,
  caption: { numbers: true }, captionY: .9, captionSize: 68, captionBand: true, creditTop: true,
  layers: [
    credit('Photo: P. Hughes / CC BY 4.0', 0, at('two') - .4),
    credit('Vermeer, public domain', at('vermeer') - .2, at('three') - .2),
    credit('Rembrandt, public domain', at('three'), at('manet') - .2),
    credit('Manet, public domain', at('manet'), at('five') - .2),
    credit('Poster: FBI, public domain', at('five'), at('eagle') - .2),
    credit('Photo: FBI, public domain', at('frames', 2) - .4, 60),
  ],
};
