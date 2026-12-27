
(function () {
  const F = window.FILM, FORMATO = F.formato || '9:16', V = FORMATO === '16:9', [W, H] = F.size || (V ? [1920, 1080] : [1080, 1920]), FPS = F.fps || 30;
  const cv = document.getElementById('c'), g = cv.getContext('2d');
  cv.width = W; cv.height = H;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, u) => a + (b - a) * u;
  const E = { out: t => 1 - Math.pow(1 - t, 3), inOut: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, back: t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2) };
  const rnd = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const FONT = '"Inter","Helvetica Neue",Helvetica,Arial,sans-serif';
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
  const AQUI = document.currentScript ? new URL('.', document.currentScript.src).href : '';
  const map = new Image(); if (!F.cena) map.src = F.map || AQUI + 'assets/earth.jpg';
  const TILES = F.cena ? false : F.tiles || false, TILE_GRAUS = 30, TILE_BORDA = 4, ALTA_INI = 40, ALTA_FIM = 30;
  const TILE = {}, faltando = new Set();
  const alta = document.createElement('canvas'), ga = alta.getContext('2d');
  alta.width = W; alta.height = H;
  const POSES = ['explicando', 'duvida', 'susto', 'orgulho', 'olha-isso', 'vergonha', 'rindo', 'link', 'ombros', 'comemorando'];
  const MASCOTE_SRC = AQUI + 'assets/detetive/poses/', MARGEM_LADO = .06, FIM_LEGENDA = .77, AFUNDA = .1;
  const LARGURA_UTIL = W * (1 - 2 * MARGEM_LADO);
  const IMG = {}, ICONE = {};
  const carregar = src => IMG[src] || (IMG[src] = Object.assign(new Image(), { src }));
  const arquivoPose = (L, nome) => (L.src || MASCOTE_SRC).replace(/\/?$/, '/') + String(POSES.indexOf(nome) + 1).padStart(2, '0') + '-' + nome + '.png';
  const DIRECAO_PADRAO = {
    chocado: 'susto', assustado: 'susto', urgente: 'susto', tenso: 'susto', suspense: 'susto',
    curioso: 'duvida', duvidando: 'duvida', pensativo: 'duvida', intrigado: 'duvida',
    empolgado: 'comemorando', animado: 'comemorando', impressionado: 'olha-isso', 'virando o jogo': 'olha-isso',
    baixinho: 'vergonha', 'sério': 'vergonha', 'mais baixo': 'vergonha', decidido: 'orgulho', firme: 'orgulho', 'com peso': 'orgulho',
    rindo: 'rindo', direto: 'explicando', 'documentário': 'explicando',
  };
  const semAcento = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function poseDaDirecao(tabela, d) {
    const porSpeaker = Object.keys(tabela).some(k => /^\d+$/.test(k)), m = porSpeaker ? tabela[d.speaker] || {} : tabela, tag = semAcento(d.tag);
    let chave = null, pos = Infinity;
    for (const k in m) { const i = tag.indexOf(semAcento(k)); if (i >= 0 && (i < pos || (i === pos && k.length > chave.length))) { chave = k; pos = i; } }
    return chave && m[chave];
  }
  for (const L of F.layers) {
    if (L.type !== 'mascote' || !L.direcoes) continue;
    const tabela = L.direcoes.tabela || DIRECAO_PADRAO;
    const auto = (window.DIRECOES || []).map(d => { const p = poseDaDirecao(tabela, d); if (!p) console.warn('direção sem pose', d.tag); return p && [d.t, p]; }).filter(Boolean);
    L.poses = [...auto, ...(L.direcoes.extras || []), ...(L.poses || [])].sort((a, b) => a[0] - b[0]);
  }
  const IRMA = { susto: 'duvida', duvida: 'ombros', ombros: 'duvida', vergonha: 'ombros', explicando: 'olha-isso', 'olha-isso': 'explicando', orgulho: 'explicando', comemorando: 'rindo', rindo: 'comemorando', link: 'olha-isso' };
  const REPETIDA_MAX = 2.5, PARADA_MAX = 4;
  function variarPoses(L) {
    const inicio = L.in, fim = L.out ?? F.duration, inicios = (window.PALAVRAS || []).map(w => w.i);
    let primeira = 'explicando'; const marcos = [];
    for (const [t, p] of (L.poses || []).slice().sort((a, b) => a[0] - b[0])) {
      if (t <= inicio) primeira = p;
      else if (t < fim) { if (marcos.length && t - marcos[marcos.length - 1][0] < .01) marcos.pop(); marcos.push([t, p]); }
    }
    const out = [[inicio, primeira]];
    let base = primeira;
    const preencher = ate => {
      let [t0, p0] = out[out.length - 1];
      while (ate - t0 > PARADA_MAX) {
        const c = inicios.filter(x => x >= t0 + REPETIDA_MAX && x <= Math.min(t0 + PARADA_MAX, ate - 1)).pop() ?? inicios.find(x => x > t0 + PARADA_MAX && x < ate - 1);
        if (c === undefined) break;
        p0 = p0 === base ? IRMA[base] || 'explicando' : base; t0 = c; out.push([t0, p0]);
      }
    };
    for (const [t, p] of marcos) {
      preencher(t);
      const [t0, p0] = out[out.length - 1];
      base = p;
      if (p !== p0) out.push([t, p]);
      else if (t - t0 > REPETIDA_MAX) out.push([t, IRMA[p] || 'explicando']);
    }
    preencher(fim);
    return out;
  }
  for (const L of F.layers) if (L.type === 'mascote') L.posesEfetivas = variarPoses(L);
  for (const src of F.precarregar || []) carregar(src);
  for (const L of F.layers) {
    if (L.type === 'image' || L.type === 'sticker') carregar(L.src);
    if (L.type !== 'mascote') continue;
    for (const [, nome] of L.poses || []) if (!POSES.includes(nome)) console.warn('pose desconhecida', nome);
    for (const nome of new Set(L.posesEfetivas.map(p => p[1]))) if (POSES.includes(nome)) carregar(arquivoPose(L, nome));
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
  const oscila = t => [Math.sin(t * .37), Math.sin(t * .29 + 1.3), Math.sin(t * .23 + .5), Math.sin(t * .19)];
  function camAt(t) {
    const b = camBase(t), o = oscila(t);
    if (LOOP) { const w = E.inOut(clamp((t - F.duration + LOOP) / LOOP)), o0 = oscila(0); o.forEach((v, i) => { o[i] = lerp(v, o0[i], w); }); }
    // the camera never rests: slow drift on top of the keyframes
    return { lon: b.lon + b.span * .006 * o[0], lat: b.lat + b.span * .005 * o[1], span: b.span * (1 + .018 * o[2]), rot: (b.rot + .5 * o[3]) * Math.PI / 180 };
  }
  if (LOOP) for (const L of F.layers.filter(L => L.type === 'adesivo' && L.in <= .3 && (L.out === undefined || L.out > .3))) F.layers.push({ ...L, in: F.duration - LOOP, out: undefined });
  function P(lon, lat, perto = C.lon) {                    // lon/lat -> screen px
    while (lon - perto > 180) lon -= 360; while (lon - perto < -180) lon += 360;
    const k = W / C.span, x = (lon - C.lon) * k, y = -(lat - C.lat) * k, c = Math.cos(C.rot), s = Math.sin(C.rot);
    return [W / 2 + x * c - y * s, H / 2 + x * s + y * c];
  }
  const DEG = () => W / C.span;                            // px per degree

  const forcaAlta = cam => TILES ? E.inOut(clamp((ALTA_INI - cam.span) / (ALTA_INI - ALTA_FIM))) : 0;
  function tilesNaTela(cam, folga = 1) {
    const k = W / cam.span, c = Math.abs(Math.cos(cam.rot)), s = Math.abs(Math.sin(cam.rot));
    const meiaLon = (W / 2 * c + H / 2 * s) / k * folga + .5, meiaLat = (W / 2 * s + H / 2 * c) / k * folga + .5, lista = [];
    const r0 = clamp(Math.floor((90 - cam.lat - meiaLat) / TILE_GRAUS), 0, 5), r1 = clamp(Math.floor((90 - cam.lat + meiaLat) / TILE_GRAUS), 0, 5);
    const j0 = Math.floor((cam.lon - meiaLon + 180) / TILE_GRAUS), j1 = Math.floor((cam.lon + meiaLon + 180) / TILE_GRAUS);
    for (let r = r0; r <= r1; r++) for (let j = j0; j <= j1; j++) lista.push([r, j, `${TILES}r${r}c${((j % 12) + 12) % 12}.jpg`]);
    return lista;
  }
  function desenharAlta() {
    const a = forcaAlta(C); if (a <= 0) return;
    const k = DEG();
    ga.setTransform(1, 0, 0, 1, 0, 0); ga.clearRect(0, 0, W, H);
    ga.translate(W / 2, H / 2); ga.rotate(C.rot); ga.imageSmoothingQuality = 'high';
    for (const [r, j, src] of tilesNaTela(C)) {
      const im = TILE[src];
      if (!im || !im.naturalWidth) { if (!faltando.has(src)) { faltando.add(src); console.warn('tile fora do pré-carregamento', src); } continue; }
      const x = (j * TILE_GRAUS - 180 - C.lon) * k, y = (C.lat - 90 + r * TILE_GRAUS) * k, lado = TILE_GRAUS * k, b = TILE_BORDA * lado / (im.naturalWidth - 2 * TILE_BORDA);
      ga.drawImage(im, x - b, y - b, lado + 2 * b, lado + 2 * b);
    }
    g.save(); g.globalAlpha = a; g.drawImage(alta, 0, 0); g.restore();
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
    if (o.contorno) { g.strokeStyle = o.contorno; g.lineWidth = o.contornoLargura || size * .1; g.strokeText(txt, x, y); g.shadowColor = 'transparent'; }
    g.fillStyle = o.color || '#fff'; g.fillText(txt, x, y); g.shadowBlur = 0; g.shadowOffsetY = 0; g.shadowColor = 'transparent';
  }

  function cabe(txt, size, peso) {
    g.font = `${peso} ${size}px ${FONT}`; return Math.min(size, size * LARGURA_UTIL / g.measureText(txt).width);
  }
  function imagemIcone(L) {
    const cor = L.cor || '#ffffff', chave = L.nome + cor;
    if (ICONE[chave]) return ICONE[chave];
    const svg = (window.ICONES || {})[L.nome];
    if (!svg) { if (window.ICONES) console.warn('ícone desconhecido', L.nome); return new Image(); }
    const txt = svg.replace('stroke="currentColor"', `stroke="${cor}"`).replace('stroke-width="2"', 'stroke-width="2.2"').replace(' width="24"', ' width="240"').replace(' height="24"', ' height="240"');
    return ICONE[chave] = Object.assign(new Image(), { src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(txt) });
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
      if (L.pisca && Math.floor((t - L.in) * L.pisca) % 2) return;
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
      if (!L.semCentro) { g.fillStyle = rgba(L.color || '#ff3b30', a); g.beginPath(); g.arc(x, y, r * .12, 0, 7); g.fill(); }
      g.restore();
    },
    icone(L0, t, a) {
      const L = moved(L0, t), im = imagemIcone(L); if (!im.naturalWidth) return;
      const [x, y] = L.lon !== undefined ? P(L.lon, L.lat) : [(L.x ?? .5) * W, (L.y ?? .5) * H], cor = L.cor || '#ffffff';
      const u = clamp((t - L.in) / .55), s = amortecido(u), d = L.size || 300, r = d / 2, lado = d * .62;
      g.save(); g.globalAlpha = clamp((t - L.in) / .15) * a; g.translate(x, y + (1 - s) * d * .25); g.scale(lerp(.8, 1, s), lerp(.8, 1, s));
      g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = d * .22; g.shadowOffsetY = d * .06;
      g.fillStyle = L.fundo || 'rgba(8,18,26,.66)'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
      g.shadowColor = rgba(cor, .55); g.shadowBlur = d * .16; g.shadowOffsetY = 0;
      g.strokeStyle = rgba(cor, .5); g.lineWidth = Math.max(2, d * .016); g.beginPath(); g.arc(0, 0, r - g.lineWidth / 2, 0, 7); g.stroke();
      g.shadowColor = rgba(cor, .35); g.shadowBlur = d * .06; g.drawImage(im, -lado / 2, -lado / 2, lado, lado);
      const risco = L.riscado ? E.out(clamp((t - L.in - .25) / .2)) : 0, k = r * .66;
      if (risco > 0) {
        g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = d * .05; g.lineCap = 'round'; g.strokeStyle = '#ff3b30'; g.lineWidth = d * .08;
        g.beginPath(); g.moveTo(-k, -k); g.lineTo(lerp(-k, k, risco), lerp(-k, k, risco)); g.stroke();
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
      glowText(L.text, 0, 0, cabe(L.text, L.size || 140, 900), { weight: 900, glow: L.glow || '#2a6bff', color: L.color }); g.restore();
    },
    counter(L, t, a) {
      const casas = L.decimals || 0, fmt = n => (L.prefix || '') + n.toLocaleString(F.locale || 'pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas, useGrouping: L.milhar !== false }) + (L.suffix || '');
      const ano = L.ano ?? (L.milhar === false && Number.isInteger(L.value) && L.value >= 1000 && L.value <= 2200 && !L.prefix && !L.suffix);
      const conta = L.conta ?? !(ano || (!casas && Math.abs(L.value) < 10));
      const de = L.de ?? L.from ?? Math.round(L.value * .7 * 10 ** casas) / 10 ** casas, inicio = L.contaEm ?? L.in;
      const v = conta ? lerp(de, L.value, E.out(clamp((t - inicio) / Math.min(L.dur || .6, .6)))) : L.value;
      const soco = (conta ? .12 : .3) * (1 - E.back(clamp((t - L.in) / .32)));
      const size = L.size || 160, sNum = cabe(fmt(L.value), size, 900), meia = g.measureText(fmt(L.value)).width * sNum / size / 2;
      const [x, y] = [clamp((L.x ?? .5) * W, W * MARGEM_LADO + meia, W * (1 - MARGEM_LADO) - meia), (L.y ?? .45) * H]; g.save(); g.globalAlpha = a;
      g.translate(x, y); g.scale(1 + soco, 1 + soco);
      glowText(fmt(v), 0, 0, sNum, { weight: 900, glow: L.glow || '#ff2d2d', color: L.color });
      if (L.before) glowText(L.before, 0, -size * .8, cabe(L.before, size * .38, 800), { weight: 800 });
      if (L.after) glowText(L.after, 0, size * .8, cabe(L.after, size * .42, 800), { weight: 800 });
      g.restore();
    },
    grade(L, t, a) {                                       // full-frame mood: 'dark' (history), 'heat', 'cold'
      const s = (L.strength ?? .6) * a; g.save();
      if (L.mode === 'dark') { g.globalCompositeOperation = 'saturation'; g.fillStyle = `rgba(128,128,128,${s})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgba(40,40,48,${s})`; g.fillRect(0, 0, W, H); }
      else { g.globalCompositeOperation = 'soft-light'; g.fillStyle = rgba(L.mode === 'cold' ? '#3db8ff' : '#ff6a1f', s); g.fillRect(0, 0, W, H); }
      g.restore();
    },
    adesivo(L, t, a) {
      const u = clamp((t - L.in) / .55), s = amortecido(u), rot = (L.rot ?? -4) * Math.PI / 180;
      let size = L.size || 110; g.font = `900 ${size}px ${FONT}`;
      size = Math.min(size, size * LARGURA_UTIL * .96 / (g.measureText(L.text).width + size * 1.08)); g.font = `900 ${size}px ${FONT}`;
      const tw = g.measureText(L.text).width, pw = size * .45, ph = size * .32, bw = tw + 2 * pw, bh = size + 2 * ph, borda = size * .09;
      g.save(); g.globalAlpha = clamp((t - L.in) / .15) * a; g.translate((L.x ?? .5) * W, (L.y ?? .14) * H + (1 - s) * bh * .3);
      g.rotate(lerp(rot * 2.2, rot, s)); g.scale(lerp(.85, 1, s), lerp(.85, 1, s));
      g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = size * .4; g.shadowOffsetY = size * .12;
      g.fillStyle = L.borda || '#ffffff'; g.beginPath(); g.roundRect(-bw / 2 - borda, -bh / 2 - borda, bw + 2 * borda, bh + 2 * borda, size * .3); g.fill();
      g.shadowColor = 'transparent'; g.fillStyle = L.fundo || '#ffd43b'; g.beginPath(); g.roundRect(-bw / 2, -bh / 2, bw, bh, size * .22); g.fill();
      g.fillStyle = L.cor || '#111111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(L.text, 0, size * .04);
      g.restore();
    },
    source(L, t, a) { rodape(L.text, t, a * (1 - clamp(creditoVisivel(t) * 2))); },
    image(L, t, a) {
      const im = IMG[L.src]; if (!im.naturalWidth) return;
      const u = E.out(clamp((t - L.in) / .3)), fim = L.out ?? DURATION, kb = L.kenburns || {}, vida = clamp((t - L.in) / Math.max(.1, fim - L.in));
      const zoom = lerp(kb.de ?? 1, kb.ate ?? (L.cheia ? 1.08 : 1), vida), px = (kb.dx || 0) * vida, py = (kb.dy || 0) * vida;
      const [fw, fh] = L.cheia ? [W, H] : [(L.w || .5) * W, (L.w || .5) * W * im.naturalHeight / im.naturalWidth];
      const cobre = Math.max(fw / im.naturalWidth, fh / im.naturalHeight) * zoom, iw = im.naturalWidth * cobre, ih = im.naturalHeight * cobre;
      g.save(); g.globalAlpha = u * a;
      g.translate(L.cheia ? W / 2 : (L.x ?? .5) * W, L.cheia ? H / 2 : (L.y ?? .4) * H); g.scale(lerp(.92, 1, u), lerp(.92, 1, u)); g.rotate((L.rot || 0) * Math.PI / 180);
      if (L.moldura && !L.cheia) {
        const b = Math.max(6, fw * .018); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = fw * .08; g.shadowOffsetY = fw * .03;
        g.fillStyle = '#fff'; g.fillRect(-fw / 2 - b, -fh / 2 - b, fw + 2 * b, fh + 2 * b); g.shadowColor = 'transparent';
      }
      g.beginPath(); g.rect(-fw / 2, -fh / 2, fw, fh); g.clip();
      g.drawImage(im, -iw / 2 + px * fw, -ih / 2 + py * fh, iw, ih);
      if (L.cheia) { g.fillStyle = `rgba(0,8,14,${L.escurece ?? .28})`; g.fillRect(-fw / 2, -fh / 2, fw, fh); }
      g.restore();
    },
    sticker(L, t, a) {
      const im = IMG[L.src]; if (!im.naturalWidth) return;
      const [x, y] = L.lon !== undefined ? P(L.lon, L.lat) : [(L.x ?? .5) * W, (L.y ?? .5) * H], u = clamp((t - L.in) / .55), s = amortecido(u);
      const w = L.size || 260, h = w * im.naturalHeight / im.naturalWidth, rot = (L.rot ?? -8) * Math.PI / 180;
      g.save(); g.globalAlpha = clamp((t - L.in) / .15) * a; g.translate(x, y + (1 - s) * h * .25);
      g.save(); g.scale(1, .22); g.filter = `blur(${w * .06}px)`; g.fillStyle = `rgba(0,0,0,${.45 * clamp(u * 2)})`;
      g.beginPath(); g.ellipse(0, h * .5 / .22 + h * .3, w * .42 * lerp(.6, 1, s), w * .42, 0, 0, 7); g.fill(); g.restore();
      g.rotate(lerp(rot * 2.2, rot * .35, s)); g.scale(lerp(.85, 1, s), lerp(.85, 1, s));
      g.drawImage(im, -w / 2, -h / 2, w, h); g.restore();
    },
    desenho(L, t, a) { g.save(); L.draw(g, t, a, KIT); g.restore(); },
    mascote(L, t, a) {
      const atual = L.posesEfetivas.filter(p => p[0] <= t).pop(), im = IMG[arquivoPose(L, atual[1])];
      if (!im || !im.naturalWidth) return;
      let w = (L.tamanho || (V ? .2 : .42)) * W, h = w * im.naturalHeight / im.naturalWidth;
      if (!V) { const hMax = H * (1 - FIM_LEGENDA - .03); if (h > hMax) { w *= hMax / h; h = hMax; } }
      const entra = E.back(clamp((t - L.in) / .35)), sai = L.out === undefined ? 0 : 1 - E.back(1 - clamp((t - L.out) / .35));
      const desce = (1 - entra + sai) * h * (1 - AFUNDA + .1);
      const up = clamp((t - atual[0]) / .18), mola = atual[0] <= L.in ? 0 : Math.pow(1 - up, 1.5) * Math.cos(2.5 * Math.PI * up);
      const v = falando(L, t), sy = (1 - .06 * mola) * (1 + .02 * v), sx = 1 + .03 * mola;
      const dir = L.lado === 'dir', cx = dir ? W * (1 - MARGEM_LADO) - w / 2 : W * MARGEM_LADO + w / 2, base = H + h * AFUNDA + desce - 4 * v;
      g.save(); g.filter = `blur(${w * .07}px)`; g.fillStyle = 'rgba(0,0,0,.45)';
      g.beginPath(); g.ellipse(cx, H - h * .06 + desce, w * .55, h * .2, 0, 0, 7); g.fill(); g.restore();
      g.save(); g.translate(cx, base); g.scale(sx, sy); g.drawImage(im, -w / 2, -h, w, h); g.restore();
    },
  };
  function amortecido(u) { return u >= 1 ? 1 : 1 - Math.exp(-6 * u) * Math.cos(1.6 * Math.PI * u) * (1 - u); }
  function volume(t) {
    const env = window.ENVELOPE;
    if (env) { const f = t * env.fps, i = Math.floor(f), k = f - i, va = env.v[i] ?? 0, vb = env.v[i + 1] ?? 0; return lerp(va, vb, k); }
    const w = (window.PALAVRAS || []).find(w => t >= w.i && t < w.f);
    return w ? .55 + .35 * Math.abs(Math.sin((t - w.i) * 14)) : 0;
  }
  function falando(L, t) {
    if (L.fala && !L.fala.some(([i, f]) => t >= i && t < f)) return 0;
    return clamp(volume(t));
  }
  function creditos(t) {
    for (const L of F.layers) if (L.type === 'image' && L.credito && t >= L.in) rodape(L.credito, t, clamp(vis(L, t) * 2 - 1));
  }
  function creditoVisivel(t) { return Math.max(0, ...F.layers.filter(L => L.type === 'image' && L.credito && t >= L.in).map(L => vis(L, t))); }
  function rodape(texto, t, a) {
    if (a <= 0) return;
    const m = F.layers.find(L => L.type === 'mascote' && t >= L.in && vis(L, t) > 0);
    const [x, align] = !m ? [W / 2, 'center'] : m.lado === 'dir' ? [W * MARGEM_LADO, 'left'] : [W * (1 - MARGEM_LADO), 'right'];
    const livre = LARGURA_UTIL - (m ? (m.tamanho || (V ? .2 : .42)) * W + W * .02 : 0), cheio = V ? 31 : 36;
    g.font = `600 ${cheio}px ${FONT}`;
    let size = Math.max(V ? 26 : 32, Math.min(cheio, cheio * livre / g.measureText(texto).width)), linhas = [texto];
    g.font = `600 ${size}px ${FONT}`;
    if (g.measureText(texto).width > livre) {
      const corte = [...texto.matchAll(/ /g)].map(r => r.index).sort((p, q) => Math.abs(p - texto.length / 2) - Math.abs(q - texto.length / 2))[0];
      if (corte) linhas = [texto.slice(0, corte), texto.slice(corte + 1)];
      size = Math.min(size, ...linhas.map(l => size * livre / g.measureText(l).width));
    }
    const sombra = RODAPE.sombra === true ? 'rgba(0,0,0,.85)' : RODAPE.sombra || undefined, y = H * (V ? .955 : .945);
    g.font = `600 ${size}px ${FONT}`;
    const larg = Math.max(...linhas.map(l => g.measureText(l).width)), px = size * .55, py = size * .34, alto = (linhas.length - 1) * size * 1.2 + size;
    const bx = align === 'left' ? x - px : align === 'right' ? x - larg - px : x - larg / 2 - px, by = y + size / 2 - alto - py;
    g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(4,10,14,.58)';
    g.beginPath(); g.roundRect(bx, by, larg + 2 * px, alto + 2 * py, Math.min(size * .9, (alto + 2 * py) / 2)); g.fill();
    g.globalAlpha = .95 * a;
    linhas.forEach((l, i) => glowText(l, x, y - (linhas.length - 1 - i) * size * 1.2, size, { weight: 600, align, glow: sombra }));
    g.restore();
  }

  
  const auto = (!F.captions || F.captions === 'auto') && window.PALAVRAS;
  const RODAPE = F.rodape || {}, LEG = F.legenda || {}, COR_DESTAQUE = LEG.cor || '#FFD23F';
  const MASC = LEG.mascote && { cor: '#ffffff', contorno: '#f5b400', ...LEG.mascote };
  const turnos = window.FALAS ? Object.values(window.FALAS).flat().sort((a, b) => a[0] - b[0]) : [];
  const turnoDe = w => turnos.findIndex(([i, f]) => w.i >= i - .02 && w.i < f);
  const destaqueT = (LEG.destaques || []).filter(d => typeof d === 'number');
  const destaqueP = new Set((LEG.destaques || []).filter(d => typeof d === 'string').map(window.normPalavra));
  const ehDestaque = w => destaqueT.some(d => Math.abs(d - w.i) < .005) || destaqueP.has(window.normPalavra(w.p)) || (LEG.numeros && /\d/.test(w.p));
  const doMascote = c => MASC && (MASC.fala || []).some(([i, f]) => c[3][0].i >= i - .02 && c[3][0].i < f);
  const caps = auto ? window.montarLegendas(window.PALAVRAS, { maxPalavras: F.captionWords || 4, separa: (a, b) => turnoDe(a) !== turnoDe(b) }) : [];
  function legenda(c, y, size) {
    const ws = c[3] || c[2].split(/\s+/).map(p => ({ p })), mascote = c[3] && doMascote(c);
    g.font = `800 ${size}px ${FONT}`;
    const esp = g.measureText(' ').width, larg = ws.map(w => g.measureText(w.p).width);
    const largura = (i, j) => larg.slice(i, j).reduce((s, l) => s + l, 0) + esp * (j - i - 1);
    let linhas = [[0, ws.length]];
    if (largura(0, ws.length) > LARGURA_UTIL && ws.length > 1) {
      let melhor = 1;
      const custo = k => Math.max(largura(0, k), largura(k, ws.length)) * (window.palavraFraca && window.palavraFraca(ws[k - 1].p) ? 1.35 : 1);
      for (let k = 2; k < ws.length; k++) if (custo(k) < custo(melhor)) melhor = k;
      linhas = [[0, melhor], [melhor, ws.length]];
    }
    const escala = Math.min(1, ...linhas.map(([i, j]) => LARGURA_UTIL / largura(i, j))), s = size * escala;
    linhas.forEach(([i, j], n) => {
      let x = W / 2 - largura(i, j) * escala / 2;
      const yy = y + (n - (linhas.length - 1) / 2) * s * 1.12;
      for (let k = i; k < j; k++) {
        const w = ws[k], estilo = mascote ? { color: MASC.cor, contorno: MASC.contorno, glow: MASC.brilho }
          : { color: c[3] && ehDestaque(w) ? COR_DESTAQUE : undefined, contorno: 'rgba(0,0,0,.9)', contornoLargura: s * .17 };
        glowText(w.p, x, yy, s, { weight: 800, align: 'left', ...estilo }); x += (larg[k] + esp) * escala;
      }
    });
  }
  for (const [t0, t1, text] of Array.isArray(F.captions) ? F.captions : []) {
    const words = text.split(/\s+/), n = F.captionWords || 3, chunks = [];
    for (let i = 0; i < words.length; i += n) chunks.push(words.slice(i, i + n));
    if (chunks.length > 1 && chunks[chunks.length - 1].length === 1) chunks[chunks.length - 2].push(...chunks.pop());
    let w = 0; for (const c of chunks) { caps.push([t0 + (t1 - t0) * w / words.length, t0 + (t1 - t0) * (w + c.length) / words.length, c.join(' ')]); w += c.length; }
  }

  
  const DURATION = F.duration;
  const KIT = { W, H, V, FPS, clamp, lerp, E, rnd, FONT, rgba, carregar, IMG, volume, amortecido };
  function seek(t) {
    t = clamp(t, 0, DURATION - 1e-4); C = camAt(t); const k = DEG();
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = F.cena ? '#000' : '#0a3a48'; g.fillRect(0, 0, W, H);
    if (F.cena) { g.save(); F.cena(g, t, KIT); g.restore(); } else {
      g.save(); g.translate(W / 2, H / 2); g.rotate(C.rot); g.imageSmoothingQuality = 'high';
      let cl = ((C.lon + 180) % 360 + 360) % 360 - 180; const top = -(90 - C.lat) * k;
      g.fillStyle = '#f3f6f7'; g.fillRect(-W * 2, top + 180 * k - 2, W * 4, H * 3);            // below Antarctica stays ice
      for (const o of [-360, 0, 360]) g.drawImage(map, (-180 - cl + o) * k, top, 360 * k + 1, 180 * k);
      g.restore();
      desenharAlta();
    }
    for (const L of F.layers) { if (t < L.in) continue; const a = vis(L, t); if (a <= 0) continue; DRAW[L.type](L, t, a); }
    creditos(t);
    if (F.vinheta !== false) { const vg = g.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,10,16,.42)'); g.fillStyle = vg; g.fillRect(0, 0, W, H); }
    if (F.faixaLegenda) { const fy = H * ((F.captionY || .8) - .1), fg = g.createLinearGradient(0, fy, 0, H); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(.35, 'rgba(0,0,0,.62)'); fg.addColorStop(1, 'rgba(0,0,0,.82)'); g.fillStyle = fg; g.fillRect(0, fy, W, H - fy); }
    const c = caps.find(c => t >= c[0] && t < c[1]);
    if (c) { g.save(); g.globalAlpha = clamp((t - c[0]) / .08); legenda(c, H * (F.captionY || (V ? .86 : .71)), F.captionSize || (V ? 80 : 84)); g.restore(); }
    bar.value = t / DURATION; tc.textContent = t.toFixed(1) + ' / ' + DURATION.toFixed(1) + 's'; window.NOW = t;
  }

  
  const bar = document.getElementById('bar'), tc = document.getElementById('tc'), pp = document.getElementById('pp'), vo = document.getElementById('vo');
  if (F.audio) vo.src = F.audio;
  let playing = false, t0 = 0, base = 0;
  const fit = () => { const s = Math.min(innerWidth / W, innerHeight / H); cv.style.transform = `translate(${(innerWidth - W * s) / 2}px,${(innerHeight - H * s) / 2}px) scale(${s})`; };
  function loop(now) { if (!playing) return; let t = base + (now - t0) / 1000; if (t >= DURATION) { t = 0; base = 0; t0 = now; if (F.audio) vo.currentTime = 0; } seek(t); requestAnimationFrame(loop); }
  function toggle() { playing = !playing; pp.textContent = playing ? 'Pausar' : 'Tocar'; if (playing) { base = window.NOW || 0; t0 = performance.now(); if (F.audio) { vo.currentTime = base; vo.play().catch(erro => { playing = false; pp.textContent = 'Tocar'; tc.textContent = 'Erro no áudio: ' + erro.message; console.error(erro); }); } requestAnimationFrame(loop); } else if (F.audio) vo.pause(); }
  pp.onclick = toggle; bar.oninput = () => { base = bar.value * DURATION; t0 = performance.now(); seek(base); if (F.audio) vo.currentTime = base; };
  addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); toggle(); } }); addEventListener('resize', fit);
  const exportMode = () => { document.getElementById('ui').style.display = 'none'; cv.style.transform = 'none'; };
  if (new URLSearchParams(location.search).has('render')) exportMode(); else fit();
  window.seek = seek; window.DURATION = DURATION; window.FPS = FPS; window.SIZE = [W, H]; window.FORMATO = FORMATO;
  window.__filmTotal = () => DURATION * 1000; window.__filmExportMode = exportMode;
  window.__filmSeek = ms => window.READY.then(() => { seek(ms / 1000); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); });
  const pronta = im => !im.src ? Promise.resolve() : im.decode().catch(() => { throw new Error('Imagem não carregou: ' + im.src); });
  if (TILES) for (let t = 0; t <= DURATION + .25; t += .25) { const cam = camAt(Math.min(t, DURATION)); if (forcaAlta(cam) > 0) for (const [, , src] of tilesNaTela(cam, 1.2)) TILE[src] = TILE[src] || Object.assign(new Image(), { src }); }
  const icones = !F.layers.some(L => L.type === 'icone') ? Promise.resolve() : new Promise(r => {
    const s = Object.assign(document.createElement('script'), { src: AQUI + 'assets/icones/icones.js' });
    s.onload = r; s.onerror = () => { console.error('icones.js não carregou', s.src); r(); }; document.head.appendChild(s);
  }).then(() => Promise.all([...new Set(F.layers.filter(L => L.type === 'icone').map(imagemIcone))].map(pronta)));
  window.READY = Promise.all([map, ...Object.values(IMG), ...Object.values(TILE)].map(pronta).concat(icones)).then(() => seek(0));
  window.READY.catch(erro => { tc.textContent = erro.message; tc.id = 'erro'; console.error(erro.message); });
})();
