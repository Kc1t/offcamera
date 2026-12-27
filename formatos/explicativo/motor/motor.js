(() => {
  const W = 1920, H = 1080, MS = 1000;
  const limite = x => Math.min(1, Math.max(0, x));
  const normal = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
  function em(palavra, n = 1, ajuste = 0) {
    if (!Number.isInteger(n) || n < 1) throw new RangeError('Número de ocorrência inválido');
    const alvo = normal(palavra);
    const item = window.PALAVRAS.filter(x => normal(x.w ?? x.p) === alvo)[n - 1];
    if (!alvo || !item) throw new Error('Palavra ausente: ' + palavra + ' (' + n + ')');
    if (!Number.isFinite(item.i) || !Number.isFinite(item.f) || item.i < 0 || item.f < item.i || !Number.isFinite(ajuste))
      throw new Error('Tempo inválido em ' + palavra);
    return item.i + ajuste;
  }

  function plano(cenas) {
    if (cenas[0]?.[0] !== 0) throw new Error('A primeira cena começa em zero');
    const lista = cenas.map(([inicio, desenhar], k) => {
      if (!Number.isFinite(inicio) || (k && inicio <= cenas[k - 1][0]))
        throw new Error('Cenas fora de ordem em ' + inicio);
      if (typeof desenhar !== 'function') throw new TypeError('Cena sem desenho em ' + inicio);
      return { inicio, desenhar };
    });
    return t => lista.findLast(c => c.inicio <= t);
  }

  const ruido = i => {
    const valor = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return valor - Math.floor(valor);
  };

  function fundo(g, t) {
    g.fillStyle = '#06070a';
    g.fillRect(0, 0, W, H);
    g.save();
    g.translate(W / 2, H / 2);
    for (const [passo, alfa] of [[200, .022], [100, .04]]) {
      g.strokeStyle = 'rgba(255,255,255,' + alfa + ')';
      g.beginPath();
      for (let x = -1000; x <= 1000; x += passo) {
        g.moveTo(x, -560); g.lineTo(x, 560);
      }
      for (let y = -600; y <= 600; y += passo) {
        g.moveTo(-1000, y); g.lineTo(1000, y);
      }
      g.stroke();
    }
    g.strokeStyle = 'rgba(255,255,255,.17)';
    g.lineWidth = 1.5;
    g.beginPath();
    for (let i = -9; i <= 9; i++) {
      const x = y => i * 120 + 8 * Math.sin(y / 90 + t / .5 + i);
      g.moveTo(x(-600), -600);
      for (let y = -560; y <= 600; y += 40) g.lineTo(x(y), y);
    }
    for (let j = -5; j <= 5; j++) {
      const y = x => j * 120 + 8 * Math.sin(x / 110 + t / .56 + j);
      g.moveTo(-1080, y(-1080));
      for (let x = -1040; x <= 1080; x += 40) g.lineTo(x, y(x));
    }
    g.stroke();
    g.fillStyle = '#ffffff29';
    for (let i = 0; i < 150; i++) {
      g.beginPath();
      g.arc(2000 * ruido(i * 3 + 1) - 1000, 1120 * ruido(i * 3 + 2) - 560,
        1.2 + 1.4 * ruido(i * 3 + 3), 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }

  function acabamento(g) {
    const lado = 160;
    const tela = document.createElement('canvas');
    tela.width = tela.height = lado;
    const c = tela.getContext('2d'), pixels = c.createImageData(lado, lado);
    for (let i = 0; i < pixels.data.length; i += 4) {
      pixels.data.fill(ruido(i) * 255, i, i + 3);
      pixels.data[i + 3] = 255;
    }
    c.putImageData(pixels, 0, 0);
    const grao = g.createPattern(tela, 'repeat');
    const vinheta = g.createRadialGradient(960, 500, 440, 960, 500, 1160);
    vinheta.addColorStop(0, 'transparent');
    vinheta.addColorStop(1, '#0009');
    return t => {
      g.save();
      g.fillStyle = vinheta;
      g.fillRect(0, 0, W, H);
      g.translate(Math.floor(t * 130) % lado, Math.floor(t * 90) % lado);
      g.globalAlpha = .055;
      g.globalCompositeOperation = 'overlay';
      g.fillStyle = grao;
      g.fillRect(-lado, -lado, W + lado, H + lado);
      g.restore();
    };
  }

  function evento(el, tipo) {
    return new Promise((resolve, reject) => {
      const controle = new AbortController();
      const fim = fn => () => { controle.abort(); fn(); };
      el.addEventListener(tipo, fim(resolve), {signal: controle.signal});
      el.addEventListener('error', fim(() => reject(new Error('Falha na mídia ' + el.src))), {signal: controle.signal});
    });
  }

  async function filme({audio, cenas, imagens = {}, videos = {}, efeitos = []}) {
    const cena = plano(cenas);
    const palco = document.createElement('canvas');
    palco.width = W; palco.height = H; palco.id = 'stage';
    palco.setAttribute('aria-label', document.title);
    const som = new Audio();
    som.controls = true;
    som.hidden = true;
    som.preload = 'auto';
    som.setAttribute('aria-label', 'Narração e posição do filme');
    document.body.append(palco, som);
    const g = palco.getContext('2d', {alpha:false}), finalizar = acabamento(g);
    const carregar = async ([id, src]) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      return [id, img];
    };
    const clipes = Object.entries(videos).map(([id, {src, inicio, fim, trecho = 0}]) => {
      if (!(fim > inicio && inicio >= 0 && trecho >= 0)) throw new Error('Intervalo inválido em ' + id);
      const video = document.createElement('video');
      video.muted = true; video.preload = 'auto';
      const pronto = evento(video, 'loadeddata');
      video.src = src;
      return {id, video, pronto, inicio, fim, trecho};
    });
    const pronto = evento(som, 'loadedmetadata');
    som.src = audio;
    const [pares] = await Promise.all([
      Promise.all(Object.entries(imagens).map(carregar)), pronto,
      ...clipes.map(c => c.pronto),
      document.fonts.load('40px "DM Mono"'), document.fonts.load('italic 180px "Instrument Serif"'),
      document.fonts.load('180px "Instrument Serif"')
    ]);
    const midia = Object.fromEntries([...pares, ...clipes.map(c => [c.id, c.video])]);
    const total = som.duration;
    if (!Number.isFinite(total) || cenas.at(-1)[0] >= total) throw new Error('Duração incompatível com o plano');
    for (const c of clipes) {
      if (c.fim - c.inicio + c.trecho > c.video.duration) throw new Error('Clipe curto: ' + c.id);
    }
    let exportando = false;
    function render(t) {
      const { inicio, desenhar } = cena(t);
      fundo(g, t);
      g.save();
      desenhar(g, t - inicio, midia, t);
      g.restore();
      finalizar(t);
      for (const efeito of efeitos) efeito(g, t);
    }
    async function quadro(t) {
      await Promise.all(clipes.map(async ({video, inicio, fim, trecho}) => {
        if (t < inicio || t >= fim) return;
        const alvo = t - inicio + trecho;
        if (!video.seeking && video.currentTime === alvo) return;
        const pronto = evento(video, 'seeked');
        video.currentTime = alvo;
        await pronto;
      }));
      render(t);
    }
    const ms = Number(new URLSearchParams(location.search).get('t'));
    if (!Number.isFinite(ms)) throw new Error('Instante inválido');
    som.currentTime = Math.min(total, Math.max(0, ms / MS));
    await quadro(som.currentTime);
    som.hidden = false;
    const erro = e => {
      som.pause();
      const aviso = document.createElement('output');
      aviso.id = 'erro-preview';
      aviso.setAttribute('role','alert');
      aviso.textContent = String(e);
      document.body.append(aviso);
    };
    let ocupado = false;
    async function atualizar() {
      if (exportando || ocupado) return;
      ocupado = true;
      try {
        do {
          const t = som.currentTime;
          await quadro(t);
          if (t === som.currentTime || !som.paused) break;
        } while (!exportando);
      } finally { ocupado = false; }
    }
    const atualizarPreview = () => atualizar().catch(erro);
    function loop() {
      if (exportando) return;
      if (!som.paused) atualizarPreview();
      requestAnimationFrame(loop);
    }
    som.onseeked = som.onpause = atualizarPreview;
    addEventListener('keydown', e => {
      if (exportando || e.target === som || e.code !== 'Space') return;
      e.preventDefault();
      if (som.paused) som.play().catch(erro);
      else som.pause();
    });
    requestAnimationFrame(loop);
    window.__filmTotal = () => Math.round(total * MS);
    window.__filmExportMode = () => {
      exportando = true;
      som.pause();
      document.body.classList.add('exportando');
    };
    const pintura = () => new Promise(resolve => requestAnimationFrame(resolve));
    window.__filmSeek = async instante => {
      if (!Number.isFinite(instante)) throw new TypeError('Instante inválido');
      while (ocupado) await pintura();
      await quadro(Math.min(total, Math.max(0, instante / MS)));
      await pintura(); await pintura();
    };
  }
  window.em = em;
  window.Edicao = { filme, plano, limite, ruido, W, H };
})();