window.marcarCenas = (ancora = window.em) => {
  const em = (palavra, n) => Math.round(ancora(palavra, n) * 1000);
  return {
    data: em('Dezembro'), ficha: em('youtuber'), carimbo: em('supostamente'),
    titulo: em('técnica'), video: em('vídeo'),
    nada: em('nada.'), pergunta: em('Nada?', 2), voz: em('voz.'), edicao: em('edição.'),
    texto: em('texto,'), fluxo: em('outro'), narrado: em('narrado,'), corte: em('cortado,'),
    cada: em('cada'), cena: em('cena'), entrando: em('entrando'), na: em('na'), palavra: em('palavra'),
    certa: em('certa.'), recuo: em('mostrou'), pasta: em('Ainda'), prova: em('prova'),
    limpa: em('Qual?'), revela: em('assistindo'), agora: em('agora.')
  };
};
