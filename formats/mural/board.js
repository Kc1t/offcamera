(function () {
  const { clamp, lerp, ease, SANS, MONO, enter, text, width, box } = window.SCENE_KIT;
  const PEN = '"Ink Free","Segoe Print",sans-serif';
  const SERIF = 'Georgia,"Times New Roman",serif';
  const COLOR = {
    red: '#d81e1e', thread: '#b3141c', ink: '#1d1a16', gray: '#5b544a', paper: '#efe7d4', white: '#f7f5ee',
    newspaper: '#e2d9c2', yellow: '#ffd84a', marker: 'rgba(255,212,0,.6)', screen: '#101418', green: '#7ee787', blue: '#2f81f7',
  };
  const CARD_SIZES = { sticker: [560, 620], note: [820, 300], photo: [600, 760], document: [760, 700], clipping: [760, 760], terminal: [860, 640], icon: [660, 720], record: [760, 580] };
  const rnd = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const easeIn = u => u * u * u;

  function surface(w, h = w) {
    const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h);
    return c.getContext('2d');
  }

  function gradient(light, colors) {
    for (const [p, color] of colors) light.addColorStop(p, color);
    return light;
  }

  function noise(n, seed) {
    const values = Float32Array.from({ length: n * n }, (_, i) => rnd(seed + i) - .5);
    const v = (x, y) => values[(y % n) * n + x % n];
    return (x, y) => {
      const i = Math.floor(x), j = Math.floor(y);
      return lerp(lerp(v(i, j), v(i + 1, j), x - i), lerp(v(i, j + 1), v(i + 1, j + 1), x - i), y - j);
    };
  }

  function cork() {
    const side = 1024, g = surface(side), img = g.createImageData(side, side);
    const blotch = noise(8, 321), vein = noise(32, 763), flake = noise(128, 903), pore = noise(512, 3617);
    const n = 128, centers = Array.from({ length: n * n }, (_, i) => [rnd(i + .32), rnd(i + .54), rnd(i + .77) - .5]);
    function chip(x, y) {
      const u = Math.floor(x), v = Math.floor(y);
      let d = Infinity, second = Infinity, tone;
      for (let j = v - 1; j <= v + 1; j++) for (let i = u - 1; i <= u + 1; i++) {
        const center = centers[((j + n) % n) * n + (i + n) % n];
        const r = (x - i - center[0]) ** 2 + (y - j - center[1]) ** 2;
        if (r < d) { second = d; d = r; tone = center[2]; }
        else if (r < second) second = r;
      }
      return 62 * tone - (second - d < .045 ? 28 : 0);
    }
    for (let y = 0, i = 0; y < side; y++) for (let x = 0; x < side; x++, i += 4) {
      const a = pore(x / 2, y / 2), b = flake(x / 8, y / 8), p = rnd(i + 57) - .5;
      const fiber = chip(x / 8 + .26 * a + b * .6, y / 8 + .21 * p + b * .27);
      const v = vein(x / 32, y / 32), m = blotch(x / 128, y / 128);
      const tone = 123 + 28 * m + 25 * v + 24 * b + 42 * a + 42 * p + fiber - (b + .42 * a < -.37 ? 38 : 0);
      img.data[i] = tone; img.data[i + 1] = tone * .648 + v * 14; img.data[i + 2] = tone * .377 + m * 11; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    for (let i = 0; i < 3600; i++) {
      const x = side * rnd(i + .1), y = side * rnd(i + .2), r = .35 + 3.5 * rnd(i + .3) ** 4;
      g.fillStyle = i % 3 ? 'rgba(35,15,5,.48)' : 'rgba(255,217,153,.27)';
      g.beginPath(); g.ellipse(x, y, r, r * .43, rnd(i + .4) * 3, 0, 7); g.fill();
    }
    return g.canvas;
  }

  function fibers() {
    const side = 512, g = surface(side), img = g.createImageData(side, side), pulp = noise(64, 15);
    for (let y = 0, i = 0; y < side; y++) for (let x = 0; x < side; x++, i += 4) {
      const v = rnd(i + 9) - .5 + pulp(x / 8, y / 8) * .55;
      img.data[i] = v > 0 ? 255 : 79; img.data[i + 1] = v > 0 ? 255 : 51;
      img.data[i + 2] = v > 0 ? 248 : 19; img.data[i + 3] = Math.abs(v) * 40;
    }
    g.putImageData(img, 0, 0);
    g.lineWidth = .7;
    for (let i = 0; i < 3200; i++) {
      const x = rnd(i + .11) * side, y = rnd(i + .21) * side;
      g.strokeStyle = i % 2 ? 'rgba(105,73,37,.16)' : 'rgba(255,255,255,.44)';
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 16 * rnd(i + .31) - 8, y + 9 * rnd(i + .41) - 4); g.stroke();
    }
    return g.canvas;
  }

  const PADS = {};
  let PAD;
  function darken(screen) {
    const g = screen.getContext('2d');
    for (const [mode, color] of [['saturation', 'hsl(30,14%,50%)'], ['multiply', '#8f8a86']]) {
      g.globalCompositeOperation = mode; g.fillStyle = color; g.fillRect(0, 0, screen.width, screen.height);
    }
    return screen;
  }
  function patterns(g, dark) {
    PAD = PADS[dark ? 'dark' : 'light'] ||= { cork: g.createPattern(dark ? darken(cork()) : cork(), 'repeat'), grain: g.createPattern(fibers(), 'repeat') };
  }

  function iconSrc(name, color = COLOR.ink) {
    const svg = (window.ICONS || {})[name];
    if (!svg) { console.warn('icon does not exist', name); return null; }
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace(/currentColor/g, color).replace(/width="24" height="24"/, 'width="512" height="512"'));
  }

  const sheets = new WeakMap();
  const EDGE = 84;
  function tape(g, x, y, ang) {
    g.save(); g.translate(x, y); g.rotate(ang);
    const strip = new Path2D();
    for (const side of [-1, 1]) for (let i = 0; i <= 16; i++) {
      strip.lineTo(side * (98 + rnd(i + side * 9) * 5), side * (i * 3 - 24));
    }
    strip.closePath();
    g.shadowColor = '#25150788'; g.shadowBlur = 3; g.shadowOffsetY = 2;
    g.fillStyle = '#ebd8a695'; g.fill(strip); g.shadowColor = 'transparent';
    g.clip(strip); g.fillStyle = PAD.grain; g.fillRect(-105, -24, 210, 48);
    g.fillStyle = gradient(g.createLinearGradient(-90, 20, 88, -24), [[0, '#ffe9cb28'], [.32, '#fffce394'], [.4, '#fff8d321'], [.79, '#fdf1db06'], [1, '#fff2d666']]);
    g.fillRect(-105, -24, 210, 48);
    g.fillStyle = '#fffada88'; g.fillRect(-105, -24, 210, 1.5);
    g.restore();
  }

  function sheet(c, w, h, color) {
    const g = surface(w + EDGE * 2, h + EDGE * 2), seed = c.seed || 1;
    g.translate(EDGE, EDGE);
    const newspaper = c.type === 'clipping', photo = c.type === 'photo';
    const fold = c.fold ? 48 : 0, tip = photo ? 4 : 7 + rnd(seed) * 10;
    const paper = new Path2D();
    paper.moveTo(0, 0); paper.quadraticCurveTo(w * .5, 2, w, 0);
    paper.quadraticCurveTo(w - 2, h * .62, w, h - fold);
    if (newspaper) {
      for (let i = 0; i <= w; i += 2) paper.lineTo(w - i, h - 11 * rnd(seed + Math.floor(i / 24)) - 5 * rnd(i));
    } else {
      paper.lineTo(w - fold, h);
      paper.bezierCurveTo(w * .73, h - 3, w * .23, h + tip * .55, 0, h - tip);
    }
    paper.quadraticCurveTo(2, h * .55, 0, 0); paper.closePath();
    g.save(); g.transform(1, 0, .015, 1 + Math.min(.055, 22 / h), 1, 1);
    g.shadowColor = '#100804cc'; g.shadowOffsetY = 6; g.shadowBlur = 24; g.shadowOffsetX = w * 2; g.translate(-w * 2, 0); g.fill(paper); g.restore();
    g.save(); g.shadowColor = '#140702dc'; g.shadowBlur = 6; g.shadowOffsetY = 4; g.shadowOffsetX = 2;
    g.fillStyle = '#a89574'; g.fill(paper); g.restore();
    g.fillStyle = color; g.fill(paper);
    g.save(); g.clip(paper);
    g.fillStyle = PAD.grain; g.fillRect(0, 0, w, h + 8);
    g.fillStyle = gradient(g.createLinearGradient(w * .12, 0, w * .81, h), [[0, '#fff6cc28'], [.3, '#fffdf218'], [.75, '#8f6b440c'], [1, '#62453224']]);
    g.fillRect(0, 0, w, h + 8);
    g.fillStyle = gradient(g.createLinearGradient(0, h - tip, 32, h - 140), [[0, '#fffde3a8'], [.16, '#fff8e34d'], [.46, '#54341320'], [1, '#56321700']]);
    g.fillRect(0, 0, w, h + 8);
    g.strokeStyle = '#fffae8b0'; g.lineWidth = 3; g.stroke(paper);
    if (fold) {
      g.beginPath(); g.moveTo(w - fold, h); g.lineTo(w - fold + 2, h - fold - 2); g.lineTo(w, h - fold); g.closePath();
      g.shadowColor = '#4d311d88'; g.shadowBlur = 10; g.shadowOffsetX = -3;
      g.fillStyle = gradient(g.createLinearGradient(w - fold, h - fold, w - fold / 2, h - fold / 2), [[0, '#fffcee'], [.65, '#e5dac2'], [1, '#baa88e']]); g.fill();
    }
    g.restore();
    if (c.tape) tape(g, c.tape === 'right' ? w - 65 : 65, 19, c.tape === 'right' ? .54 : -.54);
    return g.canvas;
  }

  function paper(g, c, color, w = c.w, h = c.h) {
    if (!sheets.has(c)) sheets.set(c, sheet(c, w, h, color));
    g.drawImage(sheets.get(c), -w / 2 - EDGE, -h / 2 - EDGE);
  }

  function silhouette(g, cx, cy, s, color = '#161a1d') {
    g.save(); g.translate(cx, cy); g.scale(s, s);
    const bust = new Path2D('M-235 220 Q-226 116 -166 102 L-79 64 Q-53 50 -55 14 L-69 -10 Q-81 -10 -86 -38 Q-94 -67 -82 -66 C-100 -150 -46 -179 3 -179 C66 -180 96 -133 82 -67 Q97 -69 86 -34 Q81 -12 70 -10 L55 15 Q52 50 79 64 L166 101 Q226 117 235 220 Z');
    g.fillStyle = color; g.fill(bust); g.clip(bust);
    g.fillStyle = gradient(g.createLinearGradient(-128, -96, 59, -5), [[0, '#c5d2cf40'], [.26, '#82949619'], [.7, '#00000070'], [1, '#00000044']]);
    g.fillRect(-240, -190, 480, 420);
    g.strokeStyle = '#eae7cb52'; g.lineWidth = 4; g.stroke(bust);
    g.fillStyle = '#00000055'; g.beginPath(); g.moveTo(-80, 64); g.lineTo(0, 134); g.lineTo(80, 64); g.lineTo(55, 144); g.lineTo(0, 134); g.lineTo(-55, 144); g.fill();
    g.restore();
  }

  let pinReady;
  function head() {
    const g = surface(100); g.translate(42, 40);
    const disc = (x, y, r, color) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = color; g.fill(); };
    g.save(); g.shadowColor = '#220a01bb'; g.shadowBlur = 9; g.shadowOffsetX = 11; g.shadowOffsetY = 17;
    disc(0, 0, 15, '#321a14'); g.restore();
    disc(2, 11, 10, '#35190e99');
    g.fillStyle = gradient(g.createLinearGradient(-5, 0, 6, -2), [[0, '#231d1b'], [.36, '#fff9ea'], [.67, '#7a6760'], [1, '#221717']]);
    g.fillRect(-5, -6, 11, 24);
    disc(-2, -4, 18, '#3e0905');
    disc(-2, -5, 17.6, gradient(g.createRadialGradient(-9, -13, 1, -3, -6, 19), [[0, '#ffada1'], [.18, '#ff5242'], [.48, '#d91716'], [.8, '#860608'], [.94, '#500404'], [1, '#b32a17']]));
    g.fillStyle = '#fff6dbd9'; g.beginPath(); g.ellipse(-9, -14, 5, 2.6, -.62, 0, 7); g.fill();
    disc(-4, -15, 1.5, '#fffaf5'); disc(7, 4, 1.8, '#ff766644');
    return g.canvas;
  }

  function pushpin(g, x, y, s = 1) {
    if (!pinReady) pinReady = head();
    g.drawImage(pinReady, x - 42 * s, y - 40 * s, 100 * s, 100 * s);
  }

  function magnifier(g, x, y, r = 70) {
    g.save(); g.lineCap = 'round';
    g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.lineWidth = r * .26; g.strokeStyle = '#e9e2cf'; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
    g.lineWidth = r * .37; g.beginPath(); g.moveTo(x + r * .74, y + r * .74); g.lineTo(x + r * 1.85, y + r * 1.85); g.stroke(); g.restore();
  }

  function wrapText(g, s, size, font2, weight, max) {
    g.save(); g.font = `${weight} ${size}px ${font2}`;
    const lines = []; let current = '';
    for (const p of s.split(' ')) { const attempt = current ? current + ' ' + p : p; if (g.measureText(attempt).width > max && current) { lines.push(current); current = p; } else current = attempt; }
    if (current) lines.push(current); g.restore(); return lines;
  }

  function textLine(l) { return typeof l === 'string' ? { text: l } : l; }

  function markText(g, x, y, w, size, t, m) {
    const u = ease.out(enter(t, m.at, .5)); if (u <= 0) return;
    const end = x - 10 + (w + 22) * u, r = size * .6;
    g.fillStyle = m.color || COLOR.marker;
    g.beginPath(); g.moveTo(x - 8, y - r); g.quadraticCurveTo(x + w * u * .6, y - r - 4, end + 3, y - r + 1);
    g.lineTo(end - 4, y + r - 2); g.quadraticCurveTo(x + w * u * .55, y + r + 5, x - 14, y + r); g.fill();
    g.save(); g.globalAlpha *= .44; g.fillRect(x - 10, y - r, w * u, 4); g.restore();
  }

  function typewrite(c, lines, size, step) {
    const g = surface(c.w, c.h), max = c.w - 120;
    const printLine = (s, y, size, color, font2) => text(g, s, 60, y, size, { color, outline: false, font2, weight: 700, align: 'left', max });
    printLine(c.title, 105, c.titleSize || 96, COLOR.ink, MONO);
    g.fillStyle = 'rgba(29,26,22,.3)'; g.fillRect(60, 180, max, 4);
    lines.forEach((l, k) => printLine(l.text, 260 + k * step, l.size || size, l.color || COLOR.ink, l.font2 || MONO));
    return wear(g, .43);
  }

  const cutouts = new WeakMap();
  function stickerCutout(c, img) {
    const S = c.w, border = c.border || 26, core = (S - 2 * border - 40) * (c.shape === 'circle' ? .6 : 1), k = Math.min(core / img.naturalWidth, core / img.naturalHeight);
    const iw = img.naturalWidth * k, ih = img.naturalHeight * k;
    const ink = surface(S); ink.drawImage(img, (S - iw) / 2, (S - ih) / 2, iw, ih);
    if (c.inkColor) { ink.globalCompositeOperation = 'source-in'; ink.fillStyle = c.inkColor; ink.fillRect(0, 0, S, S); }
    const shape = surface(S);
    if (c.shape === 'circle') { shape.beginPath(); shape.arc(S / 2, S / 2, S / 2 - 22, 0, Math.PI * 2); shape.fill(); }
    else for (let a = 0; a < 32; a++) shape.drawImage(ink.canvas, Math.cos(a / 32 * Math.PI * 2) * border, Math.sin(a / 32 * Math.PI * 2) * border);
    shape.globalCompositeOperation = 'source-in'; shape.fillStyle = c.color || COLOR.paper; shape.fillRect(0, 0, S, S);
    shape.globalCompositeOperation = 'source-atop'; shape.fillStyle = PAD.grain; shape.fillRect(0, 0, S, S);
    shape.fillStyle = gradient(shape.createLinearGradient(0, 0, S, S), [[0, '#fff6cc30'], [.6, '#00000000'], [1, '#5a3d2430']]); shape.fillRect(0, 0, S, S);
    const g = surface(S + 80); g.save(); g.shadowColor = '#100804d0'; g.shadowBlur = 22; g.shadowOffsetY = 9; g.shadowOffsetX = 4; g.drawImage(shape.canvas, 40, 40); g.restore();
    g.drawImage(ink.canvas, 40, 40);
    return g.canvas;
  }

  const TYPES = {
    screen(g, c, t, K) {
      paper(g, c, COLOR.white);
      const m = 34, lw = c.w - 2 * m, lh = lw * 16 / 9, top = -c.h / 2 + m, im = K.IMG[c.src], col = c.columns || 9, lin = c.lines || 5, n = col * lin, k = Math.floor(Math.max(0, t + (c.phase || 0)) * 15) % n;
      g.save(); g.beginPath(); g.rect(-lw / 2, top, lw, lh); g.clip(); g.fillStyle = '#0b0e10'; g.fillRect(-lw / 2, top, lw, lh);
      if (im && im.naturalWidth) { const iw = im.naturalWidth / col, ih = im.naturalHeight / lin; g.drawImage(im, (k % col) * iw, Math.floor(k / col) * ih, iw, ih, -lw / 2, top, lw, lh); }
      g.fillStyle = '#ffffffb0'; g.fillRect(-lw / 2, top + lh - 9, lw * (k + 1) / n, 9); g.restore();
      const y = (top + lh + c.h / 2) / 2, lg = K.IMG[c.logo]; g.font = `800 74px ${SANS}`;
      const tw = g.measureText(c.caption).width, x = -(tw + 100) / 2;
      if (lg && lg.naturalWidth) { const e = 78 / Math.max(lg.naturalWidth, lg.naturalHeight); g.drawImage(lg, x + 39 - lg.naturalWidth * e / 2, y - lg.naturalHeight * e / 2, lg.naturalWidth * e, lg.naturalHeight * e); }
      text(g, c.caption, x + 100, y + 3, 74, { color: COLOR.ink, outline: false, weight: 800, align: 'left' });
    },
    logo(g, c, t, K) {
      paper(g, c, COLOR.white);
      const im = K.IMG[c.src], e = 330 / Math.max(im.naturalWidth, im.naturalHeight), iw = im.naturalWidth * e, ih = im.naturalHeight * e;
      g.drawImage(im, -iw / 2, -70 - ih / 2, iw, ih);
      text(g, c.caption, 0, c.h / 2 - 95, 82, { color: COLOR.ink, outline: false, weight: 800, max: c.w - 60 });
    },
    prompt(g, c, t) {
      paper(g, c, COLOR.white);
      const x = -c.w / 2 + 40, y = -c.h / 2 + 40, w = c.w - 80, h = c.h - 80, p = [...c.prompts].reverse().find(p => t >= p.at) || c.prompts[0];
      box(g, x, y, w, h, 16, { background: '#161514' });
      const s = p.text.slice(0, Math.max(0, Math.floor((t - p.at) * (p.typeSpeed || 45)))), lines = wrapText(g, p.text, 70, MONO, 700, w - 190);
      let remaining = s.length; text(g, '>', x + 45, y + 95, 70, { color: '#d97757', outline: false, font2: MONO, weight: 700, align: 'left' });
      let cx = x + 115, cy = y + 95;
      lines.forEach((l, k) => { const q = l.slice(0, Math.max(0, remaining)); remaining -= l.length + 1; if (!q) return; const ly = y + 95 + k * 104; text(g, q, x + 115, ly, 70, { color: '#f1ede4', outline: false, font2: MONO, weight: 700, align: 'left' }); g.font = `700 70px ${MONO}`; cx = x + 115 + g.measureText(q).width + 12; cy = ly; });
      if (s.length < p.text.length || Math.floor(t * 2.5) % 2 === 0) { g.fillStyle = '#d97757'; g.fillRect(cx, cy - 38, 34, 72); }
    },
    wave(g, c, t) {
      const E = window.ENVELOPE;
      if (!E) throw new Error('The wave card needs envelope.js. Run: node voice/envelope.mjs project/voiceover.mp3');
      paper(g, c, COLOR.white);
      const x = -c.w / 2 + 40, y = -c.h / 2 + 40, w = c.w - 80, h = c.h - 80, n = 44, ps = (w - 80) / n; box(g, x, y, w, h, 10, { background: '#12161a' });
      for (let k = 0; k < n; k++) { const v = Math.max(.025, (E.v[Math.round((t - (n - 1 - k) / E.fps) * E.fps)] || 0) ** 2), a = v * h * .8; g.fillStyle = k > n - 3 ? '#d97757' : '#efe9da'; g.fillRect(x + 40 + k * ps, -a / 2, ps - 7, a); }
    },
    sticker(g, c, t, K) {
      const font2 = c.src || c.iconSrc, img = font2 && K.IMG[font2];
      if (img && img.complete && img.naturalWidth) {
        if (!cutouts.has(c)) cutouts.set(c, stickerCutout(c, img));
        g.drawImage(cutouts.get(c), -c.w / 2 - 40, -c.h / 2 - 40);
      }
      if (c.caption) {
        c.band ||= { seed: (c.seed || 1) + 5, type: 'note' };
        g.save(); g.translate(0, c.h / 2 - 20); g.rotate(-.03);
        paper(g, c.band, COLOR.paper, c.captionWidth || 380, 96);
        text(g, c.caption, 0, 6, c.captionSize || 52, { color: COLOR.ink, font2: PEN, weight: 700, outline: COLOR.ink, thickness: .028, max: (c.captionWidth || 380) - 30 });
        g.restore();
      }
    },
    note(g, c) {
      paper(g, c, c.color || COLOR.paper);
      const size = Math.min(c.titleSize || 150, (c.titleSize || 150) * (c.w - 80) / width(g, c.title, c.titleSize || 150));
      text(g, c.title, 0, c.sub ? -size * .2 : 0, size, { color: COLOR.red, outline: false, max: c.w - 80 });
      if (c.sub) text(g, c.sub, 0, size * .3 + 45, Math.max(60, size * .32), { color: COLOR.ink, outline: false, weight: 700, max: c.w - 80 });
    },
    photo(g, c, t, K) {
      paper(g, c, COLOR.white);
      const m = 40, side = c.w - 2 * m, tall = c.h - 240, smaller = Math.min(side, tall), top = -c.h / 2 + m, img = c.src && K.IMG[c.src];
      g.save(); g.beginPath(); g.rect(-side / 2, top, side, tall); g.clip();
      if (img && img.complete && img.naturalWidth) {
        const s = Math.max(side / img.naturalWidth, tall / img.naturalHeight);
        if (c.filter) g.filter = c.filter;
        g.drawImage(img, -img.naturalWidth * s / 2, top + (tall - img.naturalHeight * s) * (c.photoFocus ?? .5), img.naturalWidth * s, img.naturalHeight * s);
        g.filter = 'none';
      } else {
        g.fillStyle = gradient(g.createRadialGradient(-side * .14, top + side * .42, 0, 0, top + side * .55, side * .72), [[0, '#b3afa3'], [.56, '#667477'], [1, '#243037']]); g.fillRect(-side / 2, top, side, tall);
        silhouette(g, 0, top + tall * .56, smaller / 460);
        if (c.mystery) text(g, '?', 0, top + tall * .4, smaller * .34, { color: '#ffffff', outline: false });
      }
      g.save(); g.globalAlpha *= .18; g.fillStyle = PAD.grain; g.fillRect(-side / 2, top, side, tall); g.restore();
      g.fillStyle = gradient(g.createLinearGradient(-side / 2, top, side * .42, top + side * .6), [[0, '#fffbd854'], [.32, '#fffbea12'], [.42, '#ffffff2b'], [.45, '#ffffff0a'], [1, '#0c11152b']]);
      g.fillRect(-side / 2, top, side, tall);
      g.strokeStyle = '#27241fa6'; g.lineWidth = 4; g.strokeRect(-side / 2, top, side, tall);
      g.restore();
      const base = top + tall;
      text(g, c.caption || '', 0, base + (c.h / 2 - base) / 2 + 4, c.captionSize || 87, { color: COLOR.ink, font2: PEN, weight: 700, outline: COLOR.ink, thickness: .028, max: side - 10 });
    },
    document(g, c, t) {
      paper(g, c, c.color || COLOR.white);
      const x0 = -c.w / 2 + 60, max = c.w - 120;
      const size = c.lineSize || 50, step = c.step || size * 1.75, y0 = -c.h / 2 + 260;
      const lines = (c.lines || []).map(textLine);
      if (!prints.has(c)) prints.set(c, typewrite(c, lines, size, step));
      lines.forEach((l, k) => { const m = (c.marks || []).find(m => m.line === k); if (m) markText(g, x0, y0 + k * step, Math.min(max, width(g, l.text, l.size || size, { font2: l.font2 || MONO, weight: 700 })), l.size || size, t, m); });
      g.drawImage(prints.get(c), -c.w / 2, -c.h / 2);
    },
    clipping(g, c) {
      paper(g, c, c.color || COLOR.newspaper);
      const max = c.w - 90, top = -c.h / 2;
      text(g, (c.newspaper || '').toUpperCase(), 0, top + 70, 40, { color: COLOR.ink, outline: false, font2: SERIF, weight: 700, max });
      g.fillStyle = COLOR.ink; g.fillRect(-max / 2, top + 110, max, 5); g.fillRect(-max / 2, top + 122, max, 2);
      const size = c.headlineSize || 78, lines = wrapText(g, c.headline || '', size, SERIF, 900, max);
      lines.forEach((l, k) => text(g, l, 0, top + 200 + k * size * 1.1, size, { color: COLOR.ink, outline: false, font2: SERIF, max }));
      let y = top + 200 + lines.length * size * 1.1 + 10;
      if (c.when) { text(g, c.when, 0, y, 40, { color: COLOR.gray, outline: false, font2: SERIF, weight: 400 }); y += 60; }
      const colW = (max - 30) / 2;
      for (let col = 0; col < 2; col++) for (let k = 0; y + k * 34 < c.h / 2 - 50; k++) {
        const w = colW * (k % 5 === 4 ? .55 : .9 + .1 * rnd(k + col * 40));
        g.fillStyle = 'rgba(29,26,22,.28)'; g.fillRect(-max / 2 + col * (colW + 30), y + k * 34, w, 12);
      }
    },
    terminal(g, c, t) {
      paper(g, c, c.color || COLOR.paper);
      let y = -c.h / 2 + 85;
      if (c.title) { text(g, c.title, 0, y, c.titleSize || 80, { color: COLOR.ink, outline: false, font2: c.titleFont || SANS, weight: c.titleFont === MONO ? 700 : 900, max: c.w - 80 }); y += 75; }
      if (c.sub) { text(g, c.sub, 0, y, 50, { color: COLOR.gray, outline: false, weight: 700 }); y += 55; }
      const tx = -c.w / 2 + 45, tw = c.w - 90, top = y, background = c.h / 2 - (c.footer ? 130 : 45);
      box(g, tx, top, tw, background - top, 14, { background: COLOR.screen });
      const size = c.lineSize || 46, step = size * 1.4;
      let remaining = c.typeAt === undefined ? Infinity : Math.max(0, (t - c.typeAt) * (c.speed || 32));
      (c.lines || []).map(textLine).forEach((l, k) => {
        const ly = top + 55 + k * step; if (ly > background - 20) return;
        const alert = c.alert && c.alert.line === k && t >= c.alert.at;
        if (alert) { g.fillStyle = `rgba(216,30,30,${.5 * ease.out(enter(t, c.alert.at, .3))})`; g.fillRect(tx + 8, ly - step / 2 + 2, tw - 16, step - 4); }
        const s = remaining >= l.text.length ? l.text : l.text.slice(0, Math.floor(remaining)); remaining = Math.max(0, remaining - l.text.length);
        if (s) text(g, s, tx + 30, ly, size, { color: alert ? '#ffb0b0' : l.color || (k === 0 ? COLOR.green : '#c9d1d9'), outline: false, font2: MONO, weight: 700, align: 'left', max: tw - 60 });
      });
      if (c.footer) text(g, c.footer, 0, c.h / 2 - 68, 56, { color: COLOR.ink, outline: false, weight: 800, max: c.w - 80 });
    },
    icon(g, c, t, K) {
      paper(g, c, c.color || COLOR.paper);
      const img = c.iconSrc && K.IMG[c.iconSrc];
      if (img && img.complete) g.drawImage(img, -150, -c.h / 2 + 70, 300, 300);
      if (c.value) text(g, c.value, 0, c.h / 2 - 200, c.valueSize || 150, { color: COLOR.red, outline: false, max: c.w - 60 });
      if (c.sub) text(g, c.sub, 0, c.h / 2 - 85, 56, { color: COLOR.ink, outline: false, weight: 700, max: c.w - 60 });
    },
    record(g, c) {
      paper(g, c, COLOR.white);
      const x0 = -c.w / 2 + 50, max = c.w - 100;
      text(g, c.title || '', x0, -c.h / 2 + 70, 64, { color: COLOR.ink, outline: false, align: 'left', max });
      g.fillStyle = COLOR.red; g.fillRect(-c.w / 2, -c.h / 2 + 122, c.w, 4);
      (c.fields || []).forEach(([label, value], k) => {
        const y = -c.h / 2 + 200 + k * 110;
        g.fillStyle = 'rgba(47,129,247,.25)'; g.fillRect(-c.w / 2, y + 42, c.w, 3);
        text(g, label, x0, y - 8, 40, { color: COLOR.gray, outline: false, weight: 700, align: 'left' });
        text(g, value, x0 + 230, y - 6, 52, { color: COLOR.ink, outline: false, weight: 800, align: 'left', max: max - 230 });
      });
    },
  };

  function postit(g, x, y, date, t) {
    const q = ease.back(enter(t, date.at, .35)); if (q <= 0) return;
    g.save(); g.translate(x, y); g.scale(q, q);
    paper(g, date, '#ffdf63', 300, 166);
    g.fillStyle = '#ad7b101a'; g.fillRect(-149, -81, 298, 30);
    text(g, date.text, 0, 9, 103, { color: COLOR.ink, font2: PEN, weight: 700, outline: COLOR.ink, thickness: .022, max: 266 }); g.restore();
  }

  const prints = new WeakMap();
  function wear(g, amount) {
    const { width, height } = g.canvas, img = g.getImageData(0, 0, width, height);
    const dry = noise(64, 984);
    for (let i = 3; i < img.data.length; i += 4) {
      if (!img.data[i]) continue;
      const x = (i - 3) / 4 % width, y = Math.floor(i / 4 / width);
      const v = dry(x / 7, y / 7) + .5 * dry(x / 2, y / 2) + rnd(i) * .58;
      img.data[i] *= 1 - amount * clamp((v - .42) * 2.1);
    }
    g.putImageData(img, 0, 0);
    return g.canvas;
  }

  function print(c, k) {
    const size = k.size || 78, h = size * 1.68, color = k.color || '#bc1716';
    const w = Math.min(c.w - 48 - 2 * Math.abs(k.x || 0), width(surface(1), k.text, size) + 100);
    const g = surface(w, h), negative = c.type === 'photo';
    box(g, 5, 5, w - 10, h - 10, 6, { background: negative ? color : null, border: color, thickness: 9 });
    box(g, 15, 15, w - 30, h - 30, 2, { border: negative ? '#f9efdb' : color, thickness: 3 });
    text(g, k.text, w / 2, h / 2 + 3, size, { color: negative ? '#fff9eb' : color, outline: false, max: w - 55 });
    return wear(g, .94);
  }

  function stamp(g, c, k, t) {
    const q = enter(t, k.at, .18); if (q <= 0) return;
    if (!prints.has(k)) prints.set(k, print(c, k));
    const ink = prints.get(k), s = lerp(1.9, 1, easeIn(q));
    g.save(); g.translate(k.x || 0, k.y === undefined ? -c.h * .1 : k.y); g.scale(s, s); g.globalAlpha *= clamp(q * 1.5);
    g.drawImage(ink, -ink.width / 2, -ink.height / 2); g.restore();
  }

  function circle(g, o, t) {
    const p = ease.inOut(enter(t, o.at, o.dur || .6)); if (p <= 0) return;
    g.save(); g.strokeStyle = 'rgba(224,27,27,.9)'; g.lineWidth = o.thickness || 9; g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    const laps = 1.12, n = 80;
    for (let k = 0; k <= n * p; k++) {
      const s = k / n * laps, a = -2.3 + s * Math.PI * 2, r = 1 + .05 * Math.sin(3 * a + 1.3) + .06 * s;
      const x = o.x + Math.cos(a) * o.rx * r, y = o.y + Math.sin(a) * o.ry * r;
      k ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke(); g.restore();
  }

  function tag(g, c, e, t) {
    const q = ease.back(enter(t, e.at, .3)); if (q <= 0) return;
    const size = e.size || 56, w = width(g, e.text, size) + 90;
    g.save(); g.translate(e.x || 0, e.y === undefined ? -c.h / 2 + (c.h > 800 ? 110 : -70) : e.y); g.scale(q, q);
    paper(g, e, e.color || '#ab1614', w, size * 1.62);
    text(g, e.text, 0, 3, size, { outline: false }); g.restore();
  }

  function build(cfg) {
    const [TW, TH] = cfg.screen || [1080, 1920];
    const cards = cfg.cards.map((c, i) => {
      let [w, h] = c.size || CARD_SIZES[c.type] || [700, 600];
      if (c.ratio) { h = c.height || 900; w = Math.round((h - 240) * c.ratio + 80); }   // whole picture, no crop
      return Object.assign({ w, h, pinDx: 0, angle: 0, seed: 17 + i * 71, iconSrc: c.icon ? iconSrc(c.icon, c.iconColor) : null }, c);
    });
    const BY_ID = Object.fromEntries(cards.map(c => [c.id, c]));
    const finale = cfg.finale, THREAD_GAP = .12, THREAD_DUR = .32, FINALE_DARKEN = .35;
    if (finale && (!BY_ID[finale.target] || BY_ID[finale.target].pin === false || !Number.isFinite(finale.t) || !Number.isFinite(finale.dur) || finale.dur <= 0)) throw new Error('Finale: give a target that has a pin, a finite time and a positive duration.');
    const X = cfg.columns || [620, 1660];
    cards.forEach((c, i) => {
      if (c.pos) { [c.x, c.y] = c.pos; return; }
      const prev = cards[i - 1], same = cards[i - 2];
      let y = prev ? prev.y + (cfg.rowStep || 300) : c.h / 2 + 220;
      if (same) y = Math.max(y, same.y + same.h / 2 + (same.marginBottom || 0) + c.h / 2 + (cfg.gap || 240));
      c.x = X[i % X.length] + (rnd(i + 11) - .5) * 140; c.y = y;
    });
    const pin = c => [c.x + c.pinDx, c.y - c.h / 2 + 24 + (c.pinDy || 0)];

    const bounds = cards.reduce((b, c) => [Math.min(b[0], c.x - c.w / 2 - 80), Math.min(b[1], c.y - c.h / 2 - 170), Math.max(b[2], c.x + c.w / 2 + 80), Math.max(b[3], c.y + c.h / 2 + (c.marginBottom || 0) + 80)], [Infinity, Infinity, -Infinity, -Infinity]);
    let [bx0, by0, bx1, by1] = bounds;
    const target = finale && BY_ID[finale.target];
    const cx = target ? target.x : (bx0 + bx1) / 2, cy = target ? target.y : (by0 + by1) / 2;
    let BW = target ? 2 * Math.max(cx - bx0, bx1 - cx) : bx1 - bx0, BH = target ? 2 * Math.max(cy - by0, by1 - cy) : by1 - by0;
    if (BW / BH < TW / TH) BW = BH * TW / TH; else BH = BW * TH / TW;
    const BOX = [cx - BW / 2, cy - BH / 2, BW, BH], FRAME = 60;
    const WALL_MARGIN = .065, margin = cfg.wall ? BW * WALL_MARGIN : 0;
    const footer = cfg.fullScreen ? 0 : cfg.overviewFooter || 0;
    const overviewZoom = cfg.fullScreen ? Math.max(TW / (BW + 2 * margin), TH / (BH + 2 * margin * TH / TW)) : TW / (BW + 2 * FRAME + 60) * (1 - footer / TH);
    const OVERVIEW = { x: cx, y: cy + footer / (2 * overviewZoom), z: overviewZoom };
    const FOCUS_Y = cfg.focusY || 620;
    const stateOf = (id, p = {}) => {
      if (id === 'overview') return OVERVIEW;
      const c = BY_ID[id]; if (!c) { console.warn('card does not exist', id); return OVERVIEW; }
      const z = (c.zoom || 1) * (p.zoom || 1) * (cfg.zoomBase || 1);
      return { x: c.x + (c.focusDx || 0) + (p.dx || 0), y: c.y + (c.focusDy || 0) + (p.dy || 0) + ((TH / 2) - FOCUS_Y) / z, z };
    };

    const THREADS = [], KEYS = [{ t0: -1e9, t1: -1e9, dest: stateOf(cfg.start || 'overview'), id: cfg.start || 'overview' }];
    for (const p of cfg.steps || []) {
      const prev = KEYS[KEYS.length - 1], id = p.overview ? 'overview' : p.focus;
      const dur = p.dur || (p.thread ? 1.2 : p.overview ? 1.6 : .8) * (cfg.pace || 1), t0 = Math.max(p.t - dur, prev.t1);
      const ch = { t0, t1: p.t, dest: stateOf(id, p), id, punch: p.punch };
      if (p.thread && prev.id !== 'overview') { ch.thread = { from: prev.id, to: id, t0, t1: p.t }; THREADS.push(ch.thread); }
      KEYS.push(ch);
    }
    if (cfg.scratchCard) for (const c of cards) {
      if (c.reveal !== undefined) continue;
      const ch = KEYS.find(k => k.id === c.id);
      c.reveal = !ch ? null : ch.t1 < 0 ? .05 : ch.t0 + (ch.t1 - ch.t0) * .35;
    }
    for (const c of cards) for (const x of [c.date, ...(c.tags || [])]) if (x && x.at <= 0) x.at = -1;
    for (const c of cards) if (c.enter <= 0) c.enter = -1;   // already on the board when the film opens
    if (cfg.popIn) for (const c of cards) {
      const ch = KEYS.find(k => k.id === c.id);
      if (c.enter === undefined && ch && ch.t1 > 0) c.enter = ch.t0 + (ch.t1 - ch.t0) * .35;
    }
    for (const f of cfg.threads || []) THREADS.push({ from: f.from, to: f.to, t0: f.t, t1: f.t + (f.dur || .9) });
    if (finale) {
      const linked = new Set(THREADS.filter(f => f.t1 <= finale.t && (f.from === finale.target || f.to === finale.target)).map(f => f.from === finale.target ? f.to : f.from));
      const missing = cards.filter(c => c.id !== finale.target && c.pin !== false && !linked.has(c.id));
      const interval = Math.min(THREAD_GAP, finale.dur / Math.max(1, missing.length));
      const dur = Math.min(THREAD_DUR, finale.dur - Math.max(0, missing.length - 1) * interval);
      THREADS.push(...missing.map((c, i) => ({ from: c.id, to: finale.target, t0: finale.t + i * interval, t1: finale.t + i * interval + dur })));
    }
    for (const f of THREADS) {
      const [x0, y0] = pin(BY_ID[f.from]), [x1, y1] = pin(BY_ID[f.to]);
      const dx = Math.abs(x1 - x0), weight = dx * .064, curve = 1.1;
      f.a = [x0, y0]; f.b = [x1, y1]; f.len = Math.hypot(dx, y1 - y0);
      f.point = s => [lerp(x0, x1, s), lerp(y0, y1, s) + weight * (Math.cosh(curve) - Math.cosh((2 * s - 1) * curve)) / (Math.cosh(curve) - 1)];
      f.lines = threadPaths(f, 1);
    }
    THREADS.sort((a, b) => a.t1 - b.t1);
    const progress = (f, t) => ease.inOut((t - f.t0) / (f.t1 - f.t0 || 1));

    function scriptedCamera(t) {
      let k = KEYS.length - 1; while (k > 0 && t < KEYS[k].t0) k--;
      const ch = KEYS[k], from = KEYS[Math.max(0, k - 1)].dest, dest = ch.dest;
      if (k === 0 || t >= ch.t1) {
        const s = t - ch.t1, punch = ch.punch ? (typeof ch.punch === 'number' ? ch.punch : .07) * (s < .06 ? s / .06 : Math.exp(-(s - .06) / .14)) : 0;
        return { ...dest, z: dest.z * (1 + punch), id: ch.id };
      }
      const u = ease.inOut((t - ch.t0) / (ch.t1 - ch.t0)), z = Math.exp(lerp(Math.log(from.z), Math.log(dest.z), u));
      if (ch.thread) {
        const [px, py] = ch.thread.point(u), [ax, ay] = ch.thread.a, [bx, by] = ch.thread.b;
        return { x: px + lerp(from.x - ax, dest.x - bx, u), y: py + lerp(from.y - ay, dest.y - by, u), z: z * (1 - .16 * Math.sin(Math.PI * u)), id: u < .5 ? KEYS[k - 1].id : ch.id };
      }
      const far = from.z > .9 && dest.z > .9 && (from.x !== dest.x || from.y !== dest.y) ? 1 - .2 * Math.sin(Math.PI * u) : 1;
      return { x: lerp(from.x, dest.x, u), y: lerp(from.y, dest.y, u), z: z * far, id: u < .5 ? KEYS[k - 1].id : ch.id };
    }

    function camera(t) {
      if (!finale || t < finale.t) return scriptedCamera(t);
      const f = finale.closeUp;
      if (f && t >= f.t) {
        const v = ease.inOut((t - f.t) / (f.dur || .6)), z = (target.zoom || 1) * (f.zoom || 1) * (cfg.zoomBase || 1);
        return { x: target.x, y: lerp(target.y, target.y + ((TH / 2) - FOCUS_Y) / z, v), z: Math.exp(lerp(Math.log(OVERVIEW.z), Math.log(z), v)), id: finale.target };
      }
      const from = scriptedCamera(finale.t), u = ease.inOut((t - finale.t) / finale.dur);
      return { x: lerp(from.x, target.x, u), y: lerp(from.y, target.y, u), z: Math.exp(lerp(Math.log(from.z), Math.log(OVERVIEW.z), u)), id: finale.target };
    }

    function threadPaths(f, p) {
      const line = new Path2D(), shadow = new Path2D(), twist = new Path2D(), fuzz = new Path2D();
      const steps = 48, end = Math.ceil(steps * p);
      for (let k = 0; k <= end; k++) {
        const u = Math.min(p, k / steps), [x, y] = f.point(u), height = 3 + 10 * Math.sin(Math.PI * u);
        line.lineTo(x, y); shadow.lineTo(x + height * .54, y + height);
      }
      const n = Math.ceil(f.len / 6.5);
      for (let k = 0; k < n * p - 1; k++) {
        const [x, y] = f.point(k / n), [x1, y1] = f.point((k + 1) / n);
        const dx = (x1 - x) * .6, dy = (y1 - y) * .6;
        twist.moveTo(x - dy, y + dx); twist.quadraticCurveTo(x + dx, y + dy, x1 + dy, y1 - dx);
        if (k % 3) continue;
        const r = (k % 2 ? 1 : -1) * (1.1 + .66 * rnd(k));
        fuzz.moveTo(x, y); fuzz.lineTo(x1 + dy * r, y1 - dx * r);
      }
      return { line, shadow, twist, fuzz };
    }

    function drawThread(g, f, p) {
      const { line, shadow, twist, fuzz } = p === 1 ? f.lines : threadPaths(f, p);
      g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
      const strokePath = (curve, color, thick) => { g.strokeStyle = color; g.lineWidth = thick; g.stroke(curve); };
      strokePath(shadow, '#18070220', 16); strokePath(shadow, '#18070226', 11); strokePath(shadow, '#18070239', 7);
      strokePath(line, '#64080a', 10); strokePath(fuzz, '#b9211cbc', 1);
      g.translate(-.6, -1); strokePath(line, COLOR.thread, 8);
      g.translate(-.65, -1.1); strokePath(line, '#eb4639', 3.6);
      g.translate(1.25, 2.1); strokePath(twist, '#48030c85', 2.2);
      g.translate(-.6, -1); strokePath(twist, '#ffb6997a', 1.2);
      g.restore();
    }

    function glow(g, f, s0, s1) {
      g.save(); g.lineCap = 'round'; g.strokeStyle = '#ff8a7e'; g.lineWidth = 24; g.shadowColor = '#ff2a2a'; g.shadowBlur = 60;
      g.beginPath(); for (let k = 0; k <= 16; k++) { const [x, y] = f.point(lerp(clamp(s0), clamp(s1), k / 16)); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.restore();
    }

    function lit(g, f) {
      g.save(); g.lineCap = 'round'; g.strokeStyle = '#ff4a3a'; g.lineWidth = 11; g.shadowColor = '#ff2a2a'; g.shadowBlur = 28;
      g.beginPath(); for (let k = 0; k <= 48; k++) { const [x, y] = f.point(k / 48); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.restore();
    }

    const SCRATCH_TIME = .55;
    function zigzag(c) {
      const w = c.w, h = c.h, lines = 6, pts = [];
      for (let i = 0; i < lines; i++) {
        const y = -h / 2 + (i + .5) * h / lines, forward = i % 2 === 0;
        pts.push([forward ? -w / 2 - 30 : w / 2 + 30, y + (rnd(c.seed + i) - .5) * 40]);
        pts.push([forward ? w / 2 + 30 : -w / 2 - 30, y + h / lines * .5 + (rnd(c.seed + i + .5) - .5) * 40]);
      }
      return pts;
    }
    function foil(c) {
      const w = c.w, h = c.h, m = surface(w + 80, h + 80);
      m.translate(w / 2 + 40, h / 2 + 40);
      m.fillStyle = gradient(m.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2), [[0, '#7d7c78'], [.3, '#c9c8c2'], [.48, '#efeee8'], [.56, '#a9a8a2'], [.8, '#d6d5cf'], [1, '#6f6e6a']]);
      m.fillRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8);
      m.globalAlpha = .45; m.fillStyle = PAD.grain; m.fillRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8); m.globalAlpha = 1;
      m.strokeStyle = '#ffffff30'; m.lineWidth = 2;
      for (let k = 0; k < 14; k++) { const x = -w / 2 + rnd(c.seed + k * 3.1) * w; m.beginPath(); m.moveTo(x, -h / 2); m.lineTo(x + 60, h / 2); m.stroke(); }
      return m;
    }
    function scratch(g, c, t) {
      const p = clamp((t - c.reveal) / SCRATCH_TIME), w = c.w, h = c.h;
      if (p === 0 && c.foilReady) { g.save(); g.shadowColor = '#0006'; g.shadowBlur = 8; g.shadowOffsetY = 3; g.drawImage(c.foilReady, -w / 2 - 40, -h / 2 - 40); g.restore(); return; }
      const m = foil(c);
      if (p > 0) {
        const pts = zigzag(c), seg = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])), total = seg.reduce((s, l) => s + l, 0);
        let remaining = ease.inOut(p) * total;
        m.globalCompositeOperation = 'destination-out'; m.strokeStyle = '#000'; m.lineCap = 'round'; m.lineJoin = 'round'; m.lineWidth = h / 4.2;
        m.beginPath(); m.moveTo(...pts[0]);
        for (let i = 1; i < pts.length && remaining > 0; i++) {
          const u = Math.min(1, remaining / seg[i - 1]); m.lineTo(lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)); remaining -= seg[i - 1];
        }
        m.stroke(); m.globalCompositeOperation = 'source-over';
      }
      if (c.type === 'sticker' && cutouts.has(c)) { m.globalCompositeOperation = 'destination-in'; m.drawImage(cutouts.get(c), -w / 2 - 40, -h / 2 - 40); }
      if (p === 0 && (c.type !== 'sticker' || cutouts.has(c))) c.foilReady = m.canvas;
      g.save(); g.shadowColor = '#0006'; g.shadowBlur = 8; g.shadowOffsetY = 3; g.drawImage(m.canvas, -w / 2 - 40, -h / 2 - 40); g.restore();
    }

    function drawCard(g, c, t, K) {
      let s = 1, alpha = 1;
      if (c.enter !== undefined) { const q = enter(t, c.enter, .45); if (q <= 0) return; s = lerp(1.12, 1, ease.out(q)); alpha = clamp(q * 4); }
      for (const k of c.stamps || []) { const d = t - k.at - .18; if (d > 0 && d < .25) s *= 1 - .025 * Math.sin(Math.PI * d / .25); }
      const anchor = -c.h / 2 + 24;
      g.save(); g.translate(c.x + c.pinDx, c.y + anchor); g.rotate(c.angle * Math.PI / 180); g.scale(s, s); g.translate(-c.pinDx, -anchor); g.globalAlpha = alpha;
      TYPES[c.type](g, c, t, K);
      if (c.draw) { g.save(); c.draw(g, t, c, HELPERS); g.restore(); }
      if (c.reveal != null && t < c.reveal + SCRATCH_TIME) { scratch(g, c, t); g.restore(); return; }
      for (const o of c.circles || []) circle(g, o, t);
      for (const k of c.stamps || []) stamp(g, c, k, t);
      if (c.date) postit(g, c.date.side === 'right' ? c.w / 2 - 70 : -c.w / 2 + 70, -c.h / 2 + (c.h > 800 ? 90 : -41), c.date, t);
      for (const e of c.tags || []) tag(g, c, e, t);
      g.restore();
    }

    const HELPERS = { paper, clamp, lerp, ease, enter, text, width, box, SANS, MONO, SERIF, COLOR, rnd, silhouette, magnifier, pushpin, wrapText };

    function lighting(near) {
      const g = surface(TW, TH), y = near ? FOCUS_Y - 100 : TH * .43;
      if (cfg.fullScreen) {
        g.fillStyle = gradient(g.createRadialGradient(TW * .435, y, 180, TW / 2, TH / 2, Math.max(TW, TH) * .755), [[0, '#ffcf7c12'], [.6, '#19140f16'], [1, '#100e184d']]);
        g.fillRect(0, 0, TW, TH);
        return g.canvas;
      }
      const light = g.createRadialGradient(374, y, 55, 475, y + 90, near ? 1110 : 1380);
      g.fillStyle = gradient(light, [[0, '#ffbd5714'], [.23, '#ed9f390d'], [.46, near ? '#25170f38' : '#32190724'], [.68, near ? '#0d0c1299' : '#100e163b'], [.88, near ? '#060912dc' : '#070c195a'], [1, near ? '#040710f2' : '#03061382']]);
      g.fillRect(0, 0, TW, TH);
      if (near) {
        g.fillStyle = gradient(g.createLinearGradient(0, FOCUS_Y + 365, 0, FOCUS_Y + 795), [[0, '#0a080500'], [1, '#06070c93']]);
        g.fillRect(0, 0, TW, TH);
      }
      const img = g.getImageData(0, 0, TW, TH);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = rnd(i + .17) - .5, a = img.data[i + 3], grain = Math.abs(v) * 12;
        for (let j = i; j < i + 3; j++) img.data[j] = (img.data[j] * a + (v > 0 ? 255 : 0) * grain) / (a + grain);
        img.data[i + 3] = a + grain;
      }
      g.putImageData(img, 0, 0);
      return g.canvas;
    }

    let general, detail, periphery;
    function depth(g, near) {
      const start = FOCUS_Y + 420, strip = TH - start;
      if (!near || strip <= 0 || g.canvas.width !== TW || g.canvas.height !== TH) return;
      if (!periphery) {
        periphery = surface(TW / 5, strip / 5);
        periphery.fillStyle = gradient(periphery.createLinearGradient(0, 0, 0, 65), [[0, '#0000'], [1, '#000']]);
      }
      const { width, height } = periphery.canvas;
      periphery.globalCompositeOperation = 'copy';
      periphery.drawImage(g.canvas, 0, start, TW, strip, 0, 0, width, height);
      periphery.globalCompositeOperation = 'destination-in'; periphery.fillRect(0, 0, width, height);
      g.save(); g.globalAlpha = near * .8; g.drawImage(periphery.canvas, 0, start, TW, strip); g.restore();
    }

    function frame(g) {
      const [x, y, w, h] = BOX;
      g.fillStyle = '#412616'; g.fillRect(x - FRAME, y - FRAME, w + 2 * FRAME, h + 2 * FRAME);
      for (const [d, color, thick] of [[56, '#845538', 8], [47, '#2a180d', 7], [39, '#754728', 5], [13, '#916341', 6], [5, '#201008', 10]]) {
        g.strokeStyle = color; g.lineWidth = thick; g.strokeRect(x - d, y - d, w + 2 * d, h + 2 * d);
      }
      g.fillStyle = PAD.cork; g.fillRect(x, y, w, h);
      for (const [d, alpha] of [[16, .17], [8, .22], [3, .44]]) {
        g.strokeStyle = `rgba(25,12,4,${alpha})`; g.lineWidth = d; g.strokeRect(x + d / 2, y + d / 2, w - d, h - d);
      }
    }

    let wood;
    function wall(g, cam) {
      const PANEL = 180, TEXTURE_HEIGHT = 1024, SEED = 734;
      if (!wood) {
        const m = surface(PANEL, TEXTURE_HEIGHT);
        m.fillStyle = gradient(m.createLinearGradient(0, 0, PANEL, 0), [[0, '#28221f'], [.05, '#645044'], [.13, '#4c3d34'], [.85, '#413a34'], [1, '#201c1b']]);
        m.fillRect(0, 0, PANEL, TEXTURE_HEIGHT);
        for (let i = 0; i < 460; i++) {
          const x = rnd(SEED + i) * PANEL, y = rnd(SEED + i + .3) * TEXTURE_HEIGHT;
          m.strokeStyle = i % 2 ? '#bca08119' : '#110d0a29'; m.lineWidth = 1;
          m.beginPath(); m.moveTo(x, y); m.bezierCurveTo(x + 5, y + 35, x - 3, y + 70, x + 1, y + 110); m.stroke();
        }
        wood = g.createPattern(m.canvas, 'repeat');
      }
      const x = cam.x - (TW / 2) / cam.z, y = cam.y - (TH / 2) / cam.z, w = TW / cam.z, h = TH / cam.z;
      g.fillStyle = wood; g.fillRect(x, y, w, h);
      g.save(); g.translate(cx, BOX[1] - margin); g.scale(1, 2.1);
      g.fillStyle = gradient(g.createRadialGradient(0, 0, 10, 0, BW * .35, BW * .9), [[0, '#ffe3a080'], [.25, '#e4b56845'], [.6, '#b18b4315'], [1, '#0000']]);
      g.fillRect(x - cx, (y - BOX[1] + margin) / 2.1, w, h / 2.1); g.restore();
      g.save(); g.shadowColor = '#080605c0'; g.shadowBlur = 65; g.shadowOffsetX = 22; g.shadowOffsetY = 55;
      g.fillStyle = '#20150f'; g.fillRect(BOX[0] - FRAME, BOX[1] - FRAME, BW + FRAME * 2, BH + FRAME * 2); g.restore();
    }

    function spotlight(g, t) {
      if (!finale || t <= finale.t) return;
      const u = ease.out((t - finale.t) / Math.min(.6, finale.dur)), radius = Math.max(target.w, target.h) * .85;
      g.save(); g.globalAlpha = u;
      g.fillStyle = gradient(g.createRadialGradient(target.x, target.y, radius * .45, target.x, target.y, radius * 1.5), [[0, '#ffe3aa19'], [.35, '#0000'], [1, `rgba(0,0,0,${FINALE_DARKEN})`]]);
      g.fillRect(...BOX); g.restore();
    }

    function scene(g, t, K) {
      patterns(g, cfg.cork !== 'light');
      const cam = camera(t), near = clamp((cam.z - OVERVIEW.z) / (1 - OVERVIEW.z));
      g.fillStyle = '#120d0a'; g.fillRect(0, 0, TW, TH);
      g.save(); g.translate((TW / 2), (TH / 2)); g.scale(cam.z, cam.z); g.translate(-cam.x, -cam.y);
      if (cfg.wall) wall(g, cam);
      if (!cfg.wall && cam.z < .5) {
        g.save(); g.globalAlpha = clamp((.5 - cam.z) / .15); g.shadowColor = '#000b'; g.shadowBlur = 36; g.shadowOffsetX = 12; g.shadowOffsetY = 26;
        g.fillStyle = '#150f0c'; g.fillRect(BOX[0] - FRAME, BOX[1] - FRAME, BOX[2] + 2 * FRAME, BOX[3] + 2 * FRAME); g.restore();
      }
      frame(g);
      const drawCards = () => {
        for (const c of cards) {
          const outside = Math.abs(c.x - cam.x) > (TW / 2) / cam.z + c.w / 2 + 240 || Math.abs(c.y - cam.y) > (TH / 2) / cam.z + c.h / 2 + 240 + (c.marginBottom || 0);
          if (!outside || c.draw) drawCard(g, c, t, K);
        }
      };
      if (cfg.threadsBehind === false) drawCards();
      const r = cfg.recap, pulses = new Map();
      THREADS.forEach((f, i) => {
        const p = progress(f, t); if (p <= 0) return;
        const outsideX = Math.abs((f.a[0] + f.b[0]) / 2 - cam.x) > (TW / 2) / cam.z + Math.abs(f.a[0] - f.b[0]) / 2 + 80;
        const outsideY = Math.abs((f.a[1] + f.b[1]) / 2 - cam.y) > (TH / 2) / cam.z + Math.abs(f.a[1] - f.b[1]) / 2 + f.len * .07 + 80;
        if (outsideX || outsideY) return;
        drawThread(g, f, p);
        if (finale && t >= finale.t && p >= 1 && (f.from === finale.target || f.to === finale.target)) lit(g, f);
        if (p >= 1 && t < f.t1 + .25) pulses.set(f.to, 1 + .35 * Math.sin(Math.PI * clamp((t - f.t1) / .25)));
        if (r) { const step = r.dur / THREADS.length, s = (t - r.t - i * step) / step; if (s > 0 && s < 1.3) glow(g, f, s - .3, s); if (s >= 1) lit(g, f); }
      });
      if (cfg.threadsBehind !== false) drawCards();
      for (const c of cards) {
        if (c.pin === false) continue;
        const [x, y] = pin(c), q = c.enter === undefined ? 1 : enter(t, c.enter, .45);
        if (!q) continue;
        g.save(); g.globalAlpha = clamp(q * 4);
        pushpin(g, x, y, pulses.get(c.id) || lerp(1.12, 1, ease.out(q))); g.restore();
      }
      if (cfg.after) { g.save(); cfg.after(g, t, HELPERS, BY_ID); g.restore(); }
      spotlight(g, t);
      g.restore();
      depth(g, near);
      if (near < 1) {
        g.save(); g.globalAlpha = 1 - near; g.drawImage(general ||= lighting(false), 0, 0); g.restore();
      }
      if (near > 0) {
        g.save(); g.globalAlpha = near; g.drawImage(detail ||= lighting(true), 0, 0); g.restore();
      }
    }

    const rests = KEYS.slice(1).map((c, k) => [c.t1, KEYS[k + 2]?.t0 ?? Infinity, c.id]);
    window.MARKS = rests.map(([arrives, leaves]) => Math.max(arrives, Math.min(arrives + 1.2, leaves - .05)));
    window.WARNINGS = rests.filter(([arrives, leaves]) => leaves - arrives < .35).map(([arrives, leaves, id]) => 'The camera rests for only ' + (leaves - arrives).toFixed(1) + ' s on "' + id + '" (' + arrives.toFixed(1) + ' s). Merge steps or lower dur.');
    const preload = [...new Set(cards.flatMap(c => [c.iconSrc, c.src, c.logo]).filter(Boolean))];
    return { scene, camera, preload, card: id => BY_ID[id], OVERVIEW, BOX };
  }

  window.BOARD = { build, COLOR, SERIF, CARD_SIZES, silhouette, magnifier, pushpin };
})();
