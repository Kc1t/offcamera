(() => {
  const { W, H, limite, ruido } = window.Edicao;
  const creme = '#f0ece8', sinal = '#ff674b', fundo = '#101216';
  const serif = '"Instrument Serif",Georgia,serif';
  const mono = '"DM Mono",monospace';
  const progresso = (t, inicio = 0, dur = .4) => limite((t - inicio) / dur);
  const entrada = (t, inicio, dur) => 1 - (1 - progresso(t, inicio, dur)) ** 3;
  const suave = p => p * p * (3 - 2 * p);
  function grupo(g, x, y, escala, pintar, alfa = 1) {
    if (alfa <= 0 || escala <= 0) return;
    g.save();
    g.translate(x, y);
    g.scale(escala, escala);
    g.globalAlpha *= limite(alfa);
    pintar();
    g.restore();
  }
  function caixa(g, x, y, w, h, r, cor, borda, esp = 2) {
    g.beginPath(); g.roundRect(x, y, w, h, r);
    if (cor) { g.fillStyle = cor; g.fill(); }
    if (borda) { g.strokeStyle = borda; g.lineWidth = esp; g.stroke(); }
  }
  function rotulo(g, texto, x = 960, y = 540, tam = 44, cor = creme, alinhar = 'center', fonte = mono) {
    g.save();
    g.font = tam + 'px ' + fonte;
    g.fillStyle = cor; g.textAlign = alinhar; g.textBaseline = 'middle';
    g.fillText(texto, x, y);
    g.restore();
  }
  function numero(g, t, {ate, de = 0, dur = .55, casas = 0, sufixo = '', x = 960, y = 540, tam = 310, cor = creme}) {
    const v = de + (ate - de) * entrada(t, 0, dur);
    rotulo(g, v.toFixed(casas).replace('.', ',') + sufixo, x, y, tam, cor, 'center', serif);
  }
  function imagem(g, midia, x, y, w, h, zoom = 1, raio = 24) {
    const iw = midia.videoWidth || midia.width, ih = midia.videoHeight || midia.height;
    const k = Math.max(w / iw, h / ih) * zoom;
    g.save();
    caixa(g, x, y, w, h, raio, fundo);
    g.clip();
    g.drawImage(midia, x + (w - iw * k) / 2, y + (h - ih * k) / 2, iw * k, ih * k);
    g.restore();
    caixa(g, x, y, w, h, raio, null, '#ffffff42');
  }
  function semi(g, t, {midia, nome, dur = 3, zoom = 1.07}) {
    const p = entrada(t);
    grupo(g, 960, 550 + (1 - p) * 40, .96 + .04 * p, () => {
      rotulo(g, nome, -845, -490, 36, creme, 'left');
      imagem(g, midia, -850, -455, 1700, 930, 1 + (zoom - 1) * suave(progresso(t, 0, dur)));
    }, .35 + .65 * p);
  }
  function board(g, t, {itens, passos, dur = .68}) {
    const largura = 740, altura = 480, passo = largura + 56;
    const foco = passos.reduce((x, [quando, indice]) =>
      x + (indice - x) * suave(progresso(t, quando, dur)), 0);
    const escala = 1 + .52 * suave(progresso(t, passos[0][0], dur));
    grupo(g, 960, 510, escala, () => itens.forEach(({midia, nome}, i) => {
      const x = (i - foco) * passo;
      imagem(g, midia, x - largura / 2, -altura / 2, largura, altura);
      rotulo(g, nome, x, altura / 2 + 46, 32);
    }));
  }
  function antesDepois(g, t, {antes, depois, intervalo = .28}) {
    [antes, depois].forEach((midia, i) => {
      const p = entrada(t, i * intervalo);
      grupo(g, 500 + i * 920, 560 + (1 - p) * 46, 1, () => {
        imagem(g, midia, -430, -310, 860, 620);
        rotulo(g, i ? 'DEPOIS' : 'ANTES', 0, -380, 46);
      }, p);
    });
  }
  function terminal(g, t, {comando, nome, dur = .9, x = 960, y = 540, largura = 1350}) {
    const p = progresso(t, 0, dur);
    const letras = [...comando];
    const texto = letras.slice(0, Math.floor(p * letras.length)).join('');
    const tam = Math.min(86, (largura - 150) / ((letras.length + 3) * .6));
    grupo(g, x, y, .96 + entrada(t) * .04, () => {
      const esq = -largura / 2;
      caixa(g, esq, -178, largura, 356, 28, '#101317', '#ffffff52');
      for (let i = 0; i < 3; i++) caixa(g, esq + 42 + i * 36, -139, 19, 19, 10, i ? '#696c70' : sinal);
      rotulo(g, nome, 0, -124, 38, '#c7c4bf');
      caixa(g, esq, -80, largura, 2, 0, '#34373c');
      rotulo(g, '$', esq + 66, 48, tam, '#99e1bd', 'left');
      rotulo(g, texto, esq + 66 + tam * 1.2, 48, tam, creme, 'left');
      caixa(g, esq + 66 + tam * (.6 * texto.length + 1.29), 44 - tam * .42, tam * .42, tam * .85, 1, creme);
    });
  }
  function carimbo(g, t, {texto, x = 960, y = 540, cor = sinal, tam = 68}) {
    const p = entrada(t, 0, .22);
    const w = tam * (.6 * texto.length + 1);
    grupo(g, x, y, 1.38 - .38 * p, () => {
      caixa(g, -w / 2, -tam * .8, w, tam * 1.6, 8, '#0a0b0ef5', cor, 6);
      rotulo(g, texto, 0, 3, tam, cor);
    }, p);
  }
  function linhaDoTempo(g, t, {marcos, y = 790, largura = 1240}) {
    const dx = largura / (marcos.length - 1);
    const x = i => (W - largura) / 2 + i * dx;
    caixa(g, x(0), y - 2, largura, 4, 2, '#55565a');
    marcos.forEach(([quando, nome], i) => {
      const p = entrada(t, quando, .45);
      if (i && p) caixa(g, x(i - 1), y - 3, dx * p, 6, 3, sinal);
      const r = 11 + 8 * p;
      caixa(g, x(i) - r, y - r, 2 * r, 2 * r, r, p ? sinal : fundo, creme, 3);
      if (p) rotulo(g, nome, x(i), y + 80, 52);
    });
  }
  function falha(g, t, {em, dur = .36, semente = 1}) {
    const q = progresso(t, em - dur / 2, dur);
    if (!q || q === 1) return;
    const k = Math.pow(limite(Math.min(q, 1 - q) / .44), 1.7);
    const quadro = Math.floor(q * dur * 30);
    g.save();
    for (let i = 0; i < 3; i++) {
      const n = quadro * 31 + i * 7 + semente * 7919;
      const h = Math.round(H * (.03 + ruido(n) * .13));
      const y = Math.floor(ruido(n + 1) * (H - h));
      const dx = Math.round((ruido(n + 2) - .5) * W * .18 * k);
      g.drawImage(g.canvas, 0, y, W, h, dx, y, W, h);
    }
    g.globalAlpha = limite((k - .45) * 2);
    g.fillStyle = '#040506';
    g.fillRect(0, 0, W, H);
    g.restore();
  }
  Object.assign(window.Edicao, { grupo, caixa, progresso, entrada, suave, rotulo, numero,
    semi, board, antesDepois, terminal, carimbo, linhaDoTempo, falha, creme, sinal, serif });
})();
