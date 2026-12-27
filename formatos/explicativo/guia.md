# Explicativo 16:9

Leia `motor/motor.js`, `motor/blocos.js` e `exemplos/sem-gravar-nada-16x9/`. O exemplo preserva “Sem gravar nada”, com narração pronta e demonstração da edição.

Crie uma pasta de produção na raiz. No HTML, carregue `../formatos/explicativo/motor/palco.css`, `palavras.js`, `motor.js`, `blocos.js`, o sincronizador opcional e `cenas.js`, nessa ordem. Copie o filtro SVG `#onda` do exemplo se quiser água.

```js
const { filme, rotulo, carimbo } = Edicao;
filme({
  audio: 'voiceover.mp3',
  cenas: [
    [0, (g, t) => rotulo(g, 'A PISTA', 960, 540, 116)],
    [em('documento'), (g, t) => carimbo(g, t, { texto: 'DOCUMENTO' })],
  ],
}).catch(erro => {
  const aviso = document.createElement('output');
  aviso.id = 'erro';
  aviso.textContent = erro.message;
  document.body.append(aviso);
});
```

`em` retorna segundos. A primeira cena começa em zero e as demais precisam de tempos estritamente crescentes. O desenho recebe `(g, t, midia, T)`: contexto, tempo local, recursos e tempo absoluto. Declare imagens e vídeos em `filme`, não carregue recursos durante o desenho. `semi` destaca mídia, `board` compara referências, `numero` mostra medidas e `linhaDoTempo` organiza marcos.

Palco 1920 × 1080, fundo `#06070a`, grade, grão e vinheta. Título em Instrument Serif itálica, creme `#f0ece8`, entrando letra a letra; rótulos em DM Mono. Fontes locais sob OFL. Texto grande e horizontal, sem emoji, inclinação gratuita ou caixas repetindo a narração. A entrada termina em repouso. Água e todos os outros efeitos são calculados pelo tempo, inclusive ao buscar para trás.

Capture com `node stills.mjs projeto/index.html`, abra a folha e os PNGs, depois navegue na prévia. MP4 apenas quando pedido.
