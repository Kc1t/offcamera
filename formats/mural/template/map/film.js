const LENGTH = 8;
window.FILM = {
  format: '9:16', duration: LENGTH, fps: 30, tiles: false, captions: [],
  camera: [
    { t: 0, lon: -45, lat: -10, span: 100 },
    { t: at('everything'), lon: -47.88, lat: -15.79, span: 55 },
  ],
  layers: [
    { type: 'label', text: 'BRAZIL', lon: -47.88, lat: -15.79, size: 80, in: at('clue') },
    { type: 'source', text: 'Map: NASA Blue Marble', in: 0 },
  ],
};
