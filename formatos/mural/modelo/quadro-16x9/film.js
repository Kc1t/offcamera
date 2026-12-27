const TELA = [1920, 1080];
const DURACAO = 8;
const Q = QUADRO.montar({
  tela: TELA, focoY: 432, inicio: 'pista', parede: true, telaCheia: true,
  cartoes: [
    { id: 'pista', tipo: 'adesivo', forma: 'circulo', icone: 'search', legenda: 'A PISTA', pos: [700, 700] },
    { id: 'prova', tipo: 'documento', titulo: 'O DOCUMENTO', linhas: ['Uma data.', 'Uma ligação.'], pos: [1900, 1100] },
  ],
  passos: [{ t: em('revela'), foco: 'prova', fio: true }],
  encontro: { alvo: 'prova', t: em('tudo'), dur: 1, fecho: { t: 7.2, dur: .5, zoom: 1 } },
});
window.FILM = {
  formato: '16:9', size: TELA, duration: DURACAO, fps: 30,
  cena: Q.cena, precarregar: Q.precarregar, layers: [], captions: [],
};
