window.markScenes = (anchor = window.at) => {
  const at = (word, n) => Math.round(anchor(word, n) * 1000);
  return {
    date: at('Dezembro'), record: at('youtuber'), stamp: at('supostamente'),
    title: at('técnica'), video: at('vídeo'),
    nothing: at('nada.'), question: at('Nada?', 2), voice: at('voz.'), editing: at('edição.'),
    text: at('texto,'), flow: at('outro'), narrated: at('narrado,'), cut: at('cortado,'),
    each: at('cada'), scene: at('cena'), entering: at('entrando'), na: at('na'), word: at('palavra'),
    right: at('certa.'), pullback: at('mostrou'), dir: at('Ainda'), proof: at('prova'),
    clean: at('Qual?'), reveal: at('assistindo'), now: at('agora.')
  };
};
