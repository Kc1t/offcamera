(() => {
const NS = 'http://www.w3.org/2000/svg';
const W0 = 1920, H0 = 1080;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const sm = (a, b, x) => { const t = seg(x, a, b); return t * t * (3 - 2 * t); };
const hs = (a, b = 0, c = 0) => {
  let h = Math.imul(a | 0, 0x9E3779B1) ^ Math.imul(b | 0, 0x85EBCA6B) ^ Math.imul(c | 0, 0xC2B2AE35);
  h ^= h >>> 16; h = Math.imul(h, 0x85EBCA6B); h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE35); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
const PRESETS = {
  section: { dur: 900 },
  impact: { dur: 380, strength: 1.2, black: .85 },
  subtle: { dur: 640, strength: .55, black: .4 },
};
const states = new WeakMap();
let counterEl = 0, styleOk = false;

function injectStyle() {
  if (styleOk) return;
  styleOk = true;
  const s = document.createElement('style');
  s.textContent = `.glitch-ov{position:absolute;inset:0;pointer-events:none;z-index:2147483000;overflow:hidden;display:none}
.glitch-cv{position:absolute;left:0;top:0;width:100%;height:100%;image-rendering:pixelated}
.glitch-rot{position:absolute;left:50%;top:50%;translate:-50% -50%;display:grid;justify-items:center;gap:.5em;text-align:center;white-space:pre;color:#f1f0e4;text-shadow:0 0 .35em rgba(241,240,228,.5)}
.glitch-rot b{font:600 var(--glitch-fs,42px)/1.1 'Jost',sans-serif;letter-spacing:.22em;text-transform:uppercase}
.glitch-rot span{font:var(--glitch-fs2,22px)/1 'VT323',monospace;letter-spacing:.1em;text-transform:uppercase;opacity:.75}`;
  document.head.appendChild(s);
}

function phase(p, o = {}) {
  const q = clamp(p), dur = o.dur || 900, u = q * dur / 1000, without = Math.floor((o.seed || 1) * 7919);
  const f30 = Math.floor(u * 30), f24 = Math.floor(u * 24), f14 = Math.floor(u * 14), f11 = Math.floor(u * 11);
  const strength = o.strength ?? 1;
  let k = q < .5 ? Math.pow(seg(q, 0, .44), 1.7) : Math.pow(1 - seg(q, .56, .92), 1.8);
  const burst = hs(f14, without, 5) > .7 ? .26 * seg(q, 0, .14) * (1 - seg(q, .86, 1)) : 0;
  const jolt = Math.max(0, 1 - Math.abs(q - .74) / .06);
  k = clamp(k * strength + burst * strength + jolt * jolt * .3 * strength);
  let black = q < .5 ? Math.pow(seg(q, .3, .43), 1.4) : 1 - Math.pow(seg(q, .57, .8), .9);
  if (black > 0 && black < 1 && hs(f30, without, 9) > .78) black *= .55;
  black *= o.black ?? 1;
  const blue = !!o.blue && q > .45 && q < .55 && Math.abs(q - .5) > .012;
  return { q, u, k, black, blue, cover: black > .96, side: q < .5 ? 'before' : 'after', f30, f24, f14, f11, without };
}

function slabs(f, w, h) {
  const n = f.k > .75 ? 3 : f.k > .4 ? 2 : f.k > .12 ? 1 : 0, out = [];
  for (let i = 0; i < n; i++) {
    const kk = Math.floor(f.u * 9) + i * 13;
    const hh = (.03 + hs(kk, f.without, 42) * .13) * h, y0 = hs(kk, f.without, 41) * (h - hh);
    const off = (hs(kk, f.without, 43) - .5) * 2 * (.03 + .1 * f.k) * w;
    out.push({ y0, hh, off });
  }
  return out;
}

function map(f, w, h, ls) {
  const dx = new Float32Array(h), k = f.k, qh = h / 240, bandY = ((f.without * .0137 + f.u * 1.7) % 1) * h;
  let max = 0;
  for (let y = 0; y < h; y++) {
    const line = Math.floor(y / qh), blk = Math.floor(y / (h / 18));
    let j = (hs(line, f.f30, f.without) - .5) * (.001 + .0065 * k) * w;
    j += sm(.03 * h, 0, Math.abs(y - bandY)) * (hs(line, f.f30 + 99, f.without) - .5) * (.008 + .035 * k) * w;
    if (hs(f.f14, blk, f.without + 3) > .985 - k * .15) j += k * (hs(line, f.f30 + 7, f.without) - .5) * .14 * w;
    if (y > h * .975) j += (hs(line, f.f30 + 3, f.without) - .2) * .04 * w * (.3 + .7 * k);
    dx[y] = j;
  }
  for (const l of ls) {
    const mid = l.y0 + l.hh / 2;
    for (let y = Math.floor(l.y0); y < Math.min(h, l.y0 + l.hh); y++) dx[y] += l.off * (1 - .25 * Math.abs(y - mid) / (l.hh / 2)) + (hs(Math.floor(y / qh), f.f30 + 5, f.without) - .5) * 10;
  }
  for (let y = 0; y < h; y++) max = Math.max(max, Math.abs(dx[y]));
  const S = Math.max(4, max * 2 + 2), px = new Uint8ClampedArray(h * 4);
  for (let y = 0; y < h; y++) {
    px[y * 4] = Math.round(255 * (dx[y] / S + .5));
    px[y * 4 + 1] = 128; px[y * 4 + 2] = 128; px[y * 4 + 3] = 255;
  }
  return { px, S };
}

function makeSvg(id, w, h) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;overflow:hidden;pointer-events:none';
  const cab = i => `<filter id="${i}" x="0" y="0" width="1" height="1" filterUnits="objectBoundingBox" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
<feImage id="${i}-map" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/>
<feDisplacementMap id="${i}-dp" in="SourceGraphic" in2="map" scale="0" xChannelSelector="R" yChannelSelector="B" result="d"/>`;
  svg.innerHTML = `<defs>${cab(id)}
<feColorMatrix id="${id}-m1" in="d" type="matrix" values="0 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0" result="rest"/>
<feColorMatrix id="${id}-m2" in="d" type="matrix" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="rc"/>
<feOffset id="${id}-or" in="rc" dx="0" dy="0" result="r"/>
<feComposite in="rest" in2="r" operator="arithmetic" k1="0" k2="1" k3="1" k4="0"/>
</filter>${cab(id + '-s')}</filter></defs>`;
  document.body.appendChild(svg);
  return svg;
}

function stateOf(el) {
  let st = states.get(el);
  if (st) return st;
  injectStyle();
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  const id = 'glitch-' + (++counterEl);
  const w = el.offsetWidth || W0, h = el.offsetHeight || H0;
  const svg = makeSvg(id, w, h);
  const root = document.createElement('div'); root.className = 'glitch-ov';
  const cv = document.createElement('canvas'); cv.className = 'glitch-cv';
  const rot = document.createElement('div'); rot.className = 'glitch-rot'; rot.innerHTML = '<b></b><span></span>';
  root.append(cv, rot); el.appendChild(root);
  const mk = () => { const c = document.createElement('canvas'); return { c, g: c.getContext('2d') }; };
  const $ = n => svg.querySelector('#' + n);
  st = { id, svg, w: 0, h: 0, root, cv, g: cv.getContext('2d'), rot, mapCanvas: mk(), spk: mk(), gry: mk(), fullSize: { url: '', mapEl: $(id + '-map'), dp: $(id + '-dp'), or: $(id + '-or'), m1: $(id + '-m1'), m2: $(id + '-m2') }, simple: { url: '', mapEl: $(id + '-s-map'), dp: $(id + '-s-dp') } };
  states.set(el, st);
  return st;
}

function resizeAll(st, w, h) {
  st.w = w; st.h = h;
  st.cv.width = Math.ceil(w / 2); st.cv.height = Math.ceil(h / 2);
  st.mapCanvas.c.width = 1; st.mapCanvas.c.height = h;
  for (const r of [st.spk, st.gry]) { r.c.width = Math.ceil(w / 4); r.c.height = Math.ceil(h / 4); r.img = r.g.createImageData(r.c.width, r.c.height); }
  for (const v of [st.fullSize, st.simple]) { v.mapEl.setAttribute('width', w); v.mapEl.setAttribute('height', h); v.url = ''; }
  st.rot.style.setProperty('--glitch-fs', (42 * w / W0).toFixed(1) + 'px');
  st.rot.style.setProperty('--glitch-fs2', (22 * w / W0).toFixed(1) + 'px');
}

function drizzle(st, seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  const a = st.spk.img.data, b = st.gry.img.data;
  for (let i = 0; i < a.length; i += 4) {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    const v = s & 255, hi = v > 127;
    a[i] = a[i + 1] = a[i + 2] = hi ? 255 : 0; a[i + 3] = hi ? v - 127 : 127 - v;
    b[i] = b[i + 1] = b[i + 2] = v; b[i + 3] = 255;
  }
  st.spk.g.putImageData(st.spk.img, 0, 0); st.gry.g.putImageData(st.gry.img, 0, 0);
}

function drawOne(st, f, o, ls) {
  const { cv, g, w, h } = st, cw = cv.width, ch = cv.height, sc = cw / w, k = f.k, tr = o.tracking ?? 1;
  g.globalAlpha = 1; g.clearRect(0, 0, cw, ch);
  drizzle(st, f.f30 * 131 + f.without);
  if (k > .01) { g.globalAlpha = clamp(.04 + .34 * k); g.drawImage(st.spk.c, 0, 0, cw, ch); }
  for (const l of ls) {
    const n = 2 + Math.floor(hs(f.f30, f.without, 61) * 3);
    for (let i = 0; i < n; i++) {
      const x0 = hs(f.f30, i, f.without + 62) * .55 * w, ww = (.2 + hs(f.f30, i, f.without + 63) * .5) * w, yy = l.y0 + hs(f.f30, i, f.without + 64) * l.hh * .8, hh = Math.max(3, l.hh * (.06 + hs(f.f30, i, f.without + 65) * .2));
      g.globalAlpha = (.2 + .45 * hs(f.f30, i, f.without + 66)) * k;
      g.drawImage(st.gry.c, x0 / 4, yy / 4, ww / 4, hh / 4, x0 * sc, yy * sc, ww * sc, hh * sc);
    }
  }
  const nb = k > .5 ? 2 : k > .18 ? 1 : 0;
  for (let i = 0; i < nb; i++) {
    const by = (((f.without * .0031 + f.u * (.9 + .5 * i) + i * .37) % 1) * h), bh = (22 + 60 * k) * (.7 + .6 * hs(f.f14, i, f.without + 70));
    g.fillStyle = '#0a0a08'; g.globalAlpha = .38 * k * tr; g.fillRect(0, by * sc, cw, bh * sc);
    for (let y = by; y < by + bh; y += 3) {
      const m = 5 + Math.floor(hs(Math.floor(y), f.f30, f.without + i) * 9);
      for (let d = 0; d < m; d++) {
        const x = hs(Math.floor(y), d, f.f30 + f.without) * w, len = 30 + hs(Math.floor(y), d + 40, f.f30) * 380;
        g.globalAlpha = (.25 + .6 * hs(Math.floor(y), d + 80, f.f30)) * k * tr;
        g.fillStyle = '#e4e2d6'; g.fillRect(x * sc, y * sc, len * sc, Math.max(1, 2.4 * sc));
      }
    }
    g.globalAlpha = .7 * k * tr; g.fillStyle = '#f1f0e4'; g.fillRect(0, (by + bh) * sc, cw, Math.max(1, 2.4 * sc));
  }
  const ap = clamp(k * tr * .5), off = hs(f.f11, f.without, 71) * 9;
  if (ap > .01) {
    g.fillStyle = '#f1f0e4';
    for (let y = off - 9, i = 0; y < h; y += 9, i++) { g.globalAlpha = ap * (.3 + .7 * hs(i, f.f11, f.without)); g.fillRect(0, y * sc, cw, Math.max(1, sc)); }
    g.strokeStyle = '#f1f0e4'; g.lineWidth = Math.max(1, sc);
    const inc = Math.tan(7 * Math.PI / 180) * h, off2 = hs(f.f11, f.without, 72) * 19;
    for (let x = -inc + off2, i = 0; x < w + inc; x += 19, i++) { g.globalAlpha = ap * .7 * (.3 + .7 * hs(i, f.f11, f.without + 1)); g.beginPath(); g.moveTo((x + inc) * sc, 0); g.lineTo(x * sc, ch); g.stroke(); }
  }
  const lim = .0006 + k * .006;
  g.fillStyle = '#f2f2f2';
  for (let r = 0; r < 240; r++) for (let c = 0; c < 7; c++) if (hs(r, f.f24 + c, f.without + 91) > 1 - lim) { g.globalAlpha = .75; g.fillRect(c * cw / 7, r * ch / 240, cw / 7, Math.max(1, ch / 240)); }
  if (f.black > .005) {
    g.globalAlpha = f.blue ? Math.min(1, f.black * 1.2) : f.black;
    g.fillStyle = f.blue ? '#07185c' : '#000'; g.fillRect(0, 0, cw, ch);
    if (f.cover || f.black > .85) { g.globalAlpha = .05 + .12 * hs(f.f30, f.without, 95); g.drawImage(st.spk.c, 0, 0, cw, ch); g.globalAlpha = .08 * hs(f.f30, f.without, 96); g.drawImage(st.gry.c, 0, 0, cw, ch); }
  }
  g.globalAlpha = 1;
}

function label(st, f, o) {
  const t = o.label;
  const on = t && f.black >= (o.black ?? 1) * .9;
  st.rot.style.display = on ? 'grid' : 'none';
  if (!on) return;
  st.rot.firstChild.textContent = t;
  st.rot.lastChild.textContent = o.sub || '';
  st.rot.style.opacity = (sm(.9, 1, f.black) * (hs(f.f30, f.without, 99) > .9 ? .5 : 1)).toFixed(3);
}

function clean(el) {
  const st = states.get(el);
  if (!st) return;
  if (el.style.filter.includes(st.id)) el.style.filter = '';
  el.style.translate = ''; el.style.rotate = ''; el.style.scale = '';
  st.root.style.display = 'none';
}

function render(el, p, options = {}) {
  const o = { ...(PRESETS[options.preset] || {}), ...options };
  if (!(p > 0 && p < 1)) { clean(el); return null; }
  const st = stateOf(el), w = el.offsetWidth || W0, h = el.offsetHeight || H0;
  if (st.w !== w || st.h !== h) resizeAll(st, w, h);
  const f = phase(p, o), ls = slabs(f, w, h), m = map(f, w, h, ls), k = f.k;
  const c = (.6 + 9 * Math.pow(k, 1.3)) * (.75 + .5 * hs(f.f30, f.without, 21)) * (o.chromatic ?? 1);
  if (k < .02 && f.black < .005) {
    if (el.style.filter.includes(st.id)) el.style.filter = '';
  } else {
    const v = c > 1.4 ? st.fullSize : st.simple, id = c > 1.4 ? st.id : st.id + '-s';
    const im = st.mapCanvas.g.createImageData(1, h); im.data.set(m.px); st.mapCanvas.g.putImageData(im, 0, 0);
    const url = st.mapCanvas.c.toDataURL('image/png');
    if (url !== v.url) { v.url = url; v.mapEl.setAttribute('href', url); }
    v.dp.setAttribute('scale', m.S.toFixed(2));
    if (v === st.fullSize) {
      const L = (1 + (hs(f.f30, f.without, 22) - .5) * .3 * k).toFixed(3);
      v.or.setAttribute('dx', (c * 1.7).toFixed(2));
      v.m1.setAttribute('values', `0 0 0 0 0 0 ${L} 0 0 0 0 0 ${L} 0 0 0 0 0 1 0`);
      v.m2.setAttribute('values', `${L} 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0`);
    }
    el.style.filter = `url(#${id})`;
  }
  const tx = (hs(f.f30, f.without, 31) - .5) * 2 * k * 6, ty = (hs(f.f30, f.without, 32) - .5) * 2 * k * 4, rot = (hs(f.f30, f.without, 33) - .5) * 2 * k * .25;
  el.style.translate = tx.toFixed(2) + 'px ' + ty.toFixed(2) + 'px'; el.style.rotate = rot.toFixed(3) + 'deg'; el.style.scale = (1 + .01 * k).toFixed(4);
  drawOne(st, f, o, ls);
  label(st, f, o);
  st.root.style.display = 'block';
  return f;
}

function prepare(el) {
  const st = stateOf(el), w = el.offsetWidth || W0, h = el.offsetHeight || H0;
  if (st.w !== w || st.h !== h) resizeAll(st, w, h);
  return st;
}

function turnOn(el, cuts, base = {}) {
  prepare(el);
  return t => {
    for (const c of cuts) {
      const o = { ...(PRESETS[c.preset || base.preset] || {}), ...base, ...c }, dur = o.dur || 900;
      const p = (t - (c.at - dur * F.CUT)) / dur;
      if (p > 0 && p < 1) { render(el, p, o); return p; }
    }
    clean(el);
    return -1;
  };
}

const F = { CUT: .5, PRESETS, phase, render, clean, turnOn, prepare, p: (t, cut, dur = 900) => seg(t, cut - dur * .5, cut + dur * .5) };
window.Glitch = F;
})();
