const W = 1920, H = 1080;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const mix = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));
function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  return x => { let u = clamp(x); for (let i = 0; i < 6; i++) { const s = (3 * ax * u + 2 * bx) * u + cx; if (!s) break; u -= (((ax * u + bx) * u + cx) * u - clamp(x)) / s; } return ((ay * u + by) * u + cy) * u; };
}
const easeRise = bezier(.2, .85, .3, 1.05), easeSoft = bezier(.22, 1, .36, 1), easeIn = bezier(.55, 0, .9, .4), easeIO = bezier(.65, 0, .35, 1);
const arrives = p => { const k = 6 * clamp(p); return clamp(1 - Math.exp(-k) * (1 + k)) / (1 - Math.exp(-6) * 7); };
const chroma = (dx, glow = '') => glow || 'drop-shadow(0 0 0 transparent)';
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }
const $ = (sel, root = document) => root.querySelector(sel);

function dotted(el, p) {
  el.style.setProperty('--fill', (clamp(p) * 118).toFixed(1) + '%');
}
function strikeOut(el, p) {
  el.style.setProperty('--strike', (clamp(p) * 100).toFixed(1) + '%');
}
function letters(el) {
  const txt = el.textContent; el.textContent = '';
  return [...txt].map(ch => { const s = document.createElement('span'); s.className = 'ltr'; s.textContent = ch; el.appendChild(s); return s; });
}
function rises(spans, lt, begin, { step = 32, dur = 420, dy = 46, spike = 0, glow = 'drop-shadow(0 4px 18px rgba(0,0,0,.5))', leaves = null } = {}) {
  spans.forEach((sp, j) => {
    const p = easeRise(seg(lt, begin + j * step, begin + j * step + dur));
    let o = clamp(p * 1.3), y = (1 - p) * dy, b = (1 - p) * 5, c = 0.5 + (1 - p) * 4 + spike;
    if (leaves) { const q = easeIn(seg(lt, leaves + j * 14, leaves + j * 14 + 260)); o *= 1 - q; y -= q * 40; b += q * 8; c += q * 6; }
    sp.style.transform = `translate(${((1 - p) * -8).toFixed(1)}px,${y.toFixed(1)}px)`;
    sp.style.opacity = o.toFixed(3);
    sp.style.filter = `blur(${b.toFixed(2)}px) ${chroma(c, glow)}`;
  });
}
function popIn(el, p, { dy = 30, esc = .92, blur = 8, spike = 0, extra = '' } = {}) {
  const q = clamp(p);
  el.style.opacity = clamp(q * 1.4).toFixed(3);
  el.style.transform = `${el.classList.contains('center') ? 'translate(-50%,-50%) ' : ''}${extra} translateY(${((1 - q) * dy).toFixed(1)}px) scale(${mix(esc, 1, q).toFixed(4)})`;
  el.style.filter = `blur(${((1 - q) * blur).toFixed(2)}px) ${chroma(0.4 + (1 - q) * 3 + spike)}`;
}
function some(el, q) {
  if (q <= 0) return;
  el.style.opacity = (parseFloat(el.style.opacity || 1) * (1 - q)).toFixed(3);
  el.style.filter += ` blur(${(q * 10).toFixed(2)}px)`;
}

function buildStage() {
  document.body.insertAdjacentHTML('afterbegin', `
<div id="fit"><div id="stage">
 <canvas id="backdrop" width="1920" height="1080"></canvas>
 <div id="world"><div id="cam"></div></div>
 <div class="grain"></div><div class="vin"></div>
 <svg width="0" height="0" style="position:absolute"><filter id="wave" x="-5%" y="-5%" width="110%" height="110%">
  <feTurbulence type="fractalNoise" baseFrequency="0.006 0.011" numOctaves="2" seed="7" result="n"/>
  <feOffset in="n" id="waveOff" dx="0" dy="0" result="n2"/>
  <feDisplacementMap id="waveDisp" in="SourceGraphic" in2="n2" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter></svg>
</div></div>
<div id="guide"></div>
<div id="hud"><button id="play">⏸ pause</button><input id="scrub" type="range" min="0" step="1" value="0"><span id="t"></span>
 <button id="replay">↺</button><button id="guideBtn">guia: on</button><button id="waveBtn">onda: on</button></div>`);
  const stage = $('#stage');
  const fit = () => { const s = Math.min(innerWidth / W, innerHeight / H); stage.style.transform = `translate(-50%,-50%) scale(${s})`; };
  addEventListener('resize', fit); fit();
  return $('#cam');
}

const mctx = () => $('#backdrop').getContext('2d');
const rndM = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function worldEl(t) {
  const c = mctx(), TAU = Math.PI * 2;
  c.fillStyle = '#06070a'; c.fillRect(0, 0, W, H);
  c.save(); c.translate(W / 2, H / 2);
  [[200, .022], [100, .04]].forEach(([sp, al]) => {
    c.strokeStyle = `rgba(255,255,255,${al})`; c.lineWidth = 1; c.beginPath();
    for (let x = -1000; x <= 1000; x += sp) { c.moveTo(x, -560); c.lineTo(x, 560); }
    for (let y = -600; y <= 600; y += sp) { c.moveTo(-1000, y); c.lineTo(1000, y); }
    c.stroke();
  });
  c.strokeStyle = 'rgba(255,255,255,.17)'; c.lineWidth = 1.5; c.beginPath();
  for (let i = -9; i <= 9; i++) { const bx = i * 120; c.moveTo(bx + 8 * Math.sin(-600 / 90 + t / 500 + i), -600); for (let y = -600; y <= 600; y += 40) c.lineTo(bx + 8 * Math.sin(y / 90 + t / 500 + i), y); }
  for (let j = -5; j <= 5; j++) { const by = j * 120; c.moveTo(-1080, by + 8 * Math.sin(-1080 / 110 + t / 560 + j)); for (let x = -1080; x <= 1080; x += 40) c.lineTo(x, by + 8 * Math.sin(x / 110 + t / 560 + j)); }
  c.stroke();
  c.fillStyle = 'rgba(255,255,255,.16)';
  for (let i = 0; i < 150; i++) { c.beginPath(); c.arc(mix(-1000, 1000, rndM(i * 3 + 1)) + Math.sin(t / 1700 + i) * 8, mix(-560, 560, rndM(i * 3 + 2)) + Math.cos(t / 1400 + i) * 6, mix(1.2, 2.6, rndM(i * 3 + 3)), 0, TAU); c.fill(); }
  c.restore();
}

function film({ total, turns = [], scenes = [], wave = 12, audio = null }) {
  const world = $('#world'), disp = $('#waveDisp'), off = $('#waveOff');
  world.style.filter = 'url(#wave)';
  let waveOn = true;
  const TR = 260;
  const guide = $('#guide');

  function render(tt) {
    const t = clamp(tt, 0, total);
    worldEl(t);
    disp.setAttribute('scale', waveOn ? (wave * (0.75 + 0.25 * Math.sin(t * 0.0022))).toFixed(2) : '0');
    off.setAttribute('dy', ((t * 0.045) % 160).toFixed(1));
    off.setAttribute('dx', (Math.sin(t * 0.0011) * 45).toFixed(1));
    $('.grain').style.backgroundPosition = `${(t * .13) % 120}px ${(t * .09) % 120}px`;
    scenes.forEach(c => {
      const vis = t > c.a - TR && t < c.b + TR;
      c.el.style.display = vis ? 'block' : 'none';
      if (!vis) return;
      const pin = easeSoft(seg(t, c.a - TR, c.a + TR)), pout = easeIn(seg(t, c.b - TR, c.b + TR));
      c.el.style.transform = `translateY(${((1 - pin) * 40 - pout * 40).toFixed(1)}px)`;
      c.el.style.opacity = (clamp(pin * 1.4) * (1 - pout)).toFixed(3);
      c.el.style.filter = `blur(${((1 - pin) * 10 + pout * 10).toFixed(2)}px)`;
      c.render(t - c.a, t, c);
    });
    const fa = turns.find(([a, b]) => t >= a && t < b);
    guide.textContent = fa ? fa[2] : '';
  }

  document.querySelectorAll('#stage .it, #stage .tl, #stage .t, #stage figcaption, #stage .ot, #stage .source, #stage .label').forEach(el => {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { const i = n.textContent.search(/\p{L}/u); if (i < 0) continue; n.textContent = n.textContent.slice(0, i) + n.textContent[i].toUpperCase() + n.textContent.slice(i + 1); break; }
  });
  const scrub = $('#scrub'), tl = $('#t'), playBtn = $('#play');
  scrub.max = total;
  const begin = Number(new URLSearchParams(location.search).get('t') || 0);
  const sound = audio ? new Audio(audio) : null;
  let playing = false, clock = begin, last = null, exporting = false;
  const vids = () => [...document.querySelectorAll('video[data-t0]')];
  function syncVideos(t, exact) {
    const ps = [];
    vids().forEach(v => {
      const scene = v.closest('.scene'), vis = scene && scene.style.display !== 'none';
      const target = (t - Number(v.dataset.t0)) / 1000 * Number(v.dataset.typeSpeed || 1) + Number(v.dataset.begin || 0);
      const inside = vis && target >= 0 && target < (v.duration || 1e9);
      if (!inside) { if (!v.paused) v.pause(); return; }
      if (exact) { v.pause(); v.currentTime = target; ps.push(new Promise(r => v.addEventListener('seeked', r, { once: true }))); return; }
      v.playbackRate = Number(v.dataset.typeSpeed || 1);
      if (Math.abs(v.currentTime - target) > .25) v.currentTime = target;
      if (playing && v.paused) v.play().catch(() => {});
      if (!playing && !v.paused) v.pause();
    });
    return Promise.all(ps);
  }
  function loop(now) {
    if (!exporting) {
      if (playing) {
        if (last != null) clock += now - last;
        if (sound && !sound.paused && sound.readyState >= 3 && Math.abs(sound.currentTime * 1000 - clock) > 250) sound.currentTime = clock / 1000;
        if (clock > total) { clock = 0; if (sound) sound.currentTime = 0; }
      }
      last = now;
      render(clock); syncVideos(clock, false); scrub.value = clock; tl.textContent = `${(clock / 1000).toFixed(2)} / ${(total / 1000).toFixed(2)}s`;
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  const plays = on => { playing = on; playBtn.textContent = playing ? '⏸ pause' : '▶ play'; last = null; if (sound) { sound.currentTime = clock / 1000; on ? sound.play().catch(() => {}) : sound.pause(); } };
  playBtn.textContent = '▶ play';
  scrub.oninput = () => { clock = +scrub.value; plays(false); };
  playBtn.onclick = () => plays(!playing);
  $('#replay').onclick = () => { clock = 0; plays(true); };
  $('#guideBtn').onclick = e => { guide.classList.toggle('off'); e.target.textContent = 'guia: ' + (guide.classList.contains('off') ? 'off' : 'on'); };
  $('#waveBtn').onclick = e => { waveOn = !waveOn; e.target.textContent = 'onda: ' + (waveOn ? 'on' : 'off'); };
  addEventListener('keydown', e => {
    if (e.code === 'Space') { e.preventDefault(); playBtn.onclick(); }
    if (e.code === 'ArrowRight') { clock = Math.min(total, clock + 2000); if (sound) sound.currentTime = clock / 1000; }
    if (e.code === 'ArrowLeft') { clock = Math.max(0, clock - 2000); if (sound) sound.currentTime = clock / 1000; }
    if (e.key === 'g') $('#guideBtn').onclick({ target: $('#guideBtn') });
  });
  window.__filmTotal = () => total;
  window.__filmExportMode = () => { document.body.classList.add('exporting'); playing = false; exporting = true; if (sound) sound.pause(); };
  window.__filmSeek = async ms => { render(ms); await syncVideos(ms, true); render(ms); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); };
}

function corridor(cv, { seed = 1, tone = 0, light = 1, background = .1, port = false, figure = false } = {}) {
  const w = cv.width, h = cv.height, g = cv.getContext('2d'), R = rng(seed);
  const vx = w * (.5 + (R() - .5) * .08), vy = h * .47;
  const fx = w * .16, fy = h * .17;
  const L = [vx - fx, vy - fy], Rr = [vx + fx, vy - fy], Lb = [vx - fx, vy + fy * 1.05], Rb = [vx + fx, vy + fy * 1.05];
  const wall = `hsl(${48 + tone},${42 - tone * .3}%,${46 * light}%)`, wallEdge = `hsl(${46 + tone},${40}%,${30 * light}%)`;
  const poly = (pts, fill) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = fill; g.fill(); };
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  let gr = g.createLinearGradient(0, 0, L[0], 0); gr.addColorStop(0, wall); gr.addColorStop(1, wallEdge);
  poly([[0, 0], L, Lb, [0, h]], gr);
  gr = g.createLinearGradient(w, 0, Rr[0], 0); gr.addColorStop(0, wall); gr.addColorStop(1, wallEdge);
  poly([[w, 0], Rr, Rb, [w, h]], gr);
  gr = g.createLinearGradient(0, 0, 0, L[1]); gr.addColorStop(0, `hsl(${50 + tone},30%,${70 * light}%)`); gr.addColorStop(1, `hsl(${48 + tone},30%,${38 * light}%)`);
  poly([[0, 0], [w, 0], Rr, L], gr);
  gr = g.createLinearGradient(0, h, 0, Lb[1]); gr.addColorStop(0, `hsl(${40 + tone},38%,${30 * light}%)`); gr.addColorStop(1, `hsl(${42 + tone},34%,${18 * light}%)`);
  poly([[0, h], [w, h], Rb, Lb], gr);
  g.save(); g.globalAlpha = .18; g.strokeStyle = '#3d3214'; g.lineWidth = Math.max(1, w / 900);
  for (let i = 1; i < 14; i++) { const k = i / 14; g.beginPath(); g.moveTo(mix(0, L[0], k), 0); g.lineTo(mix(0, L[0], k), h); g.stroke(); g.beginPath(); g.moveTo(mix(w, Rr[0], k), 0); g.lineTo(mix(w, Rr[0], k), h); g.stroke(); }
  g.restore();
  for (let i = 0; i < 6; i++) {
    const k0 = Math.pow(i / 6, 1.6), k1 = Math.pow((i + .45) / 6, 1.6);
    const y0 = mix(0, L[1], k0), y1 = mix(0, L[1], k1), hx0 = mix(w * .5, fx, k0) * .34, hx1 = mix(w * .5, fx, k1) * .34;
    const cx0 = mix(w / 2, vx, k0), cx1 = mix(w / 2, vx, k1);
    g.save(); g.shadowColor = 'rgba(255,250,215,.9)'; g.shadowBlur = w / 40;
    poly([[cx0 - hx0, y0], [cx0 + hx0, y0], [cx1 + hx1, y1], [cx1 - hx1, y1]], `rgba(255,252,228,${(.95 - i * .1) * light})`);
    g.restore();
  }
  poly([L, Rr, Rb, Lb], `hsl(${46 + tone},30%,${(14 + background * 30) * light}%)`);
  if (port) poly([[vx - fx * .22, vy + fy * 1.05], [vx - fx * .22, vy - fy * .5], [vx + fx * .2, vy - fy * .5], [vx + fx * .2, vy + fy * 1.05]], '#0d0a04');
  if (figure) { g.save(); g.fillStyle = '#0a0703'; g.globalAlpha = .9; const s = fy * 1.3, bx = vx + fx * .55;
    g.beginPath(); g.ellipse(bx, vy - s * .55, s * .09, s * .12, 0, 0, 6.3); g.fill();
    g.fillRect(bx - s * .05, vy - s * .45, s * .1, s * 1.1); g.lineWidth = s * .03; g.strokeStyle = '#0a0703';
    g.beginPath(); g.moveTo(bx, vy - s * .35); g.lineTo(bx - s * .4, vy + s * .2); g.moveTo(bx, vy - s * .35); g.lineTo(bx + s * .35, vy + s * .25); g.stroke(); g.restore(); }
  const fog = g.createRadialGradient(vx, vy, 0, vx, vy, w * .2); fog.addColorStop(0, 'rgba(30,24,8,.65)'); fog.addColorStop(1, 'rgba(30,24,8,0)');
  g.fillStyle = fog; g.fillRect(0, 0, w, h);
  const vin = g.createRadialGradient(w / 2, h / 2, h * .3, w / 2, h / 2, w * .75); vin.addColorStop(0, 'rgba(0,0,0,0)'); vin.addColorStop(1, 'rgba(0,0,0,.6)');
  g.fillStyle = vin; g.fillRect(0, 0, w, h);
  const id = g.getImageData(0, 0, w, h), px = id.data, N = rng(seed * 7 + 3);
  for (let i = 0; i < px.length; i += 4) { const n = (N() - .5) * 26; px[i] += n; px[i + 1] += n; px[i + 2] += n * .8; }
  g.putImageData(id, 0, 0);
  return cv;
}
