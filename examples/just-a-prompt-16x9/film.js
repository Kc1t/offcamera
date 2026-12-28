const DUR = 17.4, { clamp, lerp, ease, MONO, SANS, text } = window.SCENE_KIT;
const A = n => 'assets/' + n, VID = { type: 'screen', size: [600, 1140] };
const Q = BOARD.build({
  start: 'v1', screen: [1920, 1080], zoomBase: .84, fullScreen: true, wall: true, focusY: 540, pace: .6,
  cards: [
    { id: 'claude', pos: [1500, 420], type: 'logo', size: [620, 640], src: A('claude-code.svg'), caption: 'Claude Code', pinDy: 0 },
    { id: 'codex', pos: [2500, 420], type: 'logo', size: [620, 640], src: A('codex.svg'), caption: 'Codex' },
    { id: 'agy', pos: [3500, 420], type: 'logo', size: [620, 640], src: A('antigravity.svg'), caption: 'Antigravity' },
    { id: 'prompt', pos: [2500, 1270], type: 'prompt', size: [1420, 480], prompts: [
      { at: at('só') - .1, text: 'Faz um short sobre o vulcão que deixou Tonga sem internet', typeSpeed: 85 },
      { at: at('pessoa') + .05, text: 'Agora um sobre o roubo de dados de um banco', typeSpeed: 66 }] },
    { ...VID, id: 'v1', pos: [1300, 2330], src: A('tonga.jpg'), logo: A('youtube.svg'), caption: 'Shorts' },
    { ...VID, id: 'v2', pos: [2100, 2330], src: A('iceberg.jpg'), logo: A('logo-tiktok.svg'), caption: 'TikTok', phase: 1 },
    { ...VID, id: 'v3', pos: [2900, 2330], src: A('xz.jpg'), logo: A('logo-instagram.svg'), caption: 'Reels', phase: .4 },
    { ...VID, id: 'v4', pos: [4500, 2330], src: A('capital2.jpg'), logo: A('youtube.svg'), caption: 'Shorts', phase: -(at('sai') - .25), enter: at('sai') - .25 },
    { ...VID, id: 'v0', pos: [500, 2330], src: A('tonga2.jpg'), logo: A('logo-instagram.svg'), caption: 'Reels' },
    { ...VID, id: 'v5', pos: [3700, 2330], src: A('iceberg2.jpg'), logo: A('logo-tiktok.svg'), caption: 'TikTok', phase: .8 },
    { id: 'onda', pos: [4350, 1270], type: 'wave', size: [1000, 560] },
  ],
  steps: [
    { t: at('TikTok') + .1, focus: 'v2', dur: .32 },
    { t: at('Reels') + .1, focus: 'v3', dur: .32 },
    { t: at('só') + .12, focus: 'prompt', dur: .4, zoom: 1.1 },
    { t: at('câmera,') + .1, focus: 'v2', dur: .55, zoom: .6, dy: -400 },
    { t: at('assistido'), focus: 'v1', dur: .7, zoom: 1.02 },
    { t: at('Claude') + .1, focus: 'claude', dur: .65, zoom: 1.25 },
    { t: at('Codex,') + .1, focus: 'codex', dur: .36, zoom: 1.25 },
    { t: at('Antigravity.') + .1, focus: 'agy', dur: .36, zoom: 1.25 },
    { t: at('escreve') - .05, focus: 'prompt', dur: .45, zoom: 1.1 },
    { t: at('sai') + .1, focus: 'v4', dur: .45 },
    { t: at('voz') - .1, focus: 'onda', dur: .6, zoom: 1.15 },
    { t: at('vídeo', 2) + .6, overview: true, dur: .8 },
  ],
  threads: [
    { from: 'prompt', to: 'v1', t: at('câmera,') - .05, dur: .4 },
    { from: 'prompt', to: 'v2', t: at('microfone,') - .05, dur: .4 },
    { from: 'prompt', to: 'v3', t: at('editor.') - .05, dur: .4 },
    { from: 'claude', to: 'prompt', t: at('Claude') + .3, dur: .4 },
    { from: 'codex', to: 'prompt', t: at('Codex,') + .3, dur: .4 },
    { from: 'agy', to: 'prompt', t: at('Antigravity.') + .3, dur: .5 },
    { from: 'prompt', to: 'v4', t: at('sai') - .4, dur: .5 },
  ],
});
const T0 = at('vídeo', 2) - .05, LOG = [
  { t: T0 + .5, p: '>', s: 'Faz a abertura do vídeo', color: '#f1ede4' }, { t: T0 + .85, p: '●', s: 'Write(film.js)' },
  { t: T0 + 1.2, p: '●', s: 'Bash(node voz/narrar.mjs)' }, { t: T0 + 1.55, p: '└', s: '65 palavras, 1 voz', color: '#9c968b' },
  { t: T0 + 1.85, p: '●', s: 'Bash(node render.mjs)' }, { t: T0 + 2.2, p: '└', s: '522 quadros', color: '#9c968b' },
];
function scene(g, t, K) {
  const u = ease.inOut(clamp((t - T0) / .7)); if (u <= 0) return Q.scene(g, t, K);
  const X = lerp(0, 800, u), Y = lerp(0, 190, u), S = lerp(1, 1060 / 1920, u);
  g.fillStyle = '#191817'; g.fillRect(0, 0, 1920, 1080);
  const a = clamp((u - .55) / .45), v = ease.inOut(clamp((t - at('Pelo') + .1) / .45));
  g.save(); g.globalAlpha = a;
  const im = K.IMG[A('claude-code.svg')], some = 1 - clamp((t - at('Pelo') + .12) / .22);
  g.globalAlpha = a * some;
  text(g, 'Claude Code', 254, 173, 72, { color: '#f1ede4', outline: false, font2: MONO, weight: 700, align: 'left' });
  LOG.forEach((l, k) => { if (t < l.t) return; const y = 380 + k * 82, s = l.s.slice(0, Math.floor((t - l.t) * 60)); text(g, l.p, 74, y, 42, { color: l.p === '●' ? '#7fc58a' : l.p === '>' ? '#d97757' : '#9c968b', outline: false, font2: MONO, weight: 700, align: 'left' }); text(g, s, 122, y, 42, { color: l.color || '#e4dfd4', outline: false, font2: MONO, weight: 700, align: 'left' }); });
  const n = 150, w0 = 800, W = 1060, yb = 905, pos = t / DUR;
  for (let k = 0; k < n; k++) { const i = Math.floor(k / n * DUR * 30); let m = 0; for (let j = 0; j < 5; j++) m = Math.max(m, (window.ENVELOPE.v[i + j] || 0) ** 2); const h = Math.max(4, m * 120); g.fillStyle = k / n <= pos ? '#d97757' : '#4b4843'; g.fillRect(w0 + k * W / n, yb - h / 2, W / n - 2.5, h); }
  g.restore();
  const lw = lerp(150, 470, v), px = lerp(145, 960, v), py = lerp(170, 500, v); g.save(); g.globalAlpha = a; g.drawImage(im, px - lw / 2, py - lw / 2, lw, lw); g.restore();
  if (v > 0) { g.save(); g.globalAlpha = ease.out(clamp((t - at('Claude', 2) + .02) / .25)); text(g, 'Claude', 960, 790, 130, { color: '#f1ede4', outline: false, weight: 800 }); g.restore(); }
  if (some <= 0) return;
  g.save(); g.globalAlpha = some; g.beginPath(); g.rect(X, Y, 1920 * S, 1080 * S); g.clip(); g.translate(X, Y); g.scale(S, S); Q.scene(g, t, K); g.restore();
}
window.FILM = { format: '16:9', locale: 'pt-BR', fps: 30, duration: DUR, audio: 'voiceover.mp3', vignette: false, captions: [], footer: {},
  preload: [...new Set([...Q.preload, ...['tonga.jpg', 'iceberg.jpg', 'xz.jpg', 'capital2.jpg', 'tonga2.jpg', 'iceberg2.jpg', 'youtube.svg', 'logo-tiktok.svg', 'logo-instagram.svg', 'claude-code.svg', 'codex.svg', 'antigravity.svg'].map(A)])], scene, layers: [] };
