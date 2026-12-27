const DURACAO = 8;
window.FILM = {
  formato: '9:16', duration: DURACAO, fps: 30, tiles: false, captions: [],
  camera: [
    { t: 0, lon: -45, lat: -10, span: 100 },
    { t: em('tudo'), lon: -47.88, lat: -15.79, span: 55 },
  ],
  layers: [
    { type: 'label', text: 'BRASIL', lon: -47.88, lat: -15.79, size: 80, in: em('pista') },
    { type: 'source', text: 'Mapa: NASA Blue Marble', in: 0 },
  ],
};
