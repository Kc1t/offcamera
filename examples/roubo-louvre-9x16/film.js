const PHOTO = [900, 1040];
const GAP = [1250, 1500];
const place = (column, row) => [700 + column * GAP[0], 700 + row * GAP[1]];

const Q = BOARD.build({
  screen: [1080, 1920], focusY: 760, zoomBase: 1.12,
  start: 'vitrine', popIn: true, fullScreen: true, wall: true, pace: .6,
  cards: [
    { id: 'vitrine', pos: place(0, 0), type: 'photo', size: PHOTO, src: 'assets/vitrine.jpg', caption: 'Joias da Coroa', enter: 0, photoFocus: .55,
      tags: [{ text: '8 joias', at: 0, x: 220, y: -400, size: 84 }, { text: '< 8 min', at: at('minutos'), x: -220, y: 220, size: 84 },
        { text: 'Sumidas', at: at('nenhuma'), x: 0, y: -60, size: 110 }] },
    { id: 'sena', pos: place(1, 0), type: 'photo', size: PHOTO, src: 'assets/sena.jpg', caption: 'Louvre, Paris', photoFocus: .5,
      date: { text: '19/10/2025', at: at('2025'), side: 'right' }, tags: [{ text: '9h30', at: at('meia'), x: 220, y: 280, size: 90 }] },
    { id: 'elevador', pos: place(2, 0), type: 'photo', size: PHOTO, src: 'assets/elevador.jpg', caption: 'Imagem ilustrativa', captionSize: 52, photoFocus: .5,
      tags: [{ text: 'Margem do Sena', at: at('sena'), x: 0, y: 300, size: 70 }] },
    { id: 'dupla', pos: place(2, 1), type: 'photo', size: PHOTO, mystery: true, caption: 'Vestidos de operários', captionSize: 56,
      tags: [{ text: '1º andar', at: at('sacada'), x: 220, y: -400, size: 80 }, { text: 'Serra de disco', at: at('disco'), x: 0, y: 260, size: 74 }] },
    { id: 'galeria', pos: place(1, 1), type: 'photo', size: PHOTO, src: 'assets/galeria.jpg', caption: 'Galeria de Apolo', photoFocus: .5,
      tags: [{ text: '2 vitrines', at: at('vitrines'), x: 200, y: 280, size: 84 }] },
    { id: 'tempo', pos: place(0, 1), type: 'note', size: [960, 760], title: '4 min', titleSize: 300, sub: 'Dentro do museu' },
    { id: 'coroa', pos: place(0, 2), type: 'photo', size: PHOTO, src: 'assets/coroa.jpg', caption: 'Coroa de Eugênia', photoFocus: .5,
      tags: [{ text: '1.354 diamantes', at: at('imperatriz'), x: 0, y: -400, size: 70 }, { text: 'Amassada', at: at('amassada'), x: 150, y: 260, size: 96 }] },
    { id: 'valor', pos: place(1, 2), type: 'note', size: [960, 760], title: '€88 mi', titleSize: 250, sub: 'Estimativa da procuradoria' },
    { id: 'camera', pos: place(2, 2), type: 'photo', size: PHOTO, src: 'assets/camera.jpg', caption: 'Imagem ilustrativa', captionSize: 52, photoFocus: .4,
      tags: [{ text: 'Lado errado', at: at('errado'), x: -120, y: 280, size: 90 }] },
    { id: 'suspeitos', pos: place(2, 3), type: 'document', size: [960, 1000], title: 'Investigação', titleSize: 90, lineSize: 68, step: 130,
      lines: ['4 suspeitos presos', '0 condenados', 'Julgamento sem data'], marks: [{ line: 0, at: at('presos') }],
      tags: [{ text: 'Out. a nov. 2025', at: at('presos'), x: 0, y: 380, size: 66 }] },
  ],
  steps: [
    { t: at('louvre', 1, .2), focus: 'vitrine', zoom: 1.12, dy: 40, dur: .8 },
    { t: at('domingo'), focus: 'sena', thread: true },
    { t: at('caminhao'), focus: 'elevador', thread: true },
    { t: at('dois'), focus: 'dupla', thread: true },
    { t: at('galeria'), focus: 'galeria', thread: true },
    { t: at('dentro'), focus: 'tempo', thread: true, punch: true },
    { t: at('fuga'), focus: 'coroa', thread: true },
    { t: at('achada'), focus: 'coroa', zoom: 1.3, dy: 40, dur: .6 },
    { t: at('prejuizo'), focus: 'valor', thread: true, punch: true },
    { t: at('camera'), focus: 'camera', thread: true },
    { t: at('pouco'), focus: 'suspeitos', thread: true },
  ],
  finale: { target: 'vitrine', t: at('mas'), dur: 1.4, closeUp: { t: at('nenhuma'), dur: .5, zoom: 1.1 } },
});

const credit = (text, from, to) => ({ type: 'source', text, in: from, out: to });

window.FILM = {
  format: '9:16', fps: 30, locale: 'pt-BR',
  audio: 'voiceover.mp3', scene: Q.scene, preload: Q.preload, vignette: false,
  caption: { numbers: true }, captionY: .8, captionBand: true, creditTop: true,
  layers: [
    credit('Foto: Orgio89 / CC0', 0, at('domingo') - .3),
    credit('Foto: Jebulon / CC0', at('domingo'), at('caminhao') - .3),
    credit('Foto: Johann H. Addicks / CC BY-SA 3.0', at('caminhao'), at('dois') - .3),
    credit('Foto: Wilfredor / CC0', at('galeria'), at('dentro') - .3),
    credit('Foto: Wouter Engler / CC BY-SA 4.0', at('fuga'), at('prejuizo') - .3),
    credit('Foto: MichalPL / CC BY-SA 4.0', at('camera'), at('pouco') - .3),
    credit('Foto: Orgio89 / CC0', at('mas'), 60),
  ],
};
