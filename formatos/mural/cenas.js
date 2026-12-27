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

  const entra = (t, t0, dur = .35) => clamp((t - t0) / dur);
  const janela = (t, ini, fim, fade = .25) => fim === undefined ? clamp((t - ini) / fade) : Math.min(clamp((t - ini) / fade), clamp((fim - t) / fade));

  function texto(g, s, x, y, size, o = {}) {
    g.save();
    g.font = `${o.peso || 900} ${size}px ${o.fonte || SANS}`;
    g.textAlign = o.alinhar || 'center'; g.textBaseline = o.base || 'middle';
    if (o.max) { const w = g.measureText(s).width; if (w > o.max) { size *= o.max / w; g.font = `${o.peso || 900} ${size}px ${o.fonte || SANS}`; } }
    if (o.brilho) { g.shadowColor = o.brilho; g.shadowBlur = size * .45; g.fillStyle = o.brilho; g.fillText(s, x, y); g.shadowBlur = 0; }
    if (o.contorno !== false) { g.lineJoin = 'round'; g.lineWidth = size * (o.grossura || .16); g.strokeStyle = o.contorno || '#000'; g.strokeText(s, x, y); }
    g.fillStyle = o.cor || '#fff'; g.fillText(s, x, y);
    g.restore();
    return size;
  }

  function largura(g, s, size, o = {}) {
    g.save(); g.font = `${o.peso || 900} ${size}px ${o.fonte || SANS}`; const w = g.measureText(s).width; g.restore(); return w;
  }

  function caixa(g, x, y, w, h, r, o = {}) {
    g.save();
    if (o.sombra) { g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 40; g.shadowOffsetY = 14; }
    g.beginPath(); g.roundRect(x, y, w, h, r);
    if (o.fundo) { g.fillStyle = o.fundo; g.fill(); }
    g.shadowColor = 'transparent';
    if (o.borda) { g.lineWidth = o.grossura || 4; g.strokeStyle = o.borda; g.stroke(); }
    g.restore();
  }

  const fmt = (n, casas = 0) => n.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });

  window.CENAS = { clamp, lerp, ease, SANS, MONO, entra, janela, texto, largura, caixa, fmt };
})();
