(function () {
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, u) => a + (b - a) * u;
  const ease = {
    out: u => 1 - Math.pow(1 - clamp(u), 3),
    inOut: u => { u = clamp(u); return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; },
    back: u => { u = clamp(u); return 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2); },
  };
  const SANS = '"Inter","Helvetica Neue",Helvetica,Arial,sans-serif';
  const MONO = 'Consolas,"Cascadia Mono","Courier New",monospace';

  const enter = (t, t0, dur = .35) => clamp((t - t0) / dur);
  const windowFade = (t, begin, end, fade = .25) => end === undefined ? clamp((t - begin) / fade) : Math.min(clamp((t - begin) / fade), clamp((end - t) / fade));

  function text(g, s, x, y, size, o = {}) {
    g.save();
    g.font = `${o.weight || 900} ${size}px ${o.font2 || SANS}`;
    g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'middle';
    if (o.max) { const w = g.measureText(s).width; if (w > o.max) { size *= o.max / w; g.font = `${o.weight || 900} ${size}px ${o.font2 || SANS}`; } }
    if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = size * .45; g.fillStyle = o.glow; g.fillText(s, x, y); g.shadowBlur = 0; }
    if (o.outline !== false) { g.lineJoin = 'round'; g.lineWidth = size * (o.thickness || .16); g.strokeStyle = o.outline || '#000'; g.strokeText(s, x, y); }
    g.fillStyle = o.color || '#fff'; g.fillText(s, x, y);
    g.restore();
    return size;
  }

  function width(g, s, size, o = {}) {
    g.save(); g.font = `${o.weight || 900} ${size}px ${o.font2 || SANS}`; const w = g.measureText(s).width; g.restore(); return w;
  }

  function box(g, x, y, w, h, r, o = {}) {
    g.save();
    if (o.shadow) { g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 40; g.shadowOffsetY = 14; }
    g.beginPath(); g.roundRect(x, y, w, h, r);
    if (o.background) { g.fillStyle = o.background; g.fill(); }
    g.shadowColor = 'transparent';
    if (o.border) { g.lineWidth = o.thickness || 4; g.strokeStyle = o.border; g.stroke(); }
    g.restore();
  }

  const fmt = (n, decimals = 0) => n.toLocaleString((window.FILM && window.FILM.locale) || document.documentElement.lang || 'en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

  window.SCENE_KIT = { clamp, lerp, ease, SANS, MONO, enter, windowFade, text, width, box, fmt };
})();
