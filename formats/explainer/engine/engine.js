(() => {
  const W = 1920, H = 1080, MS = 1000;
  const clamp01 = x => Math.min(1, Math.max(0, x));
  const normalize = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
  function at(word, n = 1, offset = 0) {
    if (!Number.isInteger(n) || n < 1) throw new RangeError('Invalid occurrence number');
    const target = normalize(word);
    const item = window.WORDS.filter(x => normalize(x.w ?? x.p) === target)[n - 1];
    if (!target || !item) throw new Error('Word not found: ' + word + ' (' + n + ')');
    if (!Number.isFinite(item.i) || !Number.isFinite(item.f) || item.i < 0 || item.f < item.i || !Number.isFinite(offset))
      throw new Error('Invalid time at ' + word);
    return item.i + offset;
  }

  function plan(scenes) {
    if (scenes[0]?.[0] !== 0) throw new Error('The first scene must start at zero');
    const list = scenes.map(([start, paint], k) => {
      if (!Number.isFinite(start) || (k && start <= scenes[k - 1][0]))
        throw new Error(Number.isFinite(start) ? 'Scenes out of order at ' + start.toFixed(2) + ' s: scene ' + (k + 1) + ' starts before scene ' + k + ' (' + scenes[k - 1][0].toFixed(2) + ' s). Check the occurrence passed to at().' : 'Scene ' + (k + 1) + ' has no time');
      if (typeof paint !== 'function') throw new TypeError('Scene without a draw function at ' + start);
      return { start, paint };
    });
    return t => list.findLast(c => c.start <= t);
  }

  const noise = i => {
    const value = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return value - Math.floor(value);
  };

  function background(g, t) {
    g.fillStyle = '#06070a';
    g.fillRect(0, 0, W, H);
    g.save();
    g.translate(W / 2, H / 2);
    for (const [step, alpha] of [[200, .022], [100, .04]]) {
      g.strokeStyle = 'rgba(255,255,255,' + alpha + ')';
      g.beginPath();
      for (let x = -1000; x <= 1000; x += step) {
        g.moveTo(x, -560); g.lineTo(x, 560);
      }
      for (let y = -600; y <= 600; y += step) {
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
      g.arc(2000 * noise(i * 3 + 1) - 1000, 1120 * noise(i * 3 + 2) - 560,
        1.2 + 1.4 * noise(i * 3 + 3), 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }

  function finish(g) {
    const side = 160;
    const screen = document.createElement('canvas');
    screen.width = screen.height = side;
    const c = screen.getContext('2d'), pixels = c.createImageData(side, side);
    for (let i = 0; i < pixels.data.length; i += 4) {
      pixels.data.fill(noise(i) * 255, i, i + 3);
      pixels.data[i + 3] = 255;
    }
    c.putImageData(pixels, 0, 0);
    const grain = g.createPattern(screen, 'repeat');
    const vignette = g.createRadialGradient(960, 500, 440, 960, 500, 1160);
    vignette.addColorStop(0, 'transparent');
    vignette.addColorStop(1, '#0009');
    return t => {
      g.save();
      g.fillStyle = vignette;
      g.fillRect(0, 0, W, H);
      g.translate(Math.floor(t * 130) % side, Math.floor(t * 90) % side);
      g.globalAlpha = .055;
      g.globalCompositeOperation = 'overlay';
      g.fillStyle = grain;
      g.fillRect(-side, -side, W + side, H + side);
      g.restore();
    };
  }

  function onceEvent(el, type) {
    return new Promise((resolve, reject) => {
      const controller = new AbortController();
      const end = fn => () => { controller.abort(); fn(); };
      el.addEventListener(type, end(resolve), {signal: controller.signal});
      el.addEventListener('error', end(() => reject(new Error('Media failed: ' + el.src))), {signal: controller.signal});
    });
  }

  const SENTENCE_END = /[.!?…]$/, BREAK = /[.,!?:;…]$/;
  function captionBlocks(words, max = 34) {
    const blocks = [];
    let current = [];
    words.forEach((p, k) => {
      const w = p.w ?? p.p, next = words[k + 1];
      current.push({ w, i: p.i, f: p.f });
      const letters = current.reduce((n, x) => n + x.w.length + 1, 0);
      if (!next || SENTENCE_END.test(w) || next.i - p.f > .35 || (BREAK.test(w) && letters > max * .4) || letters + (next.w ?? next.p).length > max) {
        blocks.push({ words: current, start: current[0].i, end: next ? Math.min(next.i, p.f + .5) : p.f + .5 });
        current = [];
      }
    });
    return blocks;
  }

  function captioner(words, { y = 985, size = 50, color = '#f0ece8', highlight = '#ffd27a' } = {}) {
    const blocks = captionBlocks(words);
    return (g, t) => {
      const block = blocks.findLast(b => b.start <= t);
      if (!block || t > block.end) return;
      g.save();
      g.font = '600 ' + size + 'px Inter,"Helvetica Neue",Arial,sans-serif';
      g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * .2; g.strokeStyle = '#050608';
      const space = g.measureText(' ').width, widths = block.words.map(p => g.measureText(p.w).width);
      let x = W / 2 - (widths.reduce((a, b) => a + b, 0) + space * (widths.length - 1)) / 2;
      const spoken = block.words.findLastIndex(p => p.i <= t);
      block.words.forEach((p, k) => {
        g.strokeText(p.w, x, y);
        g.fillStyle = k === spoken ? highlight : color;
        g.fillText(p.w, x, y);
        x += widths[k] + space;
      });
      g.restore();
    };
  }

  const NS = 'http://www.w3.org/2000/svg';
  function createWater(stage, strength) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.setAttribute('aria-hidden', 'true');
    svg.style.position = 'absolute';
    svg.innerHTML = '<filter id="water" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".006 .011" numOctaves="2" seed="7" result="n"/><feOffset in="n" result="n2"/><feDisplacementMap in="SourceGraphic" in2="n2" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter>';
    document.body.append(svg);
    stage.style.filter = 'url(#water)';
    const [shift, wave] = [svg.querySelector('feOffset'), svg.querySelector('feDisplacementMap')];
    return t => {
      wave.setAttribute('scale', strength * (.75 + .25 * Math.sin(t * 2.2)));
      shift.setAttribute('dy', (t * 45) % 160);
      shift.setAttribute('dx', Math.sin(t * 1.1) * 45);
    };
  }

  async function film({audio, scenes, images = {}, videos = {}, effects = [], caption = false, water = 0, flat = false}) {
    const scene = plan(scenes);
    const stage = document.createElement('canvas');
    stage.width = W; stage.height = H; stage.id = 'stage';
    stage.setAttribute('aria-label', document.title);
    const sound = new Audio();
    sound.controls = true;
    sound.hidden = true;
    sound.preload = 'auto';
    sound.setAttribute('aria-label', 'Narration and film position');
    document.body.append(stage, sound);
    const g = stage.getContext('2d', {alpha:false}), finishFrame = finish(g);
    const drawCaptions = caption && captioner(window.WORDS, caption === true ? {} : caption);
    const ripple = water && createWater(stage, water === true ? 9 : water);
    const loadImage = async ([id, src]) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      return [id, img];
    };
    const clipes = Object.entries(videos).map(([id, {src, start, end, clipStart = 0}]) => {
      if (!(end > start && start >= 0 && clipStart >= 0)) throw new Error('Invalid range in ' + id);
      const video = document.createElement('video');
      video.muted = true; video.preload = 'auto';
      const ready = onceEvent(video, 'loadeddata');
      video.src = src;
      return {id, video, ready, start, end, clipStart};
    });
    const ready = onceEvent(sound, 'loadedmetadata');
    sound.src = audio;
    const [pairs] = await Promise.all([
      Promise.all(Object.entries(images).map(loadImage)), ready,
      ...clipes.map(c => c.ready),
      document.fonts.load('40px "DM Mono"'), document.fonts.load('italic 180px "Instrument Serif"'),
      document.fonts.load('180px "Instrument Serif"'), document.fonts.load('700 180px "Poppins Cartoon"')
    ]);
    const media = Object.fromEntries([...pairs, ...clipes.map(c => [c.id, c.video])]);
    const total = sound.duration;
    if (!Number.isFinite(total) || scenes.at(-1)[0] >= total) throw new Error('The audio is shorter than the scene plan');
    for (const c of clipes) {
      if (c.end - c.start + c.clipStart > c.video.duration) throw new Error('Clip too short: ' + c.id);
    }
    let exporting = false;
    function render(t) {
      const { start, paint } = scene(t);
      if (flat) { g.fillStyle = flat === true ? '#ffffff' : flat; g.fillRect(0, 0, W, H); } else background(g, t);
      g.save();
      paint(g, t - start, media, t);
      g.restore();
      if (!flat) finishFrame(t);
      for (const effect of effects) effect(g, t);
      if (drawCaptions) drawCaptions(g, t);
      if (ripple) ripple(t);
    }
    async function drawFrame(t) {
      await Promise.all(clipes.map(async ({video, start, end, clipStart}) => {
        if (t < start || t >= end) return;
        const target = t - start + clipStart;
        if (!video.seeking && video.currentTime === target) return;
        const ready = onceEvent(video, 'seeked');
        video.currentTime = target;
        await ready;
      }));
      render(t);
    }
    const ms = Number(new URLSearchParams(location.search).get('t'));
    if (!Number.isFinite(ms)) throw new Error('Invalid time');
    sound.currentTime = Math.min(total, Math.max(0, ms / MS));
    await drawFrame(sound.currentTime);
    sound.hidden = false;
    const error = e => {
      sound.pause();
      const notice = document.createElement('output');
      notice.id = 'error-preview';
      notice.setAttribute('role','alert');
      notice.textContent = String(e);
      document.body.append(notice);
    };
    let busy = false;
    async function update() {
      if (exporting || busy) return;
      busy = true;
      try {
        do {
          const t = sound.currentTime;
          await drawFrame(t);
          if (t === sound.currentTime || !sound.paused) break;
        } while (!exporting);
      } finally { busy = false; }
    }
    const updatePreview = () => update().catch(error);
    function loop() {
      if (exporting) return;
      if (!sound.paused) updatePreview();
      requestAnimationFrame(loop);
    }
    sound.onseeked = sound.onpause = updatePreview;
    addEventListener('keydown', e => {
      if (exporting || e.target === sound || e.code !== 'Space') return;
      e.preventDefault();
      if (sound.paused) sound.play().catch(error);
      else sound.pause();
    });
    requestAnimationFrame(loop);
    window.MARKS = scenes.flatMap(([start], k) => {
      const lasts = (scenes[k + 1]?.[0] ?? total) - start;
      return (lasts > 3 ? [.35, .88] : [.85]).map(p => start + lasts * p);
    });
    window.__filmTotal = () => Math.round(total * MS);
    window.__filmExportMode = () => {
      exporting = true;
      sound.pause();
      document.body.classList.add('exporting');
    };
    const paintFrame = () => new Promise(resolve => requestAnimationFrame(resolve));
    window.__filmSeek = async instant => {
      if (!Number.isFinite(instant)) throw new TypeError('Invalid time');
      while (busy) await paintFrame();
      await drawFrame(Math.min(total, Math.max(0, instant / MS)));
      await paintFrame(); await paintFrame();
    };
  }
  window.at = at;
  window.Explainer = { film, plan, clamp01, noise, captionBlocks, W, H };
})();