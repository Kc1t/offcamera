
(function () {
  const F = window.FILM, FORMAT = F.format || '9:16', V = FORMAT === '16:9', [W, H] = F.size || (V ? [1920, 1080] : [1080, 1920]), FPS = F.fps || 30;
  const cv = document.getElementById('c'), g = cv.getContext('2d');
  cv.width = W; cv.height = H;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, u) => a + (b - a) * u;
  const E = { out: t => 1 - Math.pow(1 - t, 3), inOut: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, back: t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2) };
  const rnd = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const FONT = '"Inter","Helvetica Neue",Helvetica,Arial,sans-serif';
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
  const HERE = document.currentScript ? new URL('.', document.currentScript.src).href : '';
  const map = new Image(); if (!F.scene) map.src = F.map || HERE + 'assets/earth.jpg';
  const TILES = F.scene ? false : F.tiles || false, TILE_DEG = 30, TILE_EDGE = 4, HIRES_START = 40, HIRES_END = 30;
  const TILE = {}, missing = new Set();
  const hires = document.createElement('canvas'), ga = hires.getContext('2d');
  hires.width = W; hires.height = H;
  const POSES = ['explaining', 'doubt', 'fright', 'pride', 'look-at-this', 'shame', 'laughing', 'link', 'shrug', 'celebrating'];
  const MASCOT_SRC = HERE + 'assets/detective/poses/', SIDE_MARGIN = .06, CAPTION_BOTTOM = .77, SINK = .1;
  const USABLE_WIDTH = W * (1 - 2 * SIDE_MARGIN);
  const IMG = {}, ICON = {};
  const loadImage = src => IMG[src] || (IMG[src] = Object.assign(new Image(), { src }));
  const poseFile = (L, name) => (L.src || MASCOT_SRC).replace(/\/?$/, '/') + String(POSES.indexOf(name) + 1).padStart(2, '0') + '-' + name + '.png';
  const DEFAULT_DIRECTIONS = {
    shocked: 'fright', scared: 'fright', urgent: 'fright', tense: 'fright', suspense: 'fright', afraid: 'fright',
    curious: 'doubt', doubtful: 'doubt', thoughtful: 'doubt', intrigued: 'doubt',
    excited: 'celebrating', cheerful: 'celebrating', impressed: 'look-at-this', amazed: 'look-at-this',
    whispering: 'shame', quiet: 'shame', serious: 'shame', confident: 'pride', firm: 'pride', bold: 'pride',
    laughing: 'laughing', direct: 'explaining', documentary: 'explaining', explaining: 'explaining',
    // Portuguese tags
    chocado: 'fright', assustado: 'fright', urgente: 'fright', tenso: 'fright',
    curioso: 'doubt', duvidando: 'doubt', pensativo: 'doubt', intrigado: 'doubt',
    empolgado: 'celebrating', animado: 'celebrating', impressionado: 'look-at-this', 'virando o jogo': 'look-at-this',
    baixinho: 'shame', 'sério': 'shame', 'mais baixo': 'shame', decidido: 'pride', firme: 'pride', 'com peso': 'pride',
    rindo: 'laughing', direto: 'explaining', 'documentário': 'explaining',
  };
  const stripAccents = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function poseForDirection(table, d) {
    const bySpeaker = Object.keys(table).some(k => /^\d+$/.test(k)), m = bySpeaker ? table[d.speaker] || {} : table, tag = stripAccents(d.tag);
    let key = null, pos = Infinity;
    for (const k in m) { const i = tag.indexOf(stripAccents(k)); if (i >= 0 && (i < pos || (i === pos && k.length > key.length))) { key = k; pos = i; } }
    return key && m[key];
  }
  for (const L of F.layers) {
    if (L.type !== 'mascot' || !L.directions) continue;
    const table = L.directions.table || DEFAULT_DIRECTIONS;
    const auto = (window.DIRECTIONS || []).map(d => { const p = poseForDirection(table, d); if (!p) console.warn('direction without a pose', d.tag); return p && [d.t, p]; }).filter(Boolean);
    L.poses = [...auto, ...(L.directions.extras || []), ...(L.poses || [])].sort((a, b) => a[0] - b[0]);
  }
  const SIBLING = { fright: 'doubt', doubt: 'shrug', shrug: 'doubt', shame: 'shrug', explaining: 'look-at-this', 'look-at-this': 'explaining', pride: 'explaining', celebrating: 'laughing', laughing: 'celebrating', link: 'look-at-this' };
  const MAX_REPEAT = 2.5, MAX_STILL = 4;
  function varyPoses(L) {
    const start = L.in, end = L.out ?? F.duration, starts = (window.WORDS || []).map(w => w.i);
    let first = 'explaining'; const milestones = [];
    for (const [t, p] of (L.poses || []).slice().sort((a, b) => a[0] - b[0])) {
      if (t <= start) first = p;
      else if (t < end) { if (milestones.length && t - milestones[milestones.length - 1][0] < .01) milestones.pop(); milestones.push([t, p]); }
    }
    const out = [[start, first]];
    let base = first;
    const fillGaps = to => {
      let [t0, p0] = out[out.length - 1];
      while (to - t0 > MAX_STILL) {
        const c = starts.filter(x => x >= t0 + MAX_REPEAT && x <= Math.min(t0 + MAX_STILL, to - 1)).pop() ?? starts.find(x => x > t0 + MAX_STILL && x < to - 1);
        if (c === undefined) break;
        p0 = p0 === base ? SIBLING[base] || 'explaining' : base; t0 = c; out.push([t0, p0]);
      }
    };
    for (const [t, p] of milestones) {
      fillGaps(t);
      const [t0, p0] = out[out.length - 1];
      base = p;
      if (p !== p0) out.push([t, p]);
      else if (t - t0 > MAX_REPEAT) out.push([t, SIBLING[p] || 'explaining']);
    }
    fillGaps(end);
    return out;
  }
  for (const L of F.layers) if (L.type === 'mascot') L.resolvedPoses = varyPoses(L);
  for (const src of F.preload || []) loadImage(src);
  for (const L of F.layers) {
    if (L.type === 'image' || L.type === 'sticker') loadImage(L.src);
    if (L.type !== 'mascot') continue;
    for (const [, name] of L.poses || []) if (!POSES.includes(name)) console.warn('unknown pose', name);
    for (const name of new Set(L.resolvedPoses.map(p => p[1]))) if (POSES.includes(name)) loadImage(poseFile(L, name));
  }

  
  const LOOP = F.loop === true ? .8 : F.loop || 0;
  let keys = (F.camera || [{ t: 0, lon: 0, lat: 0, span: 360 }]).slice().sort((a, b) => a.t - b.t);
  let C = null;
  function camBase(t) {
    let a = keys[0], b = keys[keys.length - 1];
    for (let i = 0; i < keys.length - 1; i++) if (t >= keys[i].t && t <= keys[i + 1].t) { a = keys[i]; b = keys[i + 1]; break; }
    if (t <= keys[0].t) b = a; if (t >= b.t) a = b;
    const hold = b.hold || 0;                              // b.hold: seconds the move takes (default: whole gap)
    const start = hold ? Math.max(a.t, b.t - hold) : a.t;
    const u = a === b ? 0 : E.inOut(clamp((t - start) / (b.t - start)));
    const r = v => lerp(a[v] ?? 0, b[v] ?? 0, u);
    return { lon: r('lon'), lat: r('lat'), span: Math.exp(lerp(Math.log(a.span), Math.log(b.span), u)), rot: r('rot') };
  }
  if (LOOP) { const q0 = camBase(0); keys = keys.filter(k => k.t <= F.duration - LOOP); keys.push({ t: F.duration, ...q0, hold: LOOP }); }
  const sway = t => [Math.sin(t * .37), Math.sin(t * .29 + 1.3), Math.sin(t * .23 + .5), Math.sin(t * .19)];
  function camAt(t) {
    const b = camBase(t), o = sway(t);
    if (LOOP) { const w = E.inOut(clamp((t - F.duration + LOOP) / LOOP)), o0 = sway(0); o.forEach((v, i) => { o[i] = lerp(v, o0[i], w); }); }
    // the camera never rests: slow drift on top of the keyframes
    return { lon: b.lon + b.span * .006 * o[0], lat: b.lat + b.span * .005 * o[1], span: b.span * (1 + .018 * o[2]), rot: (b.rot + .5 * o[3]) * Math.PI / 180 };
  }
  if (LOOP) for (const L of F.layers.filter(L => L.type === 'badge' && L.in <= .3 && (L.out === undefined || L.out > .3))) F.layers.push({ ...L, in: F.duration - LOOP, out: undefined });
  function P(lon, lat, near = C.lon) {                    // lon/lat -> screen px
    while (lon - near > 180) lon -= 360; while (lon - near < -180) lon += 360;
    const k = W / C.span, x = (lon - C.lon) * k, y = -(lat - C.lat) * k, c = Math.cos(C.rot), s = Math.sin(C.rot);
    return [W / 2 + x * c - y * s, H / 2 + x * s + y * c];
  }
  const DEG = () => W / C.span;                            // px per degree

  const hiresAmount = cam => TILES ? E.inOut(clamp((HIRES_START - cam.span) / (HIRES_START - HIRES_END))) : 0;
  function tilesOnScreen(cam, slack = 1) {
    const k = W / cam.span, c = Math.abs(Math.cos(cam.rot)), s = Math.abs(Math.sin(cam.rot));
    const halfLon = (W / 2 * c + H / 2 * s) / k * slack + .5, halfLat = (W / 2 * s + H / 2 * c) / k * slack + .5, list = [];
    const r0 = clamp(Math.floor((90 - cam.lat - halfLat) / TILE_DEG), 0, 5), r1 = clamp(Math.floor((90 - cam.lat + halfLat) / TILE_DEG), 0, 5);
    const j0 = Math.floor((cam.lon - halfLon + 180) / TILE_DEG), j1 = Math.floor((cam.lon + halfLon + 180) / TILE_DEG);
    for (let r = r0; r <= r1; r++) for (let j = j0; j <= j1; j++) list.push([r, j, `${TILES}r${r}c${((j % 12) + 12) % 12}.jpg`]);
    return list;
  }
  function drawHires() {
    const a = hiresAmount(C); if (a <= 0) return;
    const k = DEG();
    ga.setTransform(1, 0, 0, 1, 0, 0); ga.clearRect(0, 0, W, H);
    ga.translate(W / 2, H / 2); ga.rotate(C.rot); ga.imageSmoothingQuality = 'high';
    for (const [r, j, src] of tilesOnScreen(C)) {
      const im = TILE[src];
      if (!im || !im.naturalWidth) { if (!missing.has(src)) { missing.add(src); console.warn('tile was not preloaded', src); } continue; }
      const x = (j * TILE_DEG - 180 - C.lon) * k, y = (C.lat - 90 + r * TILE_DEG) * k, side = TILE_DEG * k, b = TILE_EDGE * side / (im.naturalWidth - 2 * TILE_EDGE);
      ga.drawImage(im, x - b, y - b, side + 2 * b, side + 2 * b);
    }
    g.save(); g.globalAlpha = a; g.drawImage(hires, 0, 0); g.restore();
  }

  
  const vis = (L, t, fi = .35, fo = .35) => (t < L.in ? 0 : clamp((t - L.in) / fi)) * (L.out === undefined ? 1 : 1 - clamp((t - L.out) / fo));
  function moved(L, t) {                                   // optional L.to = {at, dur, ...numeric props}
    if (!L.to) return L; const u = E.inOut(clamp((t - L.to.at) / (L.to.dur || 1))); const o = Object.assign({}, L);
    for (const k in L.to) if (k !== 'at' && k !== 'dur') o[k] = lerp(L[k], L.to[k], u); return o;
  }
  function curve(L, n = 40) {                              // bent path between two lon/lat points, in screen px
    const a = P(...L.from), b = P(...L.to2 || L.dest), dx = b[0] - a[0], dy = b[1] - a[1], bend = (L.bend ?? .12);
    const mx = (a[0] + b[0]) / 2 - dy * bend, my = (a[1] + b[1]) / 2 + dx * bend, pts = [];
    for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; pts.push([v * v * a[0] + 2 * v * u * mx + u * u * b[0], v * v * a[1] + 2 * v * u * my + u * u * b[1]]); }
    return pts;
  }
  const along = (pts, u) => { const f = clamp(u) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), k = f - i; return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)]; };
  function glowText(txt, x, y, size, o) {
    g.font = `${o.weight || 800} ${size}px ${FONT}`; g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    if (o.glow) { g.shadowColor = o.glow; g.fillStyle = o.glow; for (const b of [size * .9, size * .45, size * .2]) { g.shadowBlur = b; g.fillText(txt, x, y); } }
    g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = size * .18; g.shadowOffsetY = size * .04;
    if (o.outline) { g.strokeStyle = o.outline; g.lineWidth = o.outlineWidth || size * .1; g.strokeText(txt, x, y); g.shadowColor = 'transparent'; }
    g.fillStyle = o.color || '#fff'; g.fillText(txt, x, y); g.shadowBlur = 0; g.shadowOffsetY = 0; g.shadowColor = 'transparent';
  }

  function fitText(txt, size, weight) {
    g.font = `${weight} ${size}px ${FONT}`; return Math.min(size, size * USABLE_WIDTH / g.measureText(txt).width);
  }
  function iconImage(L) {
    const color = L.color || '#ffffff', key = L.name + color;
    if (ICON[key]) return ICON[key];
    const svg = (window.ICONS || {})[L.name];
    if (!svg) { if (window.ICONS) console.warn('unknown icon', L.name); return new Image(); }
    const txt = svg.replace('stroke="currentColor"', `stroke="${color}"`).replace('stroke-width="2"', 'stroke-width="2.2"').replace(' width="24"', ' width="240"').replace(' height="24"', ' height="240"');
    return ICON[key] = Object.assign(new Image(), { src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(txt) });
  }

  
  const DRAW = {
    zone(L0, t, a) {                                       // soft glowing blob: warm water, drought, dust, cold tongue...
      const L = moved(L0, t), k = DEG(), [x, y] = P(L.lon, L.lat), grow = E.out(clamp((t - L.in) / (L.grow || .8)));
      g.save(); g.translate(x, y); g.rotate(C.rot + (L.tilt || 0) * Math.PI / 180); g.globalCompositeOperation = L.blend || 'source-over';
      for (let i = 0; i < 6; i++) {                        // overlapping sub-blobs that breathe, so the edge is organic
        const s = (L.seed || 1) * 10 + i, ox = (rnd(s) - .5) * L.rx * (i ? 1.1 : 0), oy = (rnd(s + 1) - .5) * L.ry * (i ? .7 : 0);
        const w = (L.rx * (i ? .55 + .4 * rnd(s + 2) : 1)) * (1 + .05 * Math.sin(t * 1.1 + s)) * grow, h = (L.ry * (i ? .6 + .4 * rnd(s + 3) : 1)) * (1 + .05 * Math.sin(t * .9 + s * 2));
        g.save(); g.translate(ox * k, oy * k); g.scale(w * k, h * k);
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1), al = (L.alpha ?? .7) * a * (i ? .5 : 1);
        gr.addColorStop(0, rgba(L.color, al)); gr.addColorStop(.55, rgba(L.color, al * .8)); gr.addColorStop(1, rgba(L.color, 0));
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
      }
      g.restore();
    },
    country(L, t, a) {                                     // filled, glowing country shape
      for (const name of [].concat(L.name)) {
        const polys = window.COUNTRIES[name]; if (!polys) { console.warn('unknown country', name); continue; }
        g.beginPath();
        for (const ring of polys) { let ref = C.lon; ring.forEach((p, i) => { ref = p[0] + 360 * Math.round((ref - p[0]) / 360); const [x, y] = P(ref, p[1], ref); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); }
        g.save(); g.shadowColor = L.color; g.shadowBlur = 40 * a; g.fillStyle = rgba(L.color, (L.alpha ?? .55) * a * (.85 + .15 * Math.sin(t * 3))); g.fill();
        g.shadowBlur = 0; g.strokeStyle = rgba(L.edge || '#ffffff', .8 * a); g.lineWidth = 2.5; g.stroke(); g.restore();
      }
    },
    wind(L, t, a) {                                        // streaks that travel along a bent path
      const pts = curve({ from: L.from, dest: L.dest, bend: L.bend }), n = L.count || 14, k = DEG(), spread = (L.spread || 6) * k;
      const A = pts[0], B = pts[pts.length - 1], len = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / len, ny = (B[0] - A[0]) / len;
      g.save(); g.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const off = (rnd(i + (L.seed || 0)) - .5) * 2 * spread, ph = rnd(i * 7 + 3), sp = (L.speed || .22) * (.7 + .6 * rnd(i * 3 + 1)), u0 = (t * sp + ph) % 1, sl = .10 + .12 * rnd(i * 5);
        const fade = Math.sin(Math.PI * u0) * a; g.beginPath();
        for (let j = 0; j <= 10; j++) { const u = u0 + sl * j / 10; if (u > 1) break; const [x, y] = along(pts, u); const wob = Math.sin(u * 9 + i) * spread * .08; j ? g.lineTo(x + nx * (off + wob), y + ny * (off + wob)) : g.moveTo(x + nx * (off + wob), y + ny * (off + wob)); }
        g.strokeStyle = rgba(L.color || '#ffffff', .75 * fade); g.lineWidth = (L.width || 3) * (.6 + .8 * rnd(i * 11)); g.stroke();
      }
      g.restore();
    },
    arrow(L, t, a) {                                       // thick arrow that draws itself along a bent path
      if (L.blink && Math.floor((t - L.in) * L.blink) % 2) return;
      const pts = curve({ from: L.from, dest: L.dest, bend: L.bend }), u = E.inOut(clamp((t - L.in) / (L.dur || .8))), n = Math.max(2, Math.round(u * (pts.length - 1)));
      const w = L.width || 14; g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = rgba(L.color || '#dfe9ee', .9 * a);
      g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 12; g.lineWidth = w; g.beginPath(); pts.slice(0, n).forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
      const p = pts[n - 1], q = pts[n - 2], ang = Math.atan2(p[1] - q[1], p[0] - q[0]); g.translate(p[0], p[1]); g.rotate(ang);
      g.beginPath(); g.moveTo(w * 2.2, 0); g.lineTo(-w * .6, -w * 1.5); g.lineTo(-w * .6, w * 1.5); g.closePath(); g.fill(); g.restore();
    },
    ring(L, t, a) {                                        // hand-drawn circle around a place
      const [x, y] = P(L.lon, L.lat), r = (L.r || 4) * DEG(), u = E.inOut(clamp((t - L.in) / (L.dur || .6)));
      g.save(); g.translate(x, y); g.rotate(-.5); g.strokeStyle = rgba(L.color || '#ffffff', a); g.lineWidth = L.width || 5; g.lineCap = 'round';
      g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 8; g.beginPath(); g.ellipse(0, 0, r * 1.08, r * .92, 0, 0, Math.PI * 2.08 * u); g.stroke(); g.restore();
    },
    pulse(L, t, a) {                                       // expanding rings: an event at a point
      const [x, y] = P(L.lon, L.lat), r = (L.r || 3) * DEG();
      g.save(); for (let i = 0; i < 3; i++) { const u = ((t - L.in) * (L.speed || .7) + i / 3) % 1; g.strokeStyle = rgba(L.color || '#ff3b30', (1 - u) * a); g.lineWidth = 5; g.beginPath(); g.arc(x, y, r * u, 0, 7); g.stroke(); }
      if (!L.noCenter) { g.fillStyle = rgba(L.color || '#ff3b30', a); g.beginPath(); g.arc(x, y, r * .12, 0, 7); g.fill(); }
      g.restore();
    },
    icon(L0, t, a) {
      const L = moved(L0, t), im = iconImage(L); if (!im.naturalWidth) return;
      const [x, y] = L.lon !== undefined ? P(L.lon, L.lat) : [(L.x ?? .5) * W, (L.y ?? .5) * H], color = L.color || '#ffffff';
      const u = clamp((t - L.in) / .55), s = damped(u), d = L.size || 300, r = d / 2, side = d * .62;
      g.save(); g.globalAlpha = clamp((t - L.in) / .15) * a; g.translate(x, y + (1 - s) * d * .25); g.scale(lerp(.8, 1, s), lerp(.8, 1, s));
      g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = d * .22; g.shadowOffsetY = d * .06;
      g.fillStyle = L.background || 'rgba(8,18,26,.66)'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
      g.shadowColor = rgba(color, .55); g.shadowBlur = d * .16; g.shadowOffsetY = 0;
      g.strokeStyle = rgba(color, .5); g.lineWidth = Math.max(2, d * .016); g.beginPath(); g.arc(0, 0, r - g.lineWidth / 2, 0, 7); g.stroke();
      g.shadowColor = rgba(color, .35); g.shadowBlur = d * .06; g.drawImage(im, -side / 2, -side / 2, side, side);
      const strike = L.struck ? E.out(clamp((t - L.in - .25) / .2)) : 0, k = r * .66;
      if (strike > 0) {
        g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = d * .05; g.lineCap = 'round'; g.strokeStyle = '#ff3b30'; g.lineWidth = d * .08;
        g.beginPath(); g.moveTo(-k, -k); g.lineTo(lerp(-k, k, strike), lerp(-k, k, strike)); g.stroke();
      }
      g.restore();
    },
    label(L, t, a) {                                       // small place name pinned to the map
      const [x, y] = P(L.lon, L.lat); g.save(); g.globalAlpha = a; const yy = y + (1 - E.out(clamp((t - L.in) / .35))) * 14;
      glowText(L.text, x + (L.dx || 0), yy + (L.dy || 0), L.size || 50, { weight: 700, glow: L.glow || 'rgba(0,0,0,.7)', color: L.color }); g.restore();
    },
    title(L, t, a) {                                       // big glowing word: on the map (lon/lat) or on screen (x,y in 0..1)
      const [x, y] = L.lon !== undefined ? P(L.lon, L.lat) : [(L.x ?? .5) * W, (L.y ?? .4) * H], p = E.back(clamp((t - L.in) / .35));
      g.save(); g.globalAlpha = clamp((t - L.in) / .12) * (L.out === undefined ? 1 : a); g.translate(x, y); g.scale(.8 + .2 * p, .8 + .2 * p);
      glowText(L.text, 0, 0, fitText(L.text, L.size || 140, 900), { weight: 900, glow: L.glow || '#2a6bff', color: L.color }); g.restore();
    },
    counter(L, t, a) {
      const decimals = L.decimals || 0, fmt = n => (L.prefix || '') + n.toLocaleString(F.locale || document.documentElement.lang || 'en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: L.thousands !== false }) + (L.suffix || '');
      const year = L.year ?? (L.thousands === false && Number.isInteger(L.value) && L.value >= 1000 && L.value <= 2200 && !L.prefix && !L.suffix);
      const countUp = L.countUp ?? !(year || (!decimals && Math.abs(L.value) < 10));
      const from = L.from ?? L.from ?? Math.round(L.value * .7 * 10 ** decimals) / 10 ** decimals, start = L.countFrom ?? L.in;
      const v = countUp ? lerp(from, L.value, E.out(clamp((t - start) / Math.min(L.dur || .6, .6)))) : L.value;
      const punch = (countUp ? .12 : .3) * (1 - E.back(clamp((t - L.in) / .32)));
      const size = L.size || 160, sNum = fitText(fmt(L.value), size, 900), half = g.measureText(fmt(L.value)).width * sNum / size / 2;
      const [x, y] = [clamp((L.x ?? .5) * W, W * SIDE_MARGIN + half, W * (1 - SIDE_MARGIN) - half), (L.y ?? .45) * H]; g.save(); g.globalAlpha = a;
      g.translate(x, y); g.scale(1 + punch, 1 + punch);
      glowText(fmt(v), 0, 0, sNum, { weight: 900, glow: L.glow || '#ff2d2d', color: L.color });
      if (L.before) glowText(L.before, 0, -size * .8, fitText(L.before, size * .38, 800), { weight: 800 });
      if (L.after) glowText(L.after, 0, size * .8, fitText(L.after, size * .42, 800), { weight: 800 });
      g.restore();
    },
    grade(L, t, a) {                                       // full-frame mood: 'dark' (history), 'heat', 'cold'
      const s = (L.strength ?? .6) * a; g.save();
      if (L.mode === 'dark') { g.globalCompositeOperation = 'saturation'; g.fillStyle = `rgba(128,128,128,${s})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgba(40,40,48,${s})`; g.fillRect(0, 0, W, H); }
      else { g.globalCompositeOperation = 'soft-light'; g.fillStyle = rgba(L.mode === 'cold' ? '#3db8ff' : '#ff6a1f', s); g.fillRect(0, 0, W, H); }
      g.restore();
    },
    badge(L, t, a) {
      const u = clamp((t - L.in) / .55), s = damped(u), rot = (L.rot ?? -4) * Math.PI / 180;
      let size = L.size || 110; g.font = `900 ${size}px ${FONT}`;
      size = Math.min(size, size * USABLE_WIDTH * .96 / (g.measureText(L.text).width + size * 1.08)); g.font = `900 ${size}px ${FONT}`;
      const tw = g.measureText(L.text).width, pw = size * .45, ph = size * .32, bw = tw + 2 * pw, bh = size + 2 * ph, border = size * .09;
      g.save(); g.globalAlpha = clamp((t - L.in) / .15) * a; g.translate((L.x ?? .5) * W, (L.y ?? .14) * H + (1 - s) * bh * .3);
      g.rotate(lerp(rot * 2.2, rot, s)); g.scale(lerp(.85, 1, s), lerp(.85, 1, s));
      g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = size * .4; g.shadowOffsetY = size * .12;
      g.fillStyle = L.border || '#ffffff'; g.beginPath(); g.roundRect(-bw / 2 - border, -bh / 2 - border, bw + 2 * border, bh + 2 * border, size * .3); g.fill();
      g.shadowColor = 'transparent'; g.fillStyle = L.background || '#ffd43b'; g.beginPath(); g.roundRect(-bw / 2, -bh / 2, bw, bh, size * .22); g.fill();
      g.fillStyle = L.color || '#111111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(L.text, 0, size * .04);
      g.restore();
    },
    source(L, t, a) { footer(L.text, t, a * (1 - clamp(creditVisible(t) * 2))); },
    image(L, t, a) {
      const im = IMG[L.src]; if (!im.naturalWidth) return;
      const u = E.out(clamp((t - L.in) / .3)), end = L.out ?? DURATION, kb = L.kenburns || {}, life = clamp((t - L.in) / Math.max(.1, end - L.in));
      const zoom = lerp(kb.from ?? 1, kb.to ?? (L.full ? 1.08 : 1), life), px = (kb.dx || 0) * life, py = (kb.dy || 0) * life;
      const [fw, fh] = L.full ? [W, H] : [(L.w || .5) * W, (L.w || .5) * W * im.naturalHeight / im.naturalWidth];
      const cover = Math.max(fw / im.naturalWidth, fh / im.naturalHeight) * zoom, iw = im.naturalWidth * cover, ih = im.naturalHeight * cover;
      g.save(); g.globalAlpha = u * a;
      g.translate(L.full ? W / 2 : (L.x ?? .5) * W, L.full ? H / 2 : (L.y ?? .4) * H); g.scale(lerp(.92, 1, u), lerp(.92, 1, u)); g.rotate((L.rot || 0) * Math.PI / 180);
      if (L.frame && !L.full) {
        const b = Math.max(6, fw * .018); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = fw * .08; g.shadowOffsetY = fw * .03;
        g.fillStyle = '#fff'; g.fillRect(-fw / 2 - b, -fh / 2 - b, fw + 2 * b, fh + 2 * b); g.shadowColor = 'transparent';
      }
      g.beginPath(); g.rect(-fw / 2, -fh / 2, fw, fh); g.clip();
      g.drawImage(im, -iw / 2 + px * fw, -ih / 2 + py * fh, iw, ih);
      if (L.full) { g.fillStyle = `rgba(0,8,14,${L.darken ?? .28})`; g.fillRect(-fw / 2, -fh / 2, fw, fh); }
      g.restore();
    },
    sticker(L, t, a) {
      const im = IMG[L.src]; if (!im.naturalWidth) return;
      const [x, y] = L.lon !== undefined ? P(L.lon, L.lat) : [(L.x ?? .5) * W, (L.y ?? .5) * H], u = clamp((t - L.in) / .55), s = damped(u);
      const w = L.size || 260, h = w * im.naturalHeight / im.naturalWidth, rot = (L.rot ?? -8) * Math.PI / 180;
      g.save(); g.globalAlpha = clamp((t - L.in) / .15) * a; g.translate(x, y + (1 - s) * h * .25);
      g.save(); g.scale(1, .22); g.filter = `blur(${w * .06}px)`; g.fillStyle = `rgba(0,0,0,${.45 * clamp(u * 2)})`;
      g.beginPath(); g.ellipse(0, h * .5 / .22 + h * .3, w * .42 * lerp(.6, 1, s), w * .42, 0, 0, 7); g.fill(); g.restore();
      g.rotate(lerp(rot * 2.2, rot * .35, s)); g.scale(lerp(.85, 1, s), lerp(.85, 1, s));
      g.drawImage(im, -w / 2, -h / 2, w, h); g.restore();
    },
    draw(L, t, a) { g.save(); L.draw(g, t, a, KIT); g.restore(); },
    mascot(L, t, a) {
      const current = L.resolvedPoses.filter(p => p[0] <= t).pop(), im = IMG[poseFile(L, current[1])];
      if (!im || !im.naturalWidth) return;
      let w = (L.size || (V ? .2 : .42)) * W, h = w * im.naturalHeight / im.naturalWidth;
      if (!V) { const hMax = H * (1 - CAPTION_BOTTOM - .03); if (h > hMax) { w *= hMax / h; h = hMax; } }
      const enter = E.back(clamp((t - L.in) / .35)), leaves = L.out === undefined ? 0 : 1 - E.back(1 - clamp((t - L.out) / .35));
      const sink = (1 - enter + leaves) * h * (1 - SINK + .1);
      const up = clamp((t - current[0]) / .18), spring = current[0] <= L.in ? 0 : Math.pow(1 - up, 1.5) * Math.cos(2.5 * Math.PI * up);
      const v = speaking(L, t), sy = (1 - .06 * spring) * (1 + .02 * v), sx = 1 + .03 * spring;
      const dir = L.side === 'right', cx = dir ? W * (1 - SIDE_MARGIN) - w / 2 : W * SIDE_MARGIN + w / 2, base = H + h * SINK + sink - 4 * v;
      g.save(); g.filter = `blur(${w * .07}px)`; g.fillStyle = 'rgba(0,0,0,.45)';
      g.beginPath(); g.ellipse(cx, H - h * .06 + sink, w * .55, h * .2, 0, 0, 7); g.fill(); g.restore();
      g.save(); g.translate(cx, base); g.scale(sx, sy); g.drawImage(im, -w / 2, -h, w, h); g.restore();
    },
  };
  function damped(u) { return u >= 1 ? 1 : 1 - Math.exp(-6 * u) * Math.cos(1.6 * Math.PI * u) * (1 - u); }
  function volume(t) {
    const env = window.ENVELOPE;
    if (env) { const f = t * env.fps, i = Math.floor(f), k = f - i, va = env.v[i] ?? 0, vb = env.v[i + 1] ?? 0; return lerp(va, vb, k); }
    const w = (window.WORDS || []).find(w => t >= w.i && t < w.f);
    return w ? .55 + .35 * Math.abs(Math.sin((t - w.i) * 14)) : 0;
  }
  function speaking(L, t) {
    if (L.turn && !L.turn.some(([i, f]) => t >= i && t < f)) return 0;
    return clamp(volume(t));
  }
  function credits(t) {
    for (const L of F.layers) if (L.type === 'image' && L.credit && t >= L.in) footer(L.credit, t, clamp(vis(L, t) * 2 - 1));
  }
  function creditVisible(t) { return Math.max(0, ...F.layers.filter(L => L.type === 'image' && L.credit && t >= L.in).map(L => vis(L, t))); }
  function footer(text, t, a) {
    if (a <= 0) return;
    if (F.creditTop) {
      const size = V ? 28 : 26;
      g.save(); g.globalAlpha = a; g.font = `600 ${size}px ${FONT}`; g.textAlign = 'right'; g.textBaseline = 'middle';
      const wide = Math.min(g.measureText(text).width, W - 80), x = W - 32, y = V ? 150 : 48;
      g.fillStyle = 'rgba(9,10,14,.8)'; g.beginPath(); g.roundRect(x - wide - 14, y - 23, wide + 28, 46, 6); g.fill();
      g.fillStyle = '#f0ece8'; g.fillText(text, x, y + 1, W - 80); g.restore();
      return;
    }
    const m = F.layers.find(L => L.type === 'mascot' && t >= L.in && vis(L, t) > 0);
    const [x, align] = !m ? [W / 2, 'center'] : m.side === 'right' ? [W * SIDE_MARGIN, 'left'] : [W * (1 - SIDE_MARGIN), 'right'];
    const free = USABLE_WIDTH - (m ? (m.size || (V ? .2 : .42)) * W + W * .02 : 0), fullSize = V ? 31 : 36;
    g.font = `600 ${fullSize}px ${FONT}`;
    let size = Math.max(V ? 26 : 32, Math.min(fullSize, fullSize * free / g.measureText(text).width)), lines = [text];
    g.font = `600 ${size}px ${FONT}`;
    if (g.measureText(text).width > free) {
      const cut = [...text.matchAll(/ /g)].map(r => r.index).sort((p, q) => Math.abs(p - text.length / 2) - Math.abs(q - text.length / 2))[0];
      if (cut) lines = [text.slice(0, cut), text.slice(cut + 1)];
      size = Math.min(size, ...lines.map(l => size * free / g.measureText(l).width));
    }
    const shadow = FOOTER.shadow === true ? 'rgba(0,0,0,.85)' : FOOTER.shadow || undefined, y = H * (V ? .955 : .945);
    g.font = `600 ${size}px ${FONT}`;
    const wide = Math.max(...lines.map(l => g.measureText(l).width)), px = size * .55, py = size * .34, tall = (lines.length - 1) * size * 1.2 + size;
    const bx = align === 'left' ? x - px : align === 'right' ? x - wide - px : x - wide / 2 - px, by = y + size / 2 - tall - py;
    g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(4,10,14,.58)';
    g.beginPath(); g.roundRect(bx, by, wide + 2 * px, tall + 2 * py, Math.min(size * .9, (tall + 2 * py) / 2)); g.fill();
    g.globalAlpha = .95 * a;
    lines.forEach((l, i) => glowText(l, x, y - (lines.length - 1 - i) * size * 1.2, size, { weight: 600, align, glow: shadow }));
    g.restore();
  }

  
  const auto = (!F.captions || F.captions === 'auto') && window.WORDS;
  const FOOTER = F.footer || {}, CAP = F.caption || {}, HIGHLIGHT_COLOR = CAP.color || '#FFD23F';
  const MASCOT_CAP = CAP.mascot && { color: '#ffffff', outline: '#f5b400', ...CAP.mascot };
  const turnList = window.TURNS ? Object.values(window.TURNS).flat().sort((a, b) => a[0] - b[0]) : [];
  const turnOf = w => turnList.findIndex(([i, f]) => w.i >= i - .02 && w.i < f);
  const highlightTimes = (CAP.highlights || []).filter(d => typeof d === 'number');
  const highlightWords = new Set((CAP.highlights || []).filter(d => typeof d === 'string').map(window.normWord));
  const isHighlight = w => highlightTimes.some(d => Math.abs(d - w.i) < .005) || highlightWords.has(window.normWord(w.p)) || (CAP.numbers && /\d/.test(w.p));
  const isMascot = c => MASCOT_CAP && (MASCOT_CAP.turn || []).some(([i, f]) => c[3][0].i >= i - .02 && c[3][0].i < f);
  const caps = auto ? window.buildCaptions(window.WORDS, { maxWords: F.captionWords || 4, splitAt: (a, b) => turnOf(a) !== turnOf(b) }) : [];
  function caption(c, y, size) {
    const ws = c[3] || c[2].split(/\s+/).map(p => ({ p })), mascot = c[3] && isMascot(c);
    g.font = `800 ${size}px ${FONT}`;
    const thick = g.measureText(' ').width, wide = ws.map(w => g.measureText(w.p).width);
    const width = (i, j) => wide.slice(i, j).reduce((s, l) => s + l, 0) + thick * (j - i - 1);
    let lines = [[0, ws.length]];
    if (width(0, ws.length) > USABLE_WIDTH && ws.length > 1) {
      let best = 1;
      const cost = k => Math.max(width(0, k), width(k, ws.length)) * (window.isWeakWord && window.isWeakWord(ws[k - 1].p) ? 1.35 : 1);
      for (let k = 2; k < ws.length; k++) if (cost(k) < cost(best)) best = k;
      lines = [[0, best], [best, ws.length]];
    }
    const scale = Math.min(1, ...lines.map(([i, j]) => USABLE_WIDTH / width(i, j))), s = size * scale;
    lines.forEach(([i, j], n) => {
      let x = W / 2 - width(i, j) * scale / 2;
      const yy = y + (n - (lines.length - 1) / 2) * s * 1.12;
      for (let k = i; k < j; k++) {
        const w = ws[k], style = mascot ? { color: MASCOT_CAP.color, outline: MASCOT_CAP.outline, glow: MASCOT_CAP.glow }
          : { color: c[3] && isHighlight(w) ? HIGHLIGHT_COLOR : undefined, outline: 'rgba(0,0,0,.9)', outlineWidth: s * .17 };
        glowText(w.p, x, yy, s, { weight: 800, align: 'left', ...style }); x += (wide[k] + thick) * scale;
      }
    });
  }
  for (const [t0, t1, text] of Array.isArray(F.captions) ? F.captions : []) {
    const words = text.split(/\s+/), n = F.captionWords || 3, chunks = [];
    for (let i = 0; i < words.length; i += n) chunks.push(words.slice(i, i + n));
    if (chunks.length > 1 && chunks[chunks.length - 1].length === 1) chunks[chunks.length - 2].push(...chunks.pop());
    let w = 0; for (const c of chunks) { caps.push([t0 + (t1 - t0) * w / words.length, t0 + (t1 - t0) * (w + c.length) / words.length, c.join(' ')]); w += c.length; }
  }

  
  const DURATION = F.duration ?? window.WORDS.at(-1).f + .9;
  const KIT = { W, H, V, FPS, clamp, lerp, E, rnd, FONT, rgba, loadImage, IMG, volume, damped };
  function seek(t) {
    t = clamp(t, 0, DURATION - 1e-4); C = camAt(t); const k = DEG();
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = F.scene ? '#000' : '#0a3a48'; g.fillRect(0, 0, W, H);
    if (F.scene) { g.save(); F.scene(g, t, KIT); g.restore(); } else {
      g.save(); g.translate(W / 2, H / 2); g.rotate(C.rot); g.imageSmoothingQuality = 'high';
      let cl = ((C.lon + 180) % 360 + 360) % 360 - 180; const top = -(90 - C.lat) * k;
      g.fillStyle = '#f3f6f7'; g.fillRect(-W * 2, top + 180 * k - 2, W * 4, H * 3);            // below Antarctica stays ice
      for (const o of [-360, 0, 360]) g.drawImage(map, (-180 - cl + o) * k, top, 360 * k + 1, 180 * k);
      g.restore();
      drawHires();
    }
    for (const L of F.layers) { if (t < L.in || L.type === 'source') continue; const a = vis(L, t); if (a <= 0) continue; DRAW[L.type](L, t, a); }
    credits(t);
    if (F.vignette !== false) { const vg = g.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,10,16,.42)'); g.fillStyle = vg; g.fillRect(0, 0, W, H); }
    if (F.captionBand) { const fy = H * ((F.captionY || .8) - .1), fg = g.createLinearGradient(0, fy, 0, H); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(.35, 'rgba(0,0,0,.62)'); fg.addColorStop(1, 'rgba(0,0,0,.82)'); g.fillStyle = fg; g.fillRect(0, fy, W, H - fy); }
    for (const L of F.layers) if (L.type === 'source' && t >= L.in) DRAW.source(L, t, vis(L, t));
    const c = caps.find(c => t >= c[0] && t < c[1]);
    if (c) { g.save(); g.globalAlpha = clamp((t - c[0]) / .08); caption(c, H * (F.captionY || (V ? .86 : .71)), F.captionSize || (V ? 80 : 84)); g.restore(); }
    bar.value = t / DURATION; tc.textContent = t.toFixed(1) + ' / ' + DURATION.toFixed(1) + 's'; window.NOW = t;
  }

  
  const bar = document.getElementById('bar'), tc = document.getElementById('tc'), pp = document.getElementById('pp'), vo = document.getElementById('vo');
  if (F.audio) vo.src = F.audio;
  let playing = false, t0 = 0, base = 0;
  const fit = () => { const s = Math.min(innerWidth / W, innerHeight / H); cv.style.transform = `translate(${(innerWidth - W * s) / 2}px,${(innerHeight - H * s) / 2}px) scale(${s})`; };
  function loop(now) { if (!playing) return; let t = base + (now - t0) / 1000; if (F.audio && !vo.ended) { t = vo.currentTime; base = t; t0 = now; } if (t >= DURATION) { t = 0; base = 0; t0 = now; if (F.audio) vo.currentTime = 0; } seek(t); requestAnimationFrame(loop); }
  function toggle() { playing = !playing; pp.textContent = playing ? 'Pause' : 'Play'; if (playing) { base = window.NOW || 0; t0 = performance.now(); if (F.audio) { vo.currentTime = base; vo.play().catch(error => { playing = false; pp.textContent = 'Play'; tc.textContent = 'Audio error: ' + error.message; console.error(error); }); } requestAnimationFrame(loop); } else if (F.audio) vo.pause(); }
  pp.onclick = toggle; bar.oninput = () => { base = bar.value * DURATION; t0 = performance.now(); seek(base); if (F.audio) vo.currentTime = base; };
  addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); toggle(); } }); addEventListener('resize', fit);
  const exportMode = () => { document.getElementById('ui').style.display = 'none'; cv.style.transform = 'none'; };
  if (new URLSearchParams(location.search).has('render')) exportMode(); else fit();
  window.seek = seek; window.DURATION = DURATION; window.FPS = FPS; window.SIZE = [W, H]; window.FORMAT = FORMAT;
  window.__filmTotal = () => DURATION * 1000; window.__filmExportMode = exportMode;
  window.__filmSeek = ms => window.READY.then(() => { seek(ms / 1000); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); });
  const ready = im => !im.src ? Promise.resolve() : im.decode().catch(() => { throw new Error('Image did not load: ' + im.src); });
  if (TILES) for (let t = 0; t <= DURATION + .25; t += .25) { const cam = camAt(Math.min(t, DURATION)); if (hiresAmount(cam) > 0) for (const [, , src] of tilesOnScreen(cam, 1.2)) TILE[src] = TILE[src] || Object.assign(new Image(), { src }); }
  const icons = !F.layers.some(L => L.type === 'icon') ? Promise.resolve() : new Promise(r => {
    const s = Object.assign(document.createElement('script'), { src: HERE + 'assets/icons/icons.js' });
    s.onload = r; s.onerror = () => { console.error('icons.js did not load', s.src); r(); }; document.head.appendChild(s);
  }).then(() => Promise.all([...new Set(F.layers.filter(L => L.type === 'icon').map(iconImage))].map(ready)));
  window.READY = Promise.all([map, ...Object.values(IMG), ...Object.values(TILE)].map(ready).concat(icons)).then(() => seek(0));
  window.READY.catch(error => { tc.textContent = error.message; tc.id = 'error'; console.error(error.message); });
})();
