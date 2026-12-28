(() => {
  const { W, H, clamp01, noise } = window.Explainer;
  const cream = '#f0ece8', accent = '#ff674b', background = '#101216';
  const serif = '"Instrument Serif",Georgia,serif';
  const mono = '"DM Mono",monospace';
  const progress = (t, start = 0, dur = .4) => clamp01((t - start) / dur);
  const easeEnter = (t, start, dur) => 1 - (1 - progress(t, start, dur)) ** 3;
  const smooth = p => p * p * (3 - 2 * p);
  function group(g, x, y, scale, paintFn, alpha = 1) {
    if (alpha <= 0 || scale <= 0) return;
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.globalAlpha *= clamp01(alpha);
    paintFn();
    g.restore();
  }
  function box(g, x, y, w, h, r, color, border, thick = 2) {
    g.beginPath(); g.roundRect(x, y, w, h, r);
    if (color) { g.fillStyle = color; g.fill(); }
    if (border) { g.strokeStyle = border; g.lineWidth = thick; g.stroke(); }
  }
  function label(g, text, x = 960, y = 540, size = 44, color = cream, align = 'center', font2 = mono) {
    g.save();
    g.font = size + 'px ' + font2;
    g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
    g.fillText(text, x, y);
    g.restore();
  }
  function number(g, t, {to, from = 0, dur = .55, decimals = 0, suffix = '', x = 960, y = 540, size = 310, color = cream}) {
    const v = from + (to - from) * easeEnter(t, 0, dur);
    label(g, v.toLocaleString(document.documentElement.lang || 'en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: false }) + suffix, x, y, size, color, 'center', serif);
  }
  function picture(g, media, x, y, w, h, zoom = 1, radius = 24) {
    const iw = media.videoWidth || media.width, ih = media.videoHeight || media.height;
    const k = Math.max(w / iw, h / ih) * zoom;
    g.save();
    box(g, x, y, w, h, radius, background);
    g.clip();
    g.drawImage(media, x + (w - iw * k) / 2, y + (h - ih * k) / 2, iw * k, ih * k);
    g.restore();
    box(g, x, y, w, h, radius, null, '#ffffff42');
  }
  // lines: text, or { text, color }. Enters letter by letter and rests.
  function title(g, t, lines, { x = 960, y = 540, size = 170, color = cream, step = .028, align = 'center', upright = false } = {}) {
    const list = [lines].flat().map(l => typeof l === 'string' ? { text: l } : l), between = size * .98;
    g.save();
    g.font = (upright ? '' : 'italic ') + size + 'px ' + serif;
    g.textBaseline = 'middle'; g.textAlign = 'left'; g.letterSpacing = (-size * .02) + 'px';
    let n = 0;
    list.forEach((line, k) => {
      const start = align === 'center' ? x - g.measureText(line.text).width / 2 : x;
      const base = y + (k - (list.length - 1) / 2) * between;
      [...line.text].forEach((letter, i, all) => {
        const p = easeEnter(t, n++ * step, .32);
        if (!p || letter === ' ') return;
        g.globalAlpha = p; g.fillStyle = line.color || color;
        g.fillText(letter, start + g.measureText(all.slice(0, i).join('')).width, base + (1 - p) * size * .16);
      });
    });
    g.restore();
  }
  // Full-screen photo, or a window with { x, y, w, h }. dark: 0 to 1, for text on top.
  function photo(g, t, media, { x = 0, y = 0, w = W, h = H, dark = .45, focus = [.5, .5], credit, radius = 24, enter = .35, zoom } = {}) {
    const iw = media.videoWidth || media.naturalWidth || media.width, ih = media.videoHeight || media.naturalHeight || media.height;
    const k = Math.max(w / iw, h / ih), full = w === W && h === H;
    g.save();
    g.globalAlpha = enter ? easeEnter(t, 0, enter) : 1;
    g.beginPath(); g.roundRect(x, y, w, h, full ? 0 : radius); g.clip();
    g.save();
    if (zoom) {
      const { to = 1.5, point: [px, py] = [.5, .5], at = 0, dur = .7 } = zoom, z = 1 + (to - 1) * smooth(progress(t, at, dur));
      const cx = x + w * px, cy = y + h * py;
      g.translate(cx, cy); g.scale(z, z); g.translate(-cx, -cy);
    }
    g.drawImage(media, x + (w - iw * k) * focus[0], y + (h - ih * k) * focus[1], iw * k, ih * k);
    g.restore();
    g.globalCompositeOperation = 'saturation'; g.fillStyle = 'hsla(0,0%,50%,.35)'; g.fillRect(x, y, w, h);
    g.globalCompositeOperation = 'source-over';
    const shadow = g.createLinearGradient(0, y, 0, y + h);
    shadow.addColorStop(0, 'rgba(6,7,10,' + dark + ')'); shadow.addColorStop(.45, 'rgba(6,7,10,' + dark * .6 + ')');
    shadow.addColorStop(1, 'rgba(6,7,10,' + Math.min(1, dark + .4) + ')');
    g.fillStyle = shadow; g.fillRect(x, y, w, h);
    if (credit) sign(g, credit, x + w - 20, y + 36);
    g.restore();
    if (!full) box(g, x, y, w, h, radius, null, '#ffffff42');
  }
  function sign(g, text, rightX, y) {
    g.save(); g.font = '26px ' + mono;
    const wide = g.measureText(text).width + 24;
    g.restore();
    box(g, rightX - wide, y - 21, wide, 42, 6, '#090a0ec4');
    label(g, text, rightX - 12, y, 26, cream, 'right');
  }
  // Short text on a plate, readable over any photo. sub is the smaller line.
  function tag(g, t, text, { x = 960, y = 800, size = 60, color = cream, sub } = {}) {
    const p = easeEnter(t, 0, .25);
    if (!p) return;
    g.save(); g.globalAlpha *= p; g.translate(0, (1 - p) * 18);
    for (const [line, cy, body, ink] of [[text, y, size, color], sub && [sub, y + size * 1.55, Math.max(44, size * .68), cream]].filter(Boolean)) {
      g.font = body + 'px ' + mono;
      const wide = g.measureText(line).width + body;
      box(g, x - wide / 2, cy - body * .75, wide, body * 1.5, 10, '#090a0ee8');
      label(g, line, x, cy, body, ink);
    }
    g.restore();
  }
  // Photos side by side. Each item enters at its own time and the others make room.
  function compare(g, t, { items, y = 60, h = 840 }) {
    const gap = 30, usable = W - 2 * gap, weights = items.map((x, k) => k ? easeEnter(t, x.at ?? 0, .4) : 1);
    const sum = weights.reduce((a, b) => a + b, 0), free = usable - gap * (sum - 1);
    let x = gap;
    items.forEach(({ media, name, sub, color, credit, focus, zoom }, k) => {
      const w = free * weights[k] / sum;
      if (w < 2) return;
      g.save(); g.globalAlpha *= weights[k]; g.beginPath(); g.rect(x, y, w, h); g.clip();
      photo(g, 9, media, { x, y, w, h, dark: .05, enter: 0, credit, focus, zoom });
      if (name) tag(g, 9, name, { x: x + w / 2, y: y + h - (sub ? 190 : 100), size: 68, color, sub });
      g.restore();
      x += w + gap * weights[k];
    });
  }
  // Hand-drawn arrow to the point the voice mentions.
  function arrow(g, t, { from, to, curve = .18, color = accent, thick = 9, dur = .45 }) {
    const p = smooth(progress(t, 0, dur));
    if (!p) return;
    const [x0, y0] = from, [x1, y1] = to, cx = (x0 + x1) / 2 - (y1 - y0) * curve, cy = (y0 + y1) / 2 + (x1 - x0) * curve;
    const point = u => [(1 - u) ** 2 * x0 + 2 * u * (1 - u) * cx + u * u * x1, (1 - u) ** 2 * y0 + 2 * u * (1 - u) * cy + u * u * y1];
    g.save(); g.strokeStyle = color; g.lineWidth = thick; g.lineCap = g.lineJoin = 'round';
    g.beginPath(); g.moveTo(x0, y0);
    for (let i = 1; i <= 30; i++) g.lineTo(...point(p * i / 30));
    g.stroke();
    if (p > .85) {
      const [ax, ay] = point(p), [bx, by] = point(p - .06), a = Math.atan2(ay - by, ax - bx), l = thick * 4;
      g.beginPath(); g.moveTo(ax - l * Math.cos(a - .5), ay - l * Math.sin(a - .5)); g.lineTo(ax, ay); g.lineTo(ax - l * Math.cos(a + .5), ay - l * Math.sin(a + .5)); g.stroke();
    }
    g.restore();
  }
  function semi(g, t, {media, name, dur = 3, zoom = 1.07}) {
    const p = easeEnter(t);
    group(g, 960, 550 + (1 - p) * 40, .96 + .04 * p, () => {
      label(g, name, -845, -490, 36, cream, 'left');
      picture(g, media, -850, -455, 1700, 930, 1 + (zoom - 1) * smooth(progress(t, 0, dur)));
    }, .35 + .65 * p);
  }
  function board(g, t, {items, steps, dur = .68}) {
    const width = 740, height = 480, step = width + 56;
    const focus = steps.reduce((x, [when, index]) =>
      x + (index - x) * smooth(progress(t, when, dur)), 0);
    const scale = 1 + .52 * smooth(progress(t, steps[0][0], dur));
    group(g, 960, 510, scale, () => items.forEach(({media, name}, i) => {
      const x = (i - focus) * step;
      picture(g, media, x - width / 2, -height / 2, width, height);
      label(g, name, x, height / 2 + 46, 32);
    }));
  }
  function beforeAfter(g, t, {before, after, interval = .28}) {
    [before, after].forEach((media, i) => {
      const p = easeEnter(t, i * interval);
      group(g, 500 + i * 920, 560 + (1 - p) * 46, 1, () => {
        picture(g, media, -430, -310, 860, 620);
        label(g, i ? 'AFTER' : 'BEFORE', 0, -380, 46);
      }, p);
    });
  }
  function terminal(g, t, {command, name, dur = .9, x = 960, y = 540, width = 1350}) {
    const p = progress(t, 0, dur);
    const letters = [...command];
    const text = letters.slice(0, Math.floor(p * letters.length)).join('');
    const size = Math.min(86, (width - 150) / ((letters.length + 3) * .6));
    group(g, x, y, .96 + easeEnter(t) * .04, () => {
      const left = -width / 2;
      box(g, left, -178, width, 356, 28, '#101317', '#ffffff52');
      for (let i = 0; i < 3; i++) box(g, left + 42 + i * 36, -139, 19, 19, 10, i ? '#696c70' : accent);
      label(g, name, 0, -124, 38, '#c7c4bf');
      box(g, left, -80, width, 2, 0, '#34373c');
      label(g, '$', left + 66, 48, size, '#99e1bd', 'left');
      label(g, text, left + 66 + size * 1.2, 48, size, cream, 'left');
      box(g, left + 66 + size * (.6 * text.length + 1.29), 44 - size * .42, size * .42, size * .85, 1, cream);
    });
  }
  function stamp(g, t, {text, x = 960, y = 540, color = accent, size = 68}) {
    const p = easeEnter(t, 0, .22);
    const w = size * (.6 * text.length + 1);
    group(g, x, y, 1.38 - .38 * p, () => {
      box(g, -w / 2, -size * .8, w, size * 1.6, 8, '#0a0b0ef5', color, 6);
      label(g, text, 0, 3, size, color);
    }, p);
  }
  function timeline(g, t, {milestones, y = 790, width = 1240}) {
    const dx = width / (milestones.length - 1);
    const x = i => (W - width) / 2 + i * dx;
    box(g, x(0), y - 2, width, 4, 2, '#55565a');
    milestones.forEach(([when, name], i) => {
      const p = easeEnter(t, when, .45);
      if (i && p) box(g, x(i - 1), y - 3, dx * p, 6, 3, accent);
      const r = 11 + 8 * p;
      box(g, x(i) - r, y - r, 2 * r, 2 * r, r, p ? accent : background, cream, 3);
      if (p) label(g, name, x(i), y + 80, 52);
    });
  }
  function glitch(g, t, {at, dur = .36, seed = 1}) {
    const q = progress(t, at - dur / 2, dur);
    if (!q || q === 1) return;
    const k = Math.pow(clamp01(Math.min(q, 1 - q) / .44), 1.7);
    const frame = Math.floor(q * dur * 30);
    g.save();
    for (let i = 0; i < 3; i++) {
      const n = frame * 31 + i * 7 + seed * 7919;
      const h = Math.round(H * (.03 + noise(n) * .13));
      const y = Math.floor(noise(n + 1) * (H - h));
      const dx = Math.round((noise(n + 2) - .5) * W * .18 * k);
      g.drawImage(g.canvas, 0, y, W, h, dx, y, W, h);
    }
    g.globalAlpha = clamp01((k - .45) * 2);
    g.fillStyle = '#040506';
    g.fillRect(0, 0, W, H);
    g.restore();
  }
  Object.assign(window.Explainer, { title, photo, tag, compare, arrow, group, box, progress, easeEnter, smooth, label, number,
    semi, board, beforeAfter, terminal, stamp, timeline, glitch, cream, accent, serif });
})();
