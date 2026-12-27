(function () {
  const { clamp, lerp, ease, SANS, MONO, entra, texto, largura, caixa } = window.CENAS;
  const CANETA = '"Ink Free","Segoe Print",sans-serif';
  const SERIF = 'Georgia,"Times New Roman",serif';
  const COR = {
    vermelho: '#d81e1e', fio: '#b3141c', tinta: '#1d1a16', cinza: '#5b544a', papel: '#efe7d4', branco: '#f7f5ee',
    jornal: '#e2d9c2', amarelo: '#ffd84a', marca: 'rgba(255,212,0,.6)', tela: '#101418', verde: '#7ee787', azul: '#2f81f7',
  };
  const TAM = { adesivo: [560, 620], nota: [820, 300], foto: [600, 760], documento: [760, 700], recorte: [760, 760], terminal: [860, 640], icone: [660, 720], ficha: [760, 580] };
  const rnd = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const entrada = u => u * u * u;

  function superficie(w, h = w) {
    const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h);
    return c.getContext('2d');
  }

  function gradiente(luz, cores) {
    for (const [p, cor] of cores) luz.addColorStop(p, cor);
    return luz;
  }

  function ruido(n, seed) {
    const valores = Float32Array.from({ length: n * n }, (_, i) => rnd(seed + i) - .5);
    const v = (x, y) => valores[(y % n) * n + x % n];
    return (x, y) => {
      const i = Math.floor(x), j = Math.floor(y);
      return lerp(lerp(v(i, j), v(i + 1, j), x - i), lerp(v(i, j + 1), v(i + 1, j + 1), x - i), y - j);
    };
  }

  function cortica() {
    const lado = 1024, g = superficie(lado), img = g.createImageData(lado, lado);
    const mancha = ruido(8, 321), veio = ruido(32, 763), floco = ruido(128, 903), poro = ruido(512, 3617);
    const n = 128, centros = Array.from({ length: n * n }, (_, i) => [rnd(i + .32), rnd(i + .54), rnd(i + .77) - .5]);
    function lasca(x, y) {
      const u = Math.floor(x), v = Math.floor(y);
      let d = Infinity, segunda = Infinity, tom;
      for (let j = v - 1; j <= v + 1; j++) for (let i = u - 1; i <= u + 1; i++) {
        const centro = centros[((j + n) % n) * n + (i + n) % n];
        const r = (x - i - centro[0]) ** 2 + (y - j - centro[1]) ** 2;
        if (r < d) { segunda = d; d = r; tom = centro[2]; }
        else if (r < segunda) segunda = r;
      }
      return 62 * tom - (segunda - d < .045 ? 28 : 0);
    }
    for (let y = 0, i = 0; y < lado; y++) for (let x = 0; x < lado; x++, i += 4) {
      const a = poro(x / 2, y / 2), b = floco(x / 8, y / 8), p = rnd(i + 57) - .5;
      const fibra = lasca(x / 8 + .26 * a + b * .6, y / 8 + .21 * p + b * .27);
      const v = veio(x / 32, y / 32), m = mancha(x / 128, y / 128);
      const tom = 123 + 28 * m + 25 * v + 24 * b + 42 * a + 42 * p + fibra - (b + .42 * a < -.37 ? 38 : 0);
      img.data[i] = tom; img.data[i + 1] = tom * .648 + v * 14; img.data[i + 2] = tom * .377 + m * 11; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    for (let i = 0; i < 3600; i++) {
      const x = lado * rnd(i + .1), y = lado * rnd(i + .2), r = .35 + 3.5 * rnd(i + .3) ** 4;
      g.fillStyle = i % 3 ? 'rgba(35,15,5,.48)' : 'rgba(255,217,153,.27)';
      g.beginPath(); g.ellipse(x, y, r, r * .43, rnd(i + .4) * 3, 0, 7); g.fill();
    }
    return g.canvas;
  }

  function fibras() {
    const lado = 512, g = superficie(lado), img = g.createImageData(lado, lado), polpa = ruido(64, 15);
    for (let y = 0, i = 0; y < lado; y++) for (let x = 0; x < lado; x++, i += 4) {
      const v = rnd(i + 9) - .5 + polpa(x / 8, y / 8) * .55;
      img.data[i] = v > 0 ? 255 : 79; img.data[i + 1] = v > 0 ? 255 : 51;
      img.data[i + 2] = v > 0 ? 248 : 19; img.data[i + 3] = Math.abs(v) * 40;
    }
    g.putImageData(img, 0, 0);
    g.lineWidth = .7;
    for (let i = 0; i < 3200; i++) {
      const x = rnd(i + .11) * lado, y = rnd(i + .21) * lado;
      g.strokeStyle = i % 2 ? 'rgba(105,73,37,.16)' : 'rgba(255,255,255,.44)';
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 16 * rnd(i + .31) - 8, y + 9 * rnd(i + .41) - 4); g.stroke();
    }
    return g.canvas;
  }

  let PAD;
  function padroes(g) {
    if (PAD) return;
    PAD = { cortica: g.createPattern(cortica(), 'repeat'), grao: g.createPattern(fibras(), 'repeat') };
  }

  function iconeSrc(nome, cor = COR.tinta) {
    const svg = (window.ICONES || {})[nome];
    if (!svg) { console.warn('ícone não existe', nome); return null; }
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace(/currentColor/g, cor).replace(/width="24" height="24"/, 'width="512" height="512"'));
  }

  const folhas = new WeakMap();
  const BORDA = 84;
  function fita(g, x, y, ang) {
    g.save(); g.translate(x, y); g.rotate(ang);
    const tira = new Path2D();
    for (const lado of [-1, 1]) for (let i = 0; i <= 16; i++) {
      tira.lineTo(lado * (98 + rnd(i + lado * 9) * 5), lado * (i * 3 - 24));
    }
    tira.closePath();
    g.shadowColor = '#25150788'; g.shadowBlur = 3; g.shadowOffsetY = 2;
    g.fillStyle = '#ebd8a695'; g.fill(tira); g.shadowColor = 'transparent';
    g.clip(tira); g.fillStyle = PAD.grao; g.fillRect(-105, -24, 210, 48);
    g.fillStyle = gradiente(g.createLinearGradient(-90, 20, 88, -24), [[0, '#ffe9cb28'], [.32, '#fffce394'], [.4, '#fff8d321'], [.79, '#fdf1db06'], [1, '#fff2d666']]);
    g.fillRect(-105, -24, 210, 48);
    g.fillStyle = '#fffada88'; g.fillRect(-105, -24, 210, 1.5);
    g.restore();
  }

  function folha(c, w, h, cor) {
    const g = superficie(w + BORDA * 2, h + BORDA * 2), seed = c.semente || 1;
    g.translate(BORDA, BORDA);
    const jornal = c.tipo === 'recorte', foto = c.tipo === 'foto';
    const dobra = c.dobra ? 48 : 0, ponta = foto ? 4 : 7 + rnd(seed) * 10;
    const papel = new Path2D();
    papel.moveTo(0, 0); papel.quadraticCurveTo(w * .5, 2, w, 0);
    papel.quadraticCurveTo(w - 2, h * .62, w, h - dobra);
    if (jornal) {
      for (let i = 0; i <= w; i += 2) papel.lineTo(w - i, h - 11 * rnd(seed + Math.floor(i / 24)) - 5 * rnd(i));
    } else {
      papel.lineTo(w - dobra, h);
      papel.bezierCurveTo(w * .73, h - 3, w * .23, h + ponta * .55, 0, h - ponta);
    }
    papel.quadraticCurveTo(2, h * .55, 0, 0); papel.closePath();
    g.save(); g.transform(1, 0, .015, 1 + Math.min(.055, 22 / h), 1, 1);
    g.shadowColor = '#100804cc'; g.shadowOffsetY = 6; g.shadowBlur = 24; g.shadowOffsetX = w * 2; g.translate(-w * 2, 0); g.fill(papel); g.restore();
    g.save(); g.shadowColor = '#140702dc'; g.shadowBlur = 6; g.shadowOffsetY = 4; g.shadowOffsetX = 2;
    g.fillStyle = '#a89574'; g.fill(papel); g.restore();
    g.fillStyle = cor; g.fill(papel);
    g.save(); g.clip(papel);
    g.fillStyle = PAD.grao; g.fillRect(0, 0, w, h + 8);
    g.fillStyle = gradiente(g.createLinearGradient(w * .12, 0, w * .81, h), [[0, '#fff6cc28'], [.3, '#fffdf218'], [.75, '#8f6b440c'], [1, '#62453224']]);
    g.fillRect(0, 0, w, h + 8);
    g.fillStyle = gradiente(g.createLinearGradient(0, h - ponta, 32, h - 140), [[0, '#fffde3a8'], [.16, '#fff8e34d'], [.46, '#54341320'], [1, '#56321700']]);
    g.fillRect(0, 0, w, h + 8);
    g.strokeStyle = '#fffae8b0'; g.lineWidth = 3; g.stroke(papel);
    if (dobra) {
      g.beginPath(); g.moveTo(w - dobra, h); g.lineTo(w - dobra + 2, h - dobra - 2); g.lineTo(w, h - dobra); g.closePath();
      g.shadowColor = '#4d311d88'; g.shadowBlur = 10; g.shadowOffsetX = -3;
      g.fillStyle = gradiente(g.createLinearGradient(w - dobra, h - dobra, w - dobra / 2, h - dobra / 2), [[0, '#fffcee'], [.65, '#e5dac2'], [1, '#baa88e']]); g.fill();
    }
    g.restore();
    if (c.fita) fita(g, c.fita === 'dir' ? w - 65 : 65, 19, c.fita === 'dir' ? .54 : -.54);
    return g.canvas;
  }

  function papel(g, c, cor, w = c.w, h = c.h) {
    if (!folhas.has(c)) folhas.set(c, folha(c, w, h, cor));
    g.drawImage(folhas.get(c), -w / 2 - BORDA, -h / 2 - BORDA);
  }

  function silhueta(g, cx, cy, s, cor = '#161a1d') {
    g.save(); g.translate(cx, cy); g.scale(s, s);
    const busto = new Path2D('M-235 220 Q-226 116 -166 102 L-79 64 Q-53 50 -55 14 L-69 -10 Q-81 -10 -86 -38 Q-94 -67 -82 -66 C-100 -150 -46 -179 3 -179 C66 -180 96 -133 82 -67 Q97 -69 86 -34 Q81 -12 70 -10 L55 15 Q52 50 79 64 L166 101 Q226 117 235 220 Z');
    g.fillStyle = cor; g.fill(busto); g.clip(busto);
    g.fillStyle = gradiente(g.createLinearGradient(-128, -96, 59, -5), [[0, '#c5d2cf40'], [.26, '#82949619'], [.7, '#00000070'], [1, '#00000044']]);
    g.fillRect(-240, -190, 480, 420);
    g.strokeStyle = '#eae7cb52'; g.lineWidth = 4; g.stroke(busto);
    g.fillStyle = '#00000055'; g.beginPath(); g.moveTo(-80, 64); g.lineTo(0, 134); g.lineTo(80, 64); g.lineTo(55, 144); g.lineTo(0, 134); g.lineTo(-55, 144); g.fill();
    g.restore();
  }

  let pinoPronto;
  function cabeca() {
    const g = superficie(100); g.translate(42, 40);
    const disco = (x, y, r, cor) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = cor; g.fill(); };
    g.save(); g.shadowColor = '#220a01bb'; g.shadowBlur = 9; g.shadowOffsetX = 11; g.shadowOffsetY = 17;
    disco(0, 0, 15, '#321a14'); g.restore();
    disco(2, 11, 10, '#35190e99');
    g.fillStyle = gradiente(g.createLinearGradient(-5, 0, 6, -2), [[0, '#231d1b'], [.36, '#fff9ea'], [.67, '#7a6760'], [1, '#221717']]);
    g.fillRect(-5, -6, 11, 24);
    disco(-2, -4, 18, '#3e0905');
    disco(-2, -5, 17.6, gradiente(g.createRadialGradient(-9, -13, 1, -3, -6, 19), [[0, '#ffada1'], [.18, '#ff5242'], [.48, '#d91716'], [.8, '#860608'], [.94, '#500404'], [1, '#b32a17']]));
    g.fillStyle = '#fff6dbd9'; g.beginPath(); g.ellipse(-9, -14, 5, 2.6, -.62, 0, 7); g.fill();
    disco(-4, -15, 1.5, '#fffaf5'); disco(7, 4, 1.8, '#ff766644');
    return g.canvas;
  }

  function percevejo(g, x, y, s = 1) {
    if (!pinoPronto) pinoPronto = cabeca();
    g.drawImage(pinoPronto, x - 42 * s, y - 40 * s, 100 * s, 100 * s);
  }

  function lupa(g, x, y, r = 70) {
    g.save(); g.lineCap = 'round';
    g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.lineWidth = r * .26; g.strokeStyle = '#e9e2cf'; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
    g.lineWidth = r * .37; g.beginPath(); g.moveTo(x + r * .74, y + r * .74); g.lineTo(x + r * 1.85, y + r * 1.85); g.stroke(); g.restore();
  }

  function quebrar(g, s, size, fonte, peso, max) {
    g.save(); g.font = `${peso} ${size}px ${fonte}`;
    const linhas = []; let atual = '';
    for (const p of s.split(' ')) { const tenta = atual ? atual + ' ' + p : p; if (g.measureText(tenta).width > max && atual) { linhas.push(atual); atual = p; } else atual = tenta; }
    if (atual) linhas.push(atual); g.restore(); return linhas;
  }

  function linhaTexto(l) { return typeof l === 'string' ? { texto: l } : l; }

  function marcaTexto(g, x, y, w, size, t, m) {
    const u = ease.out(entra(t, m.em, .5)); if (u <= 0) return;
    const fim = x - 10 + (w + 22) * u, r = size * .6;
    g.fillStyle = m.cor || COR.marca;
    g.beginPath(); g.moveTo(x - 8, y - r); g.quadraticCurveTo(x + w * u * .6, y - r - 4, fim + 3, y - r + 1);
    g.lineTo(fim - 4, y + r - 2); g.quadraticCurveTo(x + w * u * .55, y + r + 5, x - 14, y + r); g.fill();
    g.save(); g.globalAlpha *= .44; g.fillRect(x - 10, y - r, w * u, 4); g.restore();
  }

  function datilografar(c, linhas, size, passo) {
    const g = superficie(c.w, c.h), max = c.w - 120;
    const imprimirLinha = (s, y, tam, cor, fonte) => texto(g, s, 60, y, tam, { cor, contorno: false, fonte, peso: 700, alinhar: 'left', max });
    imprimirLinha(c.titulo, 105, c.tamTitulo || 96, COR.tinta, MONO);
    g.fillStyle = 'rgba(29,26,22,.3)'; g.fillRect(60, 180, max, 4);
    linhas.forEach((l, k) => imprimirLinha(l.texto, 260 + k * passo, l.tam || size, l.cor || COR.tinta, l.fonte || MONO));
    return desgastar(g, .43);
  }

  const recortes = new WeakMap();
  function recorteAdesivo(c, img) {
    const S = c.w, borda = c.borda || 26, miolo = (S - 2 * borda - 40) * (c.forma === 'circulo' ? .6 : 1), k = Math.min(miolo / img.naturalWidth, miolo / img.naturalHeight);
    const iw = img.naturalWidth * k, ih = img.naturalHeight * k;
    const tinta = superficie(S); tinta.drawImage(img, (S - iw) / 2, (S - ih) / 2, iw, ih);
    if (c.corTinta) { tinta.globalCompositeOperation = 'source-in'; tinta.fillStyle = c.corTinta; tinta.fillRect(0, 0, S, S); }
    const forma = superficie(S);
    if (c.forma === 'circulo') { forma.beginPath(); forma.arc(S / 2, S / 2, S / 2 - 22, 0, Math.PI * 2); forma.fill(); }
    else for (let a = 0; a < 32; a++) forma.drawImage(tinta.canvas, Math.cos(a / 32 * Math.PI * 2) * borda, Math.sin(a / 32 * Math.PI * 2) * borda);
    forma.globalCompositeOperation = 'source-in'; forma.fillStyle = c.cor || COR.papel; forma.fillRect(0, 0, S, S);
    forma.globalCompositeOperation = 'source-atop'; forma.fillStyle = PAD.grao; forma.fillRect(0, 0, S, S);
    forma.fillStyle = gradiente(forma.createLinearGradient(0, 0, S, S), [[0, '#fff6cc30'], [.6, '#00000000'], [1, '#5a3d2430']]); forma.fillRect(0, 0, S, S);
    const g = superficie(S + 80); g.save(); g.shadowColor = '#100804d0'; g.shadowBlur = 22; g.shadowOffsetY = 9; g.shadowOffsetX = 4; g.drawImage(forma.canvas, 40, 40); g.restore();
    g.drawImage(tinta.canvas, 40, 40);
    return g.canvas;
  }

  const TIPOS = {
    adesivo(g, c, t, K) {
      const fonte = c.src || c.iconeSrc, img = fonte && K.IMG[fonte];
      if (img && img.complete && img.naturalWidth) {
        if (!recortes.has(c)) recortes.set(c, recorteAdesivo(c, img));
        g.drawImage(recortes.get(c), -c.w / 2 - 40, -c.h / 2 - 40);
      }
      if (c.legenda) {
        c.faixa ||= { semente: (c.semente || 1) + 5, tipo: 'nota' };
        g.save(); g.translate(0, c.h / 2 - 20); g.rotate(-.03);
        papel(g, c.faixa, COR.papel, c.largLegenda || 380, 96);
        texto(g, c.legenda, 0, 6, c.tamLegenda || 52, { cor: COR.tinta, fonte: CANETA, peso: 700, contorno: COR.tinta, grossura: .028, max: (c.largLegenda || 380) - 30 });
        g.restore();
      }
    },
    nota(g, c) {
      papel(g, c, c.cor || COR.papel);
      texto(g, c.titulo, 0, c.sub ? -30 : 0, c.tamanho || 150, { cor: COR.vermelho, contorno: false, max: c.w - 80 });
      if (c.sub) texto(g, c.sub, 0, 90, 60, { cor: COR.tinta, contorno: false, peso: 700, max: c.w - 80 });
    },
    foto(g, c, t, K) {
      papel(g, c, COR.branco);
      const m = 40, lado = c.w - 2 * m, topo = -c.h / 2 + m, img = c.src && K.IMG[c.src];
      g.save(); g.beginPath(); g.rect(-lado / 2, topo, lado, lado); g.clip();
      if (img && img.complete && img.naturalWidth) {
        const s = Math.max(lado / img.naturalWidth, lado / img.naturalHeight);
        g.filter = 'grayscale(.35) contrast(1.08)';
        g.drawImage(img, -img.naturalWidth * s / 2, topo + lado / 2 - img.naturalHeight * s / 2, img.naturalWidth * s, img.naturalHeight * s);
        g.filter = 'none';
      } else {
        g.fillStyle = gradiente(g.createRadialGradient(-lado * .14, topo + lado * .42, 0, 0, topo + lado * .55, lado * .72), [[0, '#b3afa3'], [.56, '#667477'], [1, '#243037']]); g.fillRect(-lado / 2, topo, lado, lado);
        silhueta(g, 0, topo + lado * .56, lado / 460);
        if (c.misterio) texto(g, '?', 0, topo + lado * .4, lado * .34, { cor: '#ffffff', contorno: false });
      }
      g.save(); g.globalAlpha *= .18; g.fillStyle = PAD.grao; g.fillRect(-lado / 2, topo, lado, lado); g.restore();
      g.fillStyle = gradiente(g.createLinearGradient(-lado / 2, topo, lado * .42, topo + lado * .6), [[0, '#fffbd854'], [.32, '#fffbea12'], [.42, '#ffffff2b'], [.45, '#ffffff0a'], [1, '#0c11152b']]);
      g.fillRect(-lado / 2, topo, lado, lado);
      g.strokeStyle = '#27241fa6'; g.lineWidth = 4; g.strokeRect(-lado / 2, topo, lado, lado);
      g.restore();
      const base = topo + lado;
      texto(g, c.legenda || '', 0, base + (c.h / 2 - base) / 2 + 4, c.tamLegenda || 87, { cor: COR.tinta, fonte: CANETA, peso: 700, contorno: COR.tinta, grossura: .028, max: lado - 10 });
    },
    documento(g, c, t) {
      papel(g, c, c.cor || COR.branco);
      const x0 = -c.w / 2 + 60, max = c.w - 120;
      const size = c.tamLinha || 50, passo = c.passo || size * 1.75, y0 = -c.h / 2 + 260;
      const linhas = (c.linhas || []).map(linhaTexto);
      if (!impressoes.has(c)) impressoes.set(c, datilografar(c, linhas, size, passo));
      linhas.forEach((l, k) => { const m = (c.marcas || []).find(m => m.linha === k); if (m) marcaTexto(g, x0, y0 + k * passo, Math.min(max, largura(g, l.texto, l.tam || size, { fonte: l.fonte || MONO, peso: 700 })), l.tam || size, t, m); });
      g.drawImage(impressoes.get(c), -c.w / 2, -c.h / 2);
    },
    recorte(g, c) {
      papel(g, c, c.cor || COR.jornal);
      const max = c.w - 90, topo = -c.h / 2;
      texto(g, (c.jornal || '').toUpperCase(), 0, topo + 70, 40, { cor: COR.tinta, contorno: false, fonte: SERIF, peso: 700, max });
      g.fillStyle = COR.tinta; g.fillRect(-max / 2, topo + 110, max, 5); g.fillRect(-max / 2, topo + 122, max, 2);
      const size = c.tamManchete || 78, linhas = quebrar(g, c.manchete || '', size, SERIF, 900, max);
      linhas.forEach((l, k) => texto(g, l, 0, topo + 200 + k * size * 1.1, size, { cor: COR.tinta, contorno: false, fonte: SERIF, max }));
      let y = topo + 200 + linhas.length * size * 1.1 + 10;
      if (c.quando) { texto(g, c.quando, 0, y, 40, { cor: COR.cinza, contorno: false, fonte: SERIF, peso: 400 }); y += 60; }
      const colW = (max - 30) / 2;
      for (let col = 0; col < 2; col++) for (let k = 0; y + k * 34 < c.h / 2 - 50; k++) {
        const w = colW * (k % 5 === 4 ? .55 : .9 + .1 * rnd(k + col * 40));
        g.fillStyle = 'rgba(29,26,22,.28)'; g.fillRect(-max / 2 + col * (colW + 30), y + k * 34, w, 12);
      }
    },
    terminal(g, c, t) {
      papel(g, c, c.cor || COR.papel);
      let y = -c.h / 2 + 85;
      if (c.titulo) { texto(g, c.titulo, 0, y, c.tamTitulo || 80, { cor: COR.tinta, contorno: false, fonte: c.fonteTitulo || SANS, peso: c.fonteTitulo === MONO ? 700 : 900, max: c.w - 80 }); y += 75; }
      if (c.sub) { texto(g, c.sub, 0, y, 50, { cor: COR.cinza, contorno: false, peso: 700 }); y += 55; }
      const tx = -c.w / 2 + 45, tw = c.w - 90, topo = y, fundo = c.h / 2 - (c.rodape ? 130 : 45);
      caixa(g, tx, topo, tw, fundo - topo, 14, { fundo: COR.tela });
      const size = c.tamLinha || 46, passo = size * 1.4;
      let resta = c.digita === undefined ? Infinity : Math.max(0, (t - c.digita) * (c.velocidade || 32));
      (c.linhas || []).map(linhaTexto).forEach((l, k) => {
        const ly = topo + 55 + k * passo; if (ly > fundo - 20) return;
        const alerta = c.alerta && c.alerta.linha === k && t >= c.alerta.em;
        if (alerta) { g.fillStyle = `rgba(216,30,30,${.5 * ease.out(entra(t, c.alerta.em, .3))})`; g.fillRect(tx + 8, ly - passo / 2 + 2, tw - 16, passo - 4); }
        const s = resta >= l.texto.length ? l.texto : l.texto.slice(0, Math.floor(resta)); resta = Math.max(0, resta - l.texto.length);
        if (s) texto(g, s, tx + 30, ly, size, { cor: alerta ? '#ffb0b0' : l.cor || (k === 0 ? COR.verde : '#c9d1d9'), contorno: false, fonte: MONO, peso: 700, alinhar: 'left', max: tw - 60 });
      });
      if (c.rodape) texto(g, c.rodape, 0, c.h / 2 - 68, 56, { cor: COR.tinta, contorno: false, peso: 800, max: c.w - 80 });
    },
    icone(g, c, t, K) {
      papel(g, c, c.cor || COR.papel);
      const img = c.iconeSrc && K.IMG[c.iconeSrc];
      if (img && img.complete) g.drawImage(img, -150, -c.h / 2 + 70, 300, 300);
      if (c.valor) texto(g, c.valor, 0, c.h / 2 - 200, c.tamValor || 150, { cor: COR.vermelho, contorno: false, max: c.w - 60 });
      if (c.sub) texto(g, c.sub, 0, c.h / 2 - 85, 56, { cor: COR.tinta, contorno: false, peso: 700, max: c.w - 60 });
    },
    ficha(g, c) {
      papel(g, c, COR.branco);
      const x0 = -c.w / 2 + 50, max = c.w - 100;
      texto(g, c.titulo || '', x0, -c.h / 2 + 70, 64, { cor: COR.tinta, contorno: false, alinhar: 'left', max });
      g.fillStyle = COR.vermelho; g.fillRect(-c.w / 2, -c.h / 2 + 122, c.w, 4);
      (c.campos || []).forEach(([rotulo, valor], k) => {
        const y = -c.h / 2 + 200 + k * 110;
        g.fillStyle = 'rgba(47,129,247,.25)'; g.fillRect(-c.w / 2, y + 42, c.w, 3);
        texto(g, rotulo, x0, y - 8, 40, { cor: COR.cinza, contorno: false, peso: 700, alinhar: 'left' });
        texto(g, valor, x0 + 230, y - 6, 52, { cor: COR.tinta, contorno: false, peso: 800, alinhar: 'left', max: max - 230 });
      });
    },
  };

  function postit(g, x, y, data, t) {
    const q = ease.back(entra(t, data.em, .35)); if (q <= 0) return;
    g.save(); g.translate(x, y); g.scale(q, q);
    papel(g, data, '#ffdf63', 300, 166);
    g.fillStyle = '#ad7b101a'; g.fillRect(-149, -81, 298, 30);
    texto(g, data.texto, 0, 9, 103, { cor: COR.tinta, fonte: CANETA, peso: 700, contorno: COR.tinta, grossura: .022, max: 266 }); g.restore();
  }

  const impressoes = new WeakMap();
  function desgastar(g, intensidade) {
    const { width, height } = g.canvas, img = g.getImageData(0, 0, width, height);
    const seco = ruido(64, 984);
    for (let i = 3; i < img.data.length; i += 4) {
      if (!img.data[i]) continue;
      const x = (i - 3) / 4 % width, y = Math.floor(i / 4 / width);
      const v = seco(x / 7, y / 7) + .5 * seco(x / 2, y / 2) + rnd(i) * .58;
      img.data[i] *= 1 - intensidade * clamp((v - .42) * 2.1);
    }
    g.putImageData(img, 0, 0);
    return g.canvas;
  }

  function imprimir(c, k) {
    const size = k.tam || 78, h = size * 1.68, cor = k.cor || '#bc1716';
    const w = Math.min(c.w - 48 - 2 * Math.abs(k.x || 0), largura(superficie(1), k.texto, size) + 100);
    const g = superficie(w, h), negativo = c.tipo === 'foto';
    caixa(g, 5, 5, w - 10, h - 10, 6, { fundo: negativo ? cor : null, borda: cor, grossura: 9 });
    caixa(g, 15, 15, w - 30, h - 30, 2, { borda: negativo ? '#f9efdb' : cor, grossura: 3 });
    texto(g, k.texto, w / 2, h / 2 + 3, size, { cor: negativo ? '#fff9eb' : cor, contorno: false, max: w - 55 });
    return desgastar(g, .94);
  }

  function carimbo(g, c, k, t) {
    const q = entra(t, k.em, .18); if (q <= 0) return;
    if (!impressoes.has(k)) impressoes.set(k, imprimir(c, k));
    const tinta = impressoes.get(k), s = lerp(1.9, 1, entrada(q));
    g.save(); g.translate(k.x || 0, k.y === undefined ? -c.h * .1 : k.y); g.scale(s, s); g.globalAlpha *= clamp(q * 1.5);
    g.drawImage(tinta, -tinta.width / 2, -tinta.height / 2); g.restore();
  }

  function circulo(g, o, t) {
    const p = ease.inOut(entra(t, o.em, o.dur || .6)); if (p <= 0) return;
    g.save(); g.strokeStyle = 'rgba(224,27,27,.9)'; g.lineWidth = o.grossura || 9; g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    const voltas = 1.12, n = 80;
    for (let k = 0; k <= n * p; k++) {
      const s = k / n * voltas, a = -2.3 + s * Math.PI * 2, r = 1 + .05 * Math.sin(3 * a + 1.3) + .06 * s;
      const x = o.x + Math.cos(a) * o.rx * r, y = o.y + Math.sin(a) * o.ry * r;
      k ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke(); g.restore();
  }

  function etiqueta(g, c, e, t) {
    const q = ease.back(entra(t, e.em, .3)); if (q <= 0) return;
    const size = e.tam || 56, w = largura(g, e.texto, size) + 90;
    g.save(); g.translate(e.x || 0, e.y === undefined ? -c.h / 2 - 70 : e.y); g.scale(q, q);
    papel(g, e, e.cor || '#ab1614', w, size * 1.62);
    texto(g, e.texto, 0, 3, size, { contorno: false }); g.restore();
  }

  function montar(cfg) {
    const [TW, TH] = cfg.tela || [1080, 1920];
    const cartoes = cfg.cartoes.map((c, i) => {
      const [w, h] = c.tam || TAM[c.tipo] || [700, 600];
      return Object.assign({ w, h, pinoDx: 0, angulo: 0, semente: 17 + i * 71, iconeSrc: c.icone ? iconeSrc(c.icone, c.corIcone) : null }, c);
    });
    const POR = Object.fromEntries(cartoes.map(c => [c.id, c]));
    const encontro = cfg.encontro, INTERVALO_FIOS = .12, DUR_FIO = .32, ESCURECE_ENCONTRO = .35;
    if (encontro && (!POR[encontro.alvo] || POR[encontro.alvo].pino === false || !Number.isFinite(encontro.t) || !Number.isFinite(encontro.dur) || encontro.dur <= 0)) throw new Error('Encontro: informe um alvo com pino, tempo finito e duração positiva.');
    const X = cfg.colunas || [620, 1660];
    cartoes.forEach((c, i) => {
      if (c.pos) { [c.x, c.y] = c.pos; return; }
      const ant = cartoes[i - 1], mesmo = cartoes[i - 2];
      let y = ant ? ant.y + (cfg.degrau || 300) : c.h / 2 + 220;
      if (mesmo) y = Math.max(y, mesmo.y + mesmo.h / 2 + (mesmo.margemBaixo || 0) + c.h / 2 + (cfg.vao || 240));
      c.x = X[i % X.length] + (rnd(i + 11) - .5) * 140; c.y = y;
    });
    const pino = c => [c.x + c.pinoDx, c.y - c.h / 2 + 24];

    const caixaBorda = cartoes.reduce((b, c) => [Math.min(b[0], c.x - c.w / 2 - 80), Math.min(b[1], c.y - c.h / 2 - 170), Math.max(b[2], c.x + c.w / 2 + 80), Math.max(b[3], c.y + c.h / 2 + (c.margemBaixo || 0) + 80)], [Infinity, Infinity, -Infinity, -Infinity]);
    let [bx0, by0, bx1, by1] = caixaBorda;
    const alvo = encontro && POR[encontro.alvo];
    const cx = alvo ? alvo.x : (bx0 + bx1) / 2, cy = alvo ? alvo.y : (by0 + by1) / 2;
    let BW = alvo ? 2 * Math.max(cx - bx0, bx1 - cx) : bx1 - bx0, BH = alvo ? 2 * Math.max(cy - by0, by1 - cy) : by1 - by0;
    if (BW / BH < TW / TH) BW = BH * TW / TH; else BH = BW * TH / TW;
    const BOX = [cx - BW / 2, cy - BH / 2, BW, BH], MOLDURA = 60;
    const MARGEM_PAREDE = .065, margem = cfg.parede ? BW * MARGEM_PAREDE : 0;
    const rodape = cfg.telaCheia ? 0 : cfg.rodapeVisao || 0;
    const zoomVisao = cfg.telaCheia ? Math.max(TW / (BW + 2 * margem), TH / (BH + 2 * margem * TH / TW)) : TW / (BW + 2 * MOLDURA + 60) * (1 - rodape / TH);
    const VISAO = { x: cx, y: cy + rodape / (2 * zoomVisao), z: zoomVisao };
    const FOCO_Y = cfg.focoY || 620;
    const estado = (id, p = {}) => {
      if (id === 'visao') return VISAO;
      const c = POR[id]; if (!c) { console.warn('cartão não existe', id); return VISAO; }
      const z = (c.zoom || 1) * (p.zoom || 1) * (cfg.zoomBase || 1);
      return { x: c.x + (c.focoDx || 0) + (p.dx || 0), y: c.y + (c.focoDy || 0) + (p.dy || 0) + ((TH / 2) - FOCO_Y) / z, z };
    };

    const FIOS = [], CHAVES = [{ t0: -1e9, t1: -1e9, para: estado(cfg.inicio || 'visao'), id: cfg.inicio || 'visao' }];
    for (const p of cfg.passos || []) {
      const ant = CHAVES[CHAVES.length - 1], id = p.visao ? 'visao' : p.foco;
      const dur = p.dur || (p.fio ? 1.2 : p.visao ? 1.6 : .8) * (cfg.ritmo || 1), t0 = Math.max(p.t - dur, ant.t1);
      const ch = { t0, t1: p.t, para: estado(id, p), id, soco: p.soco };
      if (p.fio && ant.id !== 'visao') { ch.fio = { de: ant.id, ate: id, t0, t1: p.t }; FIOS.push(ch.fio); }
      CHAVES.push(ch);
    }
    if (cfg.raspadinha) for (const c of cartoes) {
      if (c.revela !== undefined) continue;
      const ch = CHAVES.find(k => k.id === c.id);
      c.revela = !ch ? null : ch.t1 < 0 ? .05 : ch.t0 + (ch.t1 - ch.t0) * .35;
    }
    for (const f of cfg.fios || []) FIOS.push({ de: f.de, ate: f.ate, t0: f.t, t1: f.t + (f.dur || .9) });
    if (encontro) {
      const ligados = new Set(FIOS.filter(f => f.t1 <= encontro.t && (f.de === encontro.alvo || f.ate === encontro.alvo)).map(f => f.de === encontro.alvo ? f.ate : f.de));
      const faltam = cartoes.filter(c => c.id !== encontro.alvo && c.pino !== false && !ligados.has(c.id));
      const intervalo = Math.min(INTERVALO_FIOS, encontro.dur / Math.max(1, faltam.length));
      const dur = Math.min(DUR_FIO, encontro.dur - Math.max(0, faltam.length - 1) * intervalo);
      FIOS.push(...faltam.map((c, i) => ({ de: c.id, ate: encontro.alvo, t0: encontro.t + i * intervalo, t1: encontro.t + i * intervalo + dur })));
    }
    for (const f of FIOS) {
      const [x0, y0] = pino(POR[f.de]), [x1, y1] = pino(POR[f.ate]);
      const dx = Math.abs(x1 - x0), peso = dx * .064, curva = 1.1;
      f.a = [x0, y0]; f.b = [x1, y1]; f.comprimento = Math.hypot(dx, y1 - y0);
      f.ponto = s => [lerp(x0, x1, s), lerp(y0, y1, s) + peso * (Math.cosh(curva) - Math.cosh((2 * s - 1) * curva)) / (Math.cosh(curva) - 1)];
      f.linhas = linhasFio(f, 1);
    }
    FIOS.sort((a, b) => a.t1 - b.t1);
    const progresso = (f, t) => ease.inOut((t - f.t0) / (f.t1 - f.t0 || 1));

    function cameraRoteiro(t) {
      let k = CHAVES.length - 1; while (k > 0 && t < CHAVES[k].t0) k--;
      const ch = CHAVES[k], de = CHAVES[Math.max(0, k - 1)].para, para = ch.para;
      if (k === 0 || t >= ch.t1) {
        const s = t - ch.t1, soco = ch.soco ? (typeof ch.soco === 'number' ? ch.soco : .07) * (s < .06 ? s / .06 : Math.exp(-(s - .06) / .14)) : 0;
        return { ...para, z: para.z * (1 + soco), id: ch.id };
      }
      const u = ease.inOut((t - ch.t0) / (ch.t1 - ch.t0)), z = Math.exp(lerp(Math.log(de.z), Math.log(para.z), u));
      if (ch.fio) {
        const [px, py] = ch.fio.ponto(u), [ax, ay] = ch.fio.a, [bx, by] = ch.fio.b;
        return { x: px + lerp(de.x - ax, para.x - bx, u), y: py + lerp(de.y - ay, para.y - by, u), z: z * (1 - .16 * Math.sin(Math.PI * u)), id: u < .5 ? CHAVES[k - 1].id : ch.id };
      }
      const longe = de.z > .9 && para.z > .9 && (de.x !== para.x || de.y !== para.y) ? 1 - .2 * Math.sin(Math.PI * u) : 1;
      return { x: lerp(de.x, para.x, u), y: lerp(de.y, para.y, u), z: z * longe, id: u < .5 ? CHAVES[k - 1].id : ch.id };
    }

    function camera(t) {
      if (!encontro || t < encontro.t) return cameraRoteiro(t);
      const f = encontro.fecho;
      if (f && t >= f.t) {
        const v = ease.inOut((t - f.t) / (f.dur || .6)), z = (alvo.zoom || 1) * (f.zoom || 1) * (cfg.zoomBase || 1);
        return { x: alvo.x, y: lerp(alvo.y, alvo.y + ((TH / 2) - FOCO_Y) / z, v), z: Math.exp(lerp(Math.log(VISAO.z), Math.log(z), v)), id: encontro.alvo };
      }
      const de = cameraRoteiro(encontro.t), u = ease.inOut((t - encontro.t) / encontro.dur);
      return { x: lerp(de.x, alvo.x, u), y: lerp(de.y, alvo.y, u), z: Math.exp(lerp(Math.log(de.z), Math.log(VISAO.z), u)), id: encontro.alvo };
    }

    function linhasFio(f, p) {
      const linha = new Path2D(), sombra = new Path2D(), torcao = new Path2D(), pelinhos = new Path2D();
      const passos = 48, fim = Math.ceil(passos * p);
      for (let k = 0; k <= fim; k++) {
        const u = Math.min(p, k / passos), [x, y] = f.ponto(u), altura = 3 + 10 * Math.sin(Math.PI * u);
        linha.lineTo(x, y); sombra.lineTo(x + altura * .54, y + altura);
      }
      const n = Math.ceil(f.comprimento / 6.5);
      for (let k = 0; k < n * p - 1; k++) {
        const [x, y] = f.ponto(k / n), [x1, y1] = f.ponto((k + 1) / n);
        const dx = (x1 - x) * .6, dy = (y1 - y) * .6;
        torcao.moveTo(x - dy, y + dx); torcao.quadraticCurveTo(x + dx, y + dy, x1 + dy, y1 - dx);
        if (k % 3) continue;
        const r = (k % 2 ? 1 : -1) * (1.1 + .66 * rnd(k));
        pelinhos.moveTo(x, y); pelinhos.lineTo(x1 + dy * r, y1 - dx * r);
      }
      return { linha, sombra, torcao, pelinhos };
    }

    function desenharFio(g, f, p) {
      const { linha, sombra, torcao, pelinhos } = p === 1 ? f.linhas : linhasFio(f, p);
      g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
      const traco = (curva, cor, esp) => { g.strokeStyle = cor; g.lineWidth = esp; g.stroke(curva); };
      traco(sombra, '#18070220', 16); traco(sombra, '#18070226', 11); traco(sombra, '#18070239', 7);
      traco(linha, '#64080a', 10); traco(pelinhos, '#b9211cbc', 1);
      g.translate(-.6, -1); traco(linha, COR.fio, 8);
      g.translate(-.65, -1.1); traco(linha, '#eb4639', 3.6);
      g.translate(1.25, 2.1); traco(torcao, '#48030c85', 2.2);
      g.translate(-.6, -1); traco(torcao, '#ffb6997a', 1.2);
      g.restore();
    }

    function brilho(g, f, s0, s1) {
      g.save(); g.lineCap = 'round'; g.strokeStyle = '#ff8a7e'; g.lineWidth = 24; g.shadowColor = '#ff2a2a'; g.shadowBlur = 60;
      g.beginPath(); for (let k = 0; k <= 16; k++) { const [x, y] = f.ponto(lerp(clamp(s0), clamp(s1), k / 16)); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.restore();
    }

    function aceso(g, f) {
      g.save(); g.lineCap = 'round'; g.strokeStyle = '#ff4a3a'; g.lineWidth = 11; g.shadowColor = '#ff2a2a'; g.shadowBlur = 28;
      g.beginPath(); for (let k = 0; k <= 48; k++) { const [x, y] = f.ponto(k / 48); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.restore();
    }

    const RASPA = .55;
    function zigueZague(c) {
      const w = c.w, h = c.h, linhas = 6, pts = [];
      for (let i = 0; i < linhas; i++) {
        const y = -h / 2 + (i + .5) * h / linhas, ida = i % 2 === 0;
        pts.push([ida ? -w / 2 - 30 : w / 2 + 30, y + (rnd(c.semente + i) - .5) * 40]);
        pts.push([ida ? w / 2 + 30 : -w / 2 - 30, y + h / linhas * .5 + (rnd(c.semente + i + .5) - .5) * 40]);
      }
      return pts;
    }
    function pelicula(c) {
      const w = c.w, h = c.h, m = superficie(w + 80, h + 80);
      m.translate(w / 2 + 40, h / 2 + 40);
      m.fillStyle = gradiente(m.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2), [[0, '#7d7c78'], [.3, '#c9c8c2'], [.48, '#efeee8'], [.56, '#a9a8a2'], [.8, '#d6d5cf'], [1, '#6f6e6a']]);
      m.fillRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8);
      m.globalAlpha = .45; m.fillStyle = PAD.grao; m.fillRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8); m.globalAlpha = 1;
      m.strokeStyle = '#ffffff30'; m.lineWidth = 2;
      for (let k = 0; k < 14; k++) { const x = -w / 2 + rnd(c.semente + k * 3.1) * w; m.beginPath(); m.moveTo(x, -h / 2); m.lineTo(x + 60, h / 2); m.stroke(); }
      return m;
    }
    function raspar(g, c, t) {
      const p = clamp((t - c.revela) / RASPA), w = c.w, h = c.h;
      if (p === 0 && c.peliculaPronta) { g.save(); g.shadowColor = '#0006'; g.shadowBlur = 8; g.shadowOffsetY = 3; g.drawImage(c.peliculaPronta, -w / 2 - 40, -h / 2 - 40); g.restore(); return; }
      const m = pelicula(c);
      if (p > 0) {
        const pts = zigueZague(c), seg = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])), total = seg.reduce((s, l) => s + l, 0);
        let resta = ease.inOut(p) * total;
        m.globalCompositeOperation = 'destination-out'; m.strokeStyle = '#000'; m.lineCap = 'round'; m.lineJoin = 'round'; m.lineWidth = h / 4.2;
        m.beginPath(); m.moveTo(...pts[0]);
        for (let i = 1; i < pts.length && resta > 0; i++) {
          const u = Math.min(1, resta / seg[i - 1]); m.lineTo(lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)); resta -= seg[i - 1];
        }
        m.stroke(); m.globalCompositeOperation = 'source-over';
      }
      if (c.tipo === 'adesivo' && recortes.has(c)) { m.globalCompositeOperation = 'destination-in'; m.drawImage(recortes.get(c), -w / 2 - 40, -h / 2 - 40); }
      if (p === 0 && (c.tipo !== 'adesivo' || recortes.has(c))) c.peliculaPronta = m.canvas;
      g.save(); g.shadowColor = '#0006'; g.shadowBlur = 8; g.shadowOffsetY = 3; g.drawImage(m.canvas, -w / 2 - 40, -h / 2 - 40); g.restore();
    }

    function desenharCartao(g, c, t, K) {
      let s = 1, alfa = 1;
      if (c.entra !== undefined) { const q = entra(t, c.entra, .45); if (q <= 0) return; s = lerp(1.12, 1, ease.out(q)); alfa = clamp(q * 4); }
      for (const k of c.carimbos || []) { const d = t - k.em - .18; if (d > 0 && d < .25) s *= 1 - .025 * Math.sin(Math.PI * d / .25); }
      const ancora = -c.h / 2 + 24;
      g.save(); g.translate(c.x + c.pinoDx, c.y + ancora); g.rotate(c.angulo * Math.PI / 180); g.scale(s, s); g.translate(-c.pinoDx, -ancora); g.globalAlpha = alfa;
      TIPOS[c.tipo](g, c, t, K);
      if (c.desenho) { g.save(); c.desenho(g, t, c, AJUDA); g.restore(); }
      if (c.revela != null && t < c.revela + RASPA) { raspar(g, c, t); g.restore(); return; }
      for (const o of c.circulos || []) circulo(g, o, t);
      for (const k of c.carimbos || []) carimbo(g, c, k, t);
      if (c.data) postit(g, c.data.lado === 'dir' ? c.w / 2 - 70 : -c.w / 2 + 70, -c.h / 2 - 41, c.data, t);
      for (const e of c.etiquetas || []) etiqueta(g, c, e, t);
      g.restore();
    }

    const AJUDA = { papel, clamp, lerp, ease, entra, texto, largura, caixa, SANS, MONO, SERIF, COR, rnd, silhueta, lupa, percevejo, quebrar };

    function iluminacao(perto) {
      const g = superficie(TW, TH), y = perto ? FOCO_Y - 100 : TH * .43;
      if (cfg.telaCheia) {
        g.fillStyle = gradiente(g.createRadialGradient(TW * .435, y, 180, TW / 2, TH / 2, Math.max(TW, TH) * .755), [[0, '#ffcf7c12'], [.6, '#19140f16'], [1, '#100e184d']]);
        g.fillRect(0, 0, TW, TH);
        return g.canvas;
      }
      const luz = g.createRadialGradient(374, y, 55, 475, y + 90, perto ? 1110 : 1380);
      g.fillStyle = gradiente(luz, [[0, '#ffbd5714'], [.23, '#ed9f390d'], [.46, perto ? '#25170f38' : '#32190724'], [.68, perto ? '#0d0c1299' : '#100e163b'], [.88, perto ? '#060912dc' : '#070c195a'], [1, perto ? '#040710f2' : '#03061382']]);
      g.fillRect(0, 0, TW, TH);
      if (perto) {
        g.fillStyle = gradiente(g.createLinearGradient(0, FOCO_Y + 365, 0, FOCO_Y + 795), [[0, '#0a080500'], [1, '#06070c93']]);
        g.fillRect(0, 0, TW, TH);
      }
      const img = g.getImageData(0, 0, TW, TH);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = rnd(i + .17) - .5, a = img.data[i + 3], grao = Math.abs(v) * 12;
        for (let j = i; j < i + 3; j++) img.data[j] = (img.data[j] * a + (v > 0 ? 255 : 0) * grao) / (a + grao);
        img.data[i + 3] = a + grao;
      }
      g.putImageData(img, 0, 0);
      return g.canvas;
    }

    let geral, detalhe, periferia;
    function profundidade(g, perto) {
      const inicio = FOCO_Y + 420, altura = TH - inicio;
      if (!perto || altura <= 0 || g.canvas.width !== TW || g.canvas.height !== TH) return;
      if (!periferia) {
        periferia = superficie(TW / 5, altura / 5);
        periferia.fillStyle = gradiente(periferia.createLinearGradient(0, 0, 0, 65), [[0, '#0000'], [1, '#000']]);
      }
      const { width, height } = periferia.canvas;
      periferia.globalCompositeOperation = 'copy';
      periferia.drawImage(g.canvas, 0, inicio, TW, altura, 0, 0, width, height);
      periferia.globalCompositeOperation = 'destination-in'; periferia.fillRect(0, 0, width, height);
      g.save(); g.globalAlpha = perto * .8; g.drawImage(periferia.canvas, 0, inicio, TW, altura); g.restore();
    }

    function moldura(g) {
      const [x, y, w, h] = BOX;
      g.fillStyle = '#412616'; g.fillRect(x - MOLDURA, y - MOLDURA, w + 2 * MOLDURA, h + 2 * MOLDURA);
      for (const [d, cor, esp] of [[56, '#845538', 8], [47, '#2a180d', 7], [39, '#754728', 5], [13, '#916341', 6], [5, '#201008', 10]]) {
        g.strokeStyle = cor; g.lineWidth = esp; g.strokeRect(x - d, y - d, w + 2 * d, h + 2 * d);
      }
      g.fillStyle = PAD.cortica; g.fillRect(x, y, w, h);
      for (const [d, alfa] of [[16, .17], [8, .22], [3, .44]]) {
        g.strokeStyle = `rgba(25,12,4,${alfa})`; g.lineWidth = d; g.strokeRect(x + d / 2, y + d / 2, w - d, h - d);
      }
    }

    let madeira;
    function parede(g, cam) {
      const PAINEL = 180, ALTURA_TEXTURA = 1024, SEMENTE = 734;
      if (!madeira) {
        const m = superficie(PAINEL, ALTURA_TEXTURA);
        m.fillStyle = gradiente(m.createLinearGradient(0, 0, PAINEL, 0), [[0, '#28221f'], [.05, '#645044'], [.13, '#4c3d34'], [.85, '#413a34'], [1, '#201c1b']]);
        m.fillRect(0, 0, PAINEL, ALTURA_TEXTURA);
        for (let i = 0; i < 460; i++) {
          const x = rnd(SEMENTE + i) * PAINEL, y = rnd(SEMENTE + i + .3) * ALTURA_TEXTURA;
          m.strokeStyle = i % 2 ? '#bca08119' : '#110d0a29'; m.lineWidth = 1;
          m.beginPath(); m.moveTo(x, y); m.bezierCurveTo(x + 5, y + 35, x - 3, y + 70, x + 1, y + 110); m.stroke();
        }
        madeira = g.createPattern(m.canvas, 'repeat');
      }
      const x = cam.x - (TW / 2) / cam.z, y = cam.y - (TH / 2) / cam.z, w = TW / cam.z, h = TH / cam.z;
      g.fillStyle = madeira; g.fillRect(x, y, w, h);
      g.save(); g.translate(cx, BOX[1] - margem); g.scale(1, 2.1);
      g.fillStyle = gradiente(g.createRadialGradient(0, 0, 10, 0, BW * .35, BW * .9), [[0, '#ffe3a080'], [.25, '#e4b56845'], [.6, '#b18b4315'], [1, '#0000']]);
      g.fillRect(x - cx, (y - BOX[1] + margem) / 2.1, w, h / 2.1); g.restore();
      g.save(); g.shadowColor = '#080605c0'; g.shadowBlur = 65; g.shadowOffsetX = 22; g.shadowOffsetY = 55;
      g.fillStyle = '#20150f'; g.fillRect(BOX[0] - MOLDURA, BOX[1] - MOLDURA, BW + MOLDURA * 2, BH + MOLDURA * 2); g.restore();
    }

    function holofote(g, t) {
      if (!encontro || t <= encontro.t) return;
      const u = ease.out((t - encontro.t) / Math.min(.6, encontro.dur)), raio = Math.max(alvo.w, alvo.h) * .85;
      g.save(); g.globalAlpha = u;
      g.fillStyle = gradiente(g.createRadialGradient(alvo.x, alvo.y, raio * .45, alvo.x, alvo.y, raio * 1.5), [[0, '#ffe3aa19'], [.35, '#0000'], [1, `rgba(0,0,0,${ESCURECE_ENCONTRO})`]]);
      g.fillRect(...BOX); g.restore();
    }

    function cena(g, t, K) {
      padroes(g);
      const cam = camera(t), perto = clamp((cam.z - VISAO.z) / (1 - VISAO.z));
      g.fillStyle = '#120d0a'; g.fillRect(0, 0, TW, TH);
      g.save(); g.translate((TW / 2), (TH / 2)); g.scale(cam.z, cam.z); g.translate(-cam.x, -cam.y);
      if (cfg.parede) parede(g, cam);
      if (!cfg.parede && cam.z < .5) {
        g.save(); g.globalAlpha = clamp((.5 - cam.z) / .15); g.shadowColor = '#000b'; g.shadowBlur = 36; g.shadowOffsetX = 12; g.shadowOffsetY = 26;
        g.fillStyle = '#150f0c'; g.fillRect(BOX[0] - MOLDURA, BOX[1] - MOLDURA, BOX[2] + 2 * MOLDURA, BOX[3] + 2 * MOLDURA); g.restore();
      }
      moldura(g);
      for (const c of cartoes) {
        const fora = Math.abs(c.x - cam.x) > (TW / 2) / cam.z + c.w / 2 + 240 || Math.abs(c.y - cam.y) > (TH / 2) / cam.z + c.h / 2 + 240 + (c.margemBaixo || 0);
        if (!fora || c.desenho) desenharCartao(g, c, t, K);
      }
      const r = cfg.recap, pulsos = new Map();
      FIOS.forEach((f, i) => {
        const p = progresso(f, t); if (p <= 0) return;
        const foraX = Math.abs((f.a[0] + f.b[0]) / 2 - cam.x) > (TW / 2) / cam.z + Math.abs(f.a[0] - f.b[0]) / 2 + 80;
        const foraY = Math.abs((f.a[1] + f.b[1]) / 2 - cam.y) > (TH / 2) / cam.z + Math.abs(f.a[1] - f.b[1]) / 2 + f.comprimento * .07 + 80;
        if (foraX || foraY) return;
        desenharFio(g, f, p);
        if (encontro && t >= encontro.t && p >= 1 && (f.de === encontro.alvo || f.ate === encontro.alvo)) aceso(g, f);
        if (p >= 1 && t < f.t1 + .25) pulsos.set(f.ate, 1 + .35 * Math.sin(Math.PI * clamp((t - f.t1) / .25)));
        if (r) { const passo = r.dur / FIOS.length, s = (t - r.t - i * passo) / passo; if (s > 0 && s < 1.3) brilho(g, f, s - .3, s); if (s >= 1) aceso(g, f); }
      });
      for (const c of cartoes) {
        if (c.pino === false) continue;
        const [x, y] = pino(c), q = c.entra === undefined ? 1 : entra(t, c.entra, .45);
        if (!q) continue;
        g.save(); g.globalAlpha = clamp(q * 4);
        percevejo(g, x, y, pulsos.get(c.id) || lerp(1.12, 1, ease.out(q))); g.restore();
      }
      if (cfg.depois) { g.save(); cfg.depois(g, t, AJUDA, POR); g.restore(); }
      holofote(g, t);
      g.restore();
      profundidade(g, perto);
      if (perto < 1) {
        g.save(); g.globalAlpha = 1 - perto; g.drawImage(geral ||= iluminacao(false), 0, 0); g.restore();
      }
      if (perto > 0) {
        g.save(); g.globalAlpha = perto; g.drawImage(detalhe ||= iluminacao(true), 0, 0); g.restore();
      }
    }

    const precarregar = [...new Set(cartoes.flatMap(c => [c.iconeSrc, c.src]).filter(Boolean))];
    return { cena, camera, precarregar, cartao: id => POR[id], VISAO, BOX };
  }

  window.QUADRO = { montar, COR, SERIF, TAM, silhueta, lupa, percevejo };
})();
