// Flat cartoon characters drawn in code. Every frame depends only on time, so seeking is exact.
// Units: a person is about 690 tall, y = 0 is the ground, up is negative. Weights: 46 limb, 22 band, 11 line.
(() => {
  const { W, H, clamp01, noise } = window.Explainer;
  const LIMB = 46, BAND = 22, LINE = 11, INK = '#33363d', PI = Math.PI;
  const SKIN = { light: '#ffd3b5', tan: '#e9ab7c', brown: '#b9764a', dark: '#7d4c31' };
  const smooth = p => p * p * (3 - 2 * p), lerp = (a, b, p) => a + (b - a) * p;

  function shade(hex, k = -.18) {
    const n = parseInt(hex.slice(1), 16), to = k < 0 ? 0 : 255, p = Math.abs(k);
    return '#' + [n >> 16, n >> 8 & 255, n & 255].map(c => Math.round(lerp(c, to, p)).toString(16).padStart(2, '0')).join('');
  }

  // ---------- primitives ----------
  function block(g, x, y, w, h, r, color) { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }
  function dot(g, x, y, r, color) { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, PI * 2); g.fill(); }
  function line(g, points, color, w = LINE, cap = 'round') {
    g.strokeStyle = color; g.lineWidth = w; g.lineCap = cap; g.lineJoin = 'round';
    g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
  }
  function curve(g, x, y, r, from, to, color, w = LINE) {
    g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r, from, to); g.stroke();
  }
  // Closed shape with rounded corners. Points: [x, y] or [x, y, radius].
  function trace(g, points, r = 24) {
    const n = points.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    g.beginPath(); g.moveTo(...mid(points[n - 1], points[0]));
    points.forEach((p, i) => g.arcTo(p[0], p[1], ...mid(p, points[(i + 1) % n]), p[2] ?? r));
    g.closePath();
  }
  function shape(g, points, r, color) { trace(g, points, r); g.fillStyle = color; g.fill(); }
  function inside(g, path, paint) { g.save(); path(); g.clip(); paint(); g.restore(); }
  function placed(g, x, y, scale, paint, turn = 0) {
    const [sx, sy] = Array.isArray(scale) ? scale : [scale, scale];
    g.save(); g.translate(x, y); if (turn) g.rotate(turn * PI / 180); g.scale(sx, sy); paint(); g.restore();
  }

  // ---------- acting: poses and moods ----------
  // Hands: [x, y, bend] from the middle of the shoulders; bend says which side the elbow goes to.
  const POSES = {
    rest: { l: [-98, 196, .5], r: [98, 196, -.5] },
    hips: { l: [-74, 158, 1], r: [74, 158, -1] },
    wave: { l: [-98, 196, .5], r: [186, -128, -1], hr: 'open' },
    point: { l: [-74, 158, 1], r: [282, -34, -.6], hr: 'point' },
    up: { l: [-74, 158, 1], r: [132, -196, -.7], hr: 'point' },
    think: { l: [22, 132, .9], r: [36, -6, 1], front: true, tilt: 5 },
    shrug: { l: [-178, -8, -1], r: [178, -8, 1], hl: 'open', hr: 'open', tilt: -6 },
    cheer: { l: [-150, -196, .8], r: [150, -196, -.8], hl: 'open', hr: 'open' },
    scared: { l: [-96, -20, -1], r: [96, -20, 1], hl: 'open', hr: 'open', front: true, lean: -5 },
    mouth: { l: [-98, 196, .5], r: [34, -34, 1], front: true },
    stretch: { l: [-168, -196, .8], r: [176, -176, -.8], tilt: -5 },
    hold: { l: [-62, 122, .95], r: [62, 122, -.95] },
    show: { l: [-98, 196, .5], r: [204, 16, .75], hr: 'open' },
    facepalm: { l: [-98, 196, .5], r: [30, -112, 1], hr: 'open', front: true, tilt: 8, lean: 3 },
  };
  // Brows: [raise, turn] for left and right. A positive turn lowers the inner end of the left brow.
  const MOODS = {
    calm: { lid: .16, brows: [0, 0, 0, 0], mouth: 'smile' },
    happy: { cheek: .24, brows: [8, -5, 8, 5], mouth: 'grin' },
    laugh: { shut: 'up', brows: [8, -8, 8, 8], mouth: 'laugh' },
    curious: { brows: [14, -8, -2, 0], mouth: 'small', tilt: 6 },
    skeptical: { lid: .36, brows: [14, -8, -6, -6], mouth: 'side' },
    proud: { lid: .34, cheek: .16, brows: [6, 0, 6, 0], mouth: 'smirk' },
    worried: { lid: .08, brows: [10, -20, 10, 20], mouth: 'frown' },
    sad: { lid: .28, brows: [2, -22, 2, 22], mouth: 'frown', tilt: -5 },
    angry: { lid: .2, brows: [-8, 18, -8, -18], mouth: 'flat' },
    shocked: { brows: [16, -4, 16, 4], mouth: 'o', pupil: .78 },
    sleepy: { lid: .54, brows: [2, -6, 2, 6], mouth: 'flat', tilt: 6 },
    yawn: { shut: 'down', brows: [10, -16, 10, 16], mouth: 'yawn', tilt: -7 },
  };
  const LOOKS = { viewer: [0, 0], left: [-1, .1], right: [1, .1], up: [0, -1], down: [0, 1], 'up-left': [-.8, -.8], 'up-right': [.8, -.8], 'down-left': [-.8, .8], 'down-right': [.8, .8] };

  // Arrival with one small overshoot, then still.
  const arrive = u => u <= 0 ? 0 : 1 - Math.exp(-13 * u) * (Math.cos(15 * u) + .55 * Math.sin(15 * u));

  // Beats: [time, { pose, mood, look, x, jump, talk }]. Each one inherits what it does not mention.
  function plan(beats, start) {
    let last = { pose: 'rest', mood: 'calm', look: 'viewer', ...start };
    return beats.map(([time, change], k) => {
      if (!Number.isFinite(time) || (k && time < beats[k - 1][0])) throw new Error('Character beats out of order at ' + time);
      const state = { ...last, jump: 0, ...change };
      if (!POSES[state.pose]) throw new Error('Unknown pose: ' + state.pose + '. Use ' + Object.keys(POSES).join(', '));
      if (!MOODS[state.mood]) throw new Error('Unknown mood: ' + state.mood + '. Use ' + Object.keys(MOODS).join(', '));
      if (typeof state.look === 'string' && !LOOKS[state.look]) throw new Error('Unknown look: ' + state.look);
      const moved = state.pose !== last.pose, changed = state.mood !== last.mood;
      last = state;
      return { time, state, moved, changed };
    });
  }
  function follow(list, T, pick, delay = 0) {
    let value = pick(list[0].state);
    for (let k = 1; k < list.length && list[k].time + delay <= T; k++) {
      const until = Math.min(T, list[k + 1] ? list[k + 1].time + delay : T), p = arrive(until - list[k].time - delay), to = pick(list[k].state);
      value = value.map((v, i) => lerp(v, to[i], p));
    }
    return value;
  }
  function acting(beats, T, start, seed) {
    const list = plan(beats?.length ? beats : [[0, {}]], start), now = list.findLast(b => b.time <= T) ?? list[0];
    const hand = side => s => { const h = POSES[s.pose][side]; return [h[0], h[1], h[2]]; };
    let squash = 0, jump = 0, blink = false;
    for (const b of list.slice(1)) {
      const u = T - b.time;
      if (b.moved || b.state.jump) squash += u < -.13 || u > .7 ? 0 : u < 0 ? .75 * smooth((u + .13) / .13) : .75 * Math.exp(-13 * u) * Math.cos(19 * u);
      if (b.changed && u > -.08 && u < .05) blink = true;
      if (b.state.jump && u > 0 && u < .52) jump = b.state.jump * 4 * (u / .52) * (1 - u / .52);
      if (b.state.jump && u >= .52 && u < 1) squash += .8 * Math.exp(-12 * (u - .52)) * Math.cos(16 * (u - .52));
    }
    const beatBlink = (T + seed * 1.7) % (2.6 + (seed % 5) * .22);
    if (beatBlink < .11) blink = true;
    const mood = MOODS[now.state.mood], pose = POSES[now.state.pose];
    const tilt = follow(list, T, s => [(POSES[s.pose].tilt ?? 0) + (MOODS[s.mood].tilt ?? 0), POSES[s.pose].lean ?? 0], .03);
    return {
      since: T - now.time, state: now.state, mood, pose, blink, jump, squash, tilt: tilt[0], lean: tilt[1],
      left: follow(list, T, hand('l'), .05), right: follow(list, T, hand('r')),
      look: follow(list, T, s => typeof s.look === 'string' ? LOOKS[s.look] : s.look),
    };
  }

  // ---------- mouth in sync with the narration ----------
  const VOWEL = { a: 'ah', e: 'ee', i: 'ee', o: 'oh', u: 'oh' };
  function speechShape(T, speaker) {
    const word = window.WORDS.findLast(p => p.i <= T);
    if (!word || T > word.f || (speaker !== undefined && speaker !== true && word.speaker !== speaker)) return 'closed';
    const letters = [...(word.w ?? word.p).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')];
    const letter = letters[Math.min(letters.length - 1, Math.floor((T - word.i) / Math.max(.05, word.f - word.i) * letters.length))];
    return VOWEL[letter] ?? ('mbp'.includes(letter) ? 'closed' : /\d/.test(letter) ? 'ah' : 'mid');
  }

  function openMouth(g, x, y, w, h, teeth = true) {
    const path = () => { g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, Math.min(w, h) / 2); };
    inside(g, path, () => {
      g.fillStyle = '#6d1f2c'; g.fillRect(x - w, y - h, w * 2, h * 2);
      dot(g, x + 3, y + h / 2 + w * .1, w * .36, '#f2737f');
      if (teeth) { g.fillStyle = '#fff'; g.fillRect(x - w, y - h / 2 - 2, w * 2, Math.min(13, h * .3)); }
    });
  }
  function halfMouth(g, x, y, w, h) {
    inside(g, () => { g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y); g.bezierCurveTo(x + w / 2, y + h * 1.25, x - w / 2, y + h * 1.25, x - w / 2, y); g.closePath(); }, () => {
      g.fillStyle = '#6d1f2c'; g.fillRect(x - w, y - 2, w * 2, h * 2);
      dot(g, x + 4, y + h * 1.06, w * .3, '#f2737f');
      g.fillStyle = '#fff'; g.fillRect(x - w, y - 2, w * 2, 14);
    });
  }
  function mouth(g, kind, x, y, open, lip) {
    const s = Math.sin, c = lip;
    if (kind === 'yawn') return openMouth(g, x, y + 16 * open, 30 + 34 * open, 12 + 74 * open, open > .4);
    if (kind === 'smile') return curve(g, x, y - 26, 34, PI * .28, PI * .72, c);
    if (kind === 'small') return curve(g, x + 4, y - 12, 18, PI * .22, PI * .78, c);
    if (kind === 'smirk') return curve(g, x + 6, y - 28, 38, PI * .22, PI * .6, c);
    if (kind === 'side') return line(g, [[x - 14, y + 5], [x + 22, y - 5]], c);
    if (kind === 'flat' || kind === 'closed') return line(g, [[x - 18, y], [x + 18, y]], c);
    if (kind === 'frown') return curve(g, x, y + 27, 30, PI * 1.24, PI * 1.76, c);
    if (kind === 'grin') return halfMouth(g, x, y - 12, 66, 28);
    if (kind === 'laugh') return halfMouth(g, x, y - 16, 78, 44);
    if (kind === 'o') return openMouth(g, x, y + 6, 40, 52, false);
    if (kind === 'ah') return openMouth(g, x, y + 4, 50, 42);
    if (kind === 'ee') return openMouth(g, x, y, 56, 24);
    if (kind === 'oh') return openMouth(g, x, y + 2, 32, 34, false);
    if (kind === 'mid') return openMouth(g, x, y, 42, 18);
  }

  // ---------- face ----------
  function eye(g, x, y, a, side, skin, size = 1) {
    const w = 54 * size, h = 74 * size, dark = shade(skin), { mood, blink } = a;
    if (blink || mood.shut) {
      const happy = mood.shut === 'up' && !blink;
      return happy ? curve(g, x, y + 18, 24 * size, PI * 1.2, PI * 1.8, INK) : curve(g, x, y - 12, 25 * size, PI * .24, PI * .76, INK);
    }
    inside(g, () => { g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, w / 2); }, () => {
      g.fillStyle = '#fff'; g.fillRect(x - w, y - h, w * 2, h * 2);
      const k = mood.pupil ?? 1, pw = 28 * size * k, ph = 38 * size * k, px = x + a.look[0] * 11 * size, py = y + 3 + a.look[1] * 15 * size;
      block(g, px - pw / 2, py - ph / 2, pw, ph, pw / 2, INK);
      dot(g, px + pw * .2, py - ph * .24, 6 * size, '#fff');
      if (mood.lid) { g.fillStyle = dark; g.fillRect(x - w, y - h, w * 2, h * (.5 + mood.lid)); }
      if (mood.cheek) dot(g, x, y + h * (1.32 - mood.cheek), h * .82, skin);
    });
  }
  function brow(g, x, y, [raise, turn], color) {
    placed(g, x, y - raise, 1, () => { g.strokeStyle = color; g.lineWidth = BAND; g.lineCap = 'round'; g.beginPath(); g.moveTo(-15, 2); g.quadraticCurveTo(0, -7, 15, 2); g.stroke(); }, turn);
  }

  const HAIR = {
    short: { back: (g, w, h, c) => block(g, -w / 2 - 10, -h - 16, w + 20, h * .62, [70, 70, 20, 20], c),
      front: (g, w, h, c) => shape(g, [[-w / 2 - 10, -h - 16, 60], [w / 2 + 10, -h - 16, 60], [w / 2 + 10, -h + 76, 8], [w / 2 - 12, -h + 76, 8], [w / 2 - 16, -h + 22, 22], [-w / 2 + 16, -h + 30, 22], [-w / 2 + 12, -h + 76, 8], [-w / 2 - 10, -h + 76, 8]], 20, c) },
    spiky: { front: (g, w, h, c) => shape(g, [[-w / 2 - 12, -h + 78, 8], [-w / 2 - 20, -h - 14, 12], [-w * .28, -h - 6, 8], [-w * .16, -h - 48, 12], [w * .1, -h - 14, 8], [w * .3, -h - 46, 12], [w / 2 + 16, -h - 4, 12], [w / 2 + 12, -h + 72, 8], [w / 2 - 12, -h + 66, 8], [w / 2 - 20, -h + 22, 14], [0, -h + 34, 16], [-w / 2 + 20, -h + 22, 14], [-w / 2 + 12, -h + 74, 8]], 12, c) },
    long: { covered: true, back: (g, w, h, c) => block(g, -w / 2 - 28, -h - 18, w + 56, h + 92, [98, 98, 44, 44], c),
      front: (g, w, h, c) => { inside(g, () => { g.beginPath(); g.roundRect(-w / 2 - 28, -h - 18, w + 56, 130, [98, 98, 0, 0]); }, () => { g.fillStyle = c; g.beginPath(); g.moveTo(-w, -h - 40); g.lineTo(w, -h - 40); g.lineTo(w, -h + 112); g.lineTo(w / 2 - 6, -h + 112); g.quadraticCurveTo(w / 2 - 14, -h + 40, -w * .1, -h + 26); g.quadraticCurveTo(-w / 2 + 8, -h + 52, -w / 2 + 6, -h + 112); g.lineTo(-w, -h + 112); g.fill(); }); } },
    bun: { back: (g, w, h, c) => { dot(g, 0, -h - 42, 46, shade(c)); block(g, -w / 2 - 12, -h - 18, w + 24, h * .66, [84, 84, 30, 30], c); },
      front: (g, w, h, c) => inside(g, () => { g.beginPath(); g.roundRect(-w / 2 - 12, -h - 18, w + 24, 104, [84, 84, 0, 0]); }, () => { g.fillStyle = c; g.beginPath(); g.moveTo(-w, -h - 40); g.lineTo(w, -h - 40); g.lineTo(w, -h + 100); g.lineTo(w / 2 - 8, -h + 100); g.quadraticCurveTo(w / 2 - 20, -h + 28, 0, -h + 28); g.quadraticCurveTo(-w / 2 + 20, -h + 28, -w / 2 + 8, -h + 100); g.lineTo(-w, -h + 100); g.fill(); }) },
    curly: { back: (g, w, h, c) => { for (const [x, y] of [[-.62, -.5], [.62, -.5], [-.66, -.74], [.66, -.74]]) dot(g, x * w, y * h, 40, c); },
      front: (g, w, h, c) => { for (const [x, y] of [[-.56, -.86], [-.36, -1.04], [-.06, -1.12], [.24, -1.07], [.5, -.92], [-.18, -.92], [.14, -.94]]) dot(g, x * w, y * h, 42, c); } },
    bob: { covered: true, back: (g, w, h, c) => block(g, -w / 2 - 26, -h - 18, w + 52, h + 8, [94, 94, 30, 30], c),
      front: (g, w, h, c) => { block(g, -w / 2 - 26, -h - 18, w + 52, 52, [94, 94, 14, 14], c); block(g, -w / 2 - 26, -h + 20, 38, h - 40, 16, c); block(g, w / 2 - 12, -h + 20, 38, h - 40, 16, c); } },
    bald: { back: (g, w, h, c) => { block(g, -w / 2 - 14, -h * .72, 34, h * .36, 16, c); block(g, w / 2 - 20, -h * .72, 34, h * .36, 16, c); } },
    tuft: { front: (g, w, h, c) => { line(g, [[-4, -h + 8], [-22, -h - 30]], c, BAND); line(g, [[0, -h + 6], [10, -h - 40]], c, BAND); line(g, [[6, -h + 8], [36, -h - 22]], c, BAND); } },
  };

  // Everything a person can wear or have. Change these to invent a cast.
  const PERSON = { skin: 'tan', hair: 'short', hairColor: '#4a2f27', top: '#2f8fe0', legs: '#34406b', shoes: '#33363d', sleeves: 'long', width: 164, torso: 214, leg: 124, headW: 170, headH: 206, seed: 1 };

  function person(g, T, who, { x = 960, y = 940, scale = 1, flip = false, beats = [], walk, talk, ...start } = {}) {
    const p = { ...PERSON, ...who }, skin = SKIN[p.skin] ?? p.skin, dark = shade(skin), sleeve = shade(p.top, -.13);
    const a = acting(beats, T, start, p.seed), side = flip ? -1 : 1;
    a.look = [a.look[0] * side, a.look[1]];
    let feet = [[0, 0], [0, 0]], bob = 0, at = x;
    if (walk) {
      const [t0, x0, t1] = walk, q = clamp01((T - t0) / (t1 - t0)), stride = 210;
      at = lerp(x0, x, q);
      if (q > 0 && q < 1) {
        const phase = Math.abs(at - x0) / scale / stride, dir = Math.sign(x - x0) * side, soft = Math.min(1, Math.min(q, 1 - q) * 9);
        feet = [0, .5].map(o => { const f = (phase + o) % 1; return f < .5 ? [dir * lerp(stride / 4, -stride / 4, f * 2) * soft, 0] : [dir * lerp(-stride / 4, stride / 4, f * 2 - 1) * soft, -34 * Math.sin((f * 2 - 1) * PI) * soft]; });
        bob = -9 * Math.abs(Math.sin(phase * PI * 2)) * soft;
        const swing = Math.sin(phase * PI * 2) * 62 * soft * dir;
        a.left[0] += swing * .8; a.right[0] += swing * .8;
      }
    }
    const q = a.squash, wide = 1 + .09 * q, hip = -p.leg + 26 * Math.max(-.4, q) + bob, w = p.width * wide;
    const neck = hip - p.torso * (1 - .07 * q), arm = p.torso * .56, shoulder = w / 2 - 20;

    placed(g, at, y - a.jump * scale, [scale * side, scale], () => {
      const kid = p.leg < 100, legW = kid ? 40 : LIMB, spread = w * .25;
      for (const [k, s] of [[0, -1], [1, 1]]) {
        const fx = s * spread + feet[k][0] + (a.jump ? s * 16 : 0), fy = feet[k][1] - (a.jump ? 4 : 0);
        line(g, [[s * spread, hip - 20], [fx, fy - 30]], p.legs, legW, 'butt');
        block(g, fx - 36 + s * 7, fy - 24, 76, 24, 12, p.shoes);
      }
      g.save(); g.translate(0, hip); g.rotate(a.lean * PI / 180); g.translate(0, -hip);
      const style = HAIR[p.hair] ?? {}, top = p.headH;
      const head = paint => { g.save(); g.translate(0, neck + 6); g.rotate(a.tilt * PI / 180); g.translate(0, 8 * q); paint(); g.restore(); };
      head(() => style.back?.(g, p.headW, top, p.hairColor));

      // torso
      const body = p.dress ? [[-w * .36, neck, 50], [w * .36, neck, 50], [w * .64, hip + 34, 26], [-w * .64, hip + 34, 26]] : [[-w / 2, neck, 54], [w / 2, neck, 54], [w * .47, hip + 10, 24], [-w * .47, hip + 10, 24]];
      block(g, -23, neck - 40, 46, 70, 0, dark);
      inside(g, () => trace(g, body, 30), () => {
        g.fillStyle = p.top; g.fillRect(-w, neck - 10, w * 2, 400);
        dot(g, 0, neck - 6, 38, dark);
        if (p.stripes) for (let s = neck + 74; s < hip; s += 56) { g.fillStyle = p.stripes; g.fillRect(-w, s, w * 2, BAND); }
        if (p.coat) { g.fillStyle = p.coat; g.beginPath(); g.moveTo(-w, neck - 10); g.lineTo(-34, neck - 10); g.lineTo(-8, hip + 40); g.lineTo(-w, hip + 40); g.moveTo(w, neck - 10); g.lineTo(34, neck - 10); g.lineTo(8, hip + 40); g.lineTo(w, hip + 40); g.fill(); }
        if (p.tie) { shape(g, [[-13, neck + 26], [13, neck + 26], [20, neck + 128], [0, neck + 150], [-20, neck + 128]], 5, p.tie); }
      });
      const armColor = p.coat ? shade(p.coat, -.09) : sleeve;

      const drawArm = (s, target, hand) => {
        const sx = s * shoulder, sy = neck + 34, len = arm, reach = p.torso / 214;
        let dx = target[0] * reach - sx, dy = neck + 24 + target[1] * reach - sy, d = Math.hypot(dx, dy) || 1;
        const limit = len * 1.985, k = Math.min(1, limit / d); dx *= k; dy *= k; d *= k;
        const bone = Math.min(len, Math.max(d * .74, len * .74));
        const off = Math.sqrt(Math.max(0, bone * bone - d * d / 4)) * target[2];
        const ex = sx + dx / 2 - dy / d * off, ey = sy + dy / 2 + dx / d * off, hx = sx + dx, hy = sy + dy;
        const la = Math.hypot(ex - sx, ey - sy) || 1, lb = Math.hypot(hx - ex, hy - ey) || 1;
        const half = Math.acos(Math.max(-1, Math.min(1, ((sx - ex) * (hx - ex) + (sy - ey) * (hy - ey)) / la / lb))) / 2;
        const radius = Math.min(52, Math.min(la, lb) * .82 * Math.tan(half));
        const path = () => { g.beginPath(); g.moveTo(sx, sy); g.arcTo(ex, ey, hx, hy, radius); g.lineTo(hx, hy); };
        g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = kid ? 38 : LIMB;
        const angle = Math.atan2(hy - ey, hx - ex);
        if (p.sleeves === 'short') {
          g.strokeStyle = skin; path(); g.stroke();
          const mx = lerp(sx, ex, .62), my = lerp(sy, ey, .62);
          g.strokeStyle = armColor; g.lineWidth += 6; g.lineCap = 'butt'; g.beginPath(); g.moveTo(sx, sy); g.lineTo(mx, my); g.stroke(); dot(g, sx, sy, g.lineWidth / 2, armColor);
        } else {
          g.lineCap = 'butt'; g.strokeStyle = armColor; path(); g.stroke(); dot(g, sx, sy, g.lineWidth / 2, armColor);
        }
        placed(g, hx, hy, kid ? .84 : 1, () => {
          if (hand === 'open') { for (const [fx, fy] of [[-24, -43], [0, -52], [24, -43]]) line(g, [[fx * .4, -6], [fx, fy]], skin, BAND); line(g, [[0, 4], [-s * 42, -12]], skin, BAND); }
          if (hand === 'point') { line(g, [[0, -4], [0, -58]], skin, BAND); }
          dot(g, 0, 0, 29, skin);
        }, angle * 180 / PI + 90);
      };
      const arms = () => { drawArm(-1, a.left, a.pose.hl); drawArm(1, a.right, a.pose.hr); };
      if (!a.pose.front) arms();

      // head
      const open = a.mood.mouth === 'yawn' ? smooth(clamp01(a.since / .45)) * (1 - smooth(clamp01((a.since - (a.state.yawn ?? 1.5)) / .3))) : 0;
      const hw = p.headW, hh = p.headH + 20 * open, turn = a.look[0] * 9, nod = a.look[1] * 5;
      head(() => {
      if (!style.covered) { dot(g, -hw / 2 - 4 - turn * .4, -top * .44, 25, dark); dot(g, hw / 2 + 4 - turn * .4, -top * .44, 25, skin); }
      block(g, -hw / 2, -top, hw, hh + 6, [64, 64, p.jaw ?? 76, p.jaw ?? 76], skin);
      style.front?.(g, hw, top, p.hairColor);
      if (p.cap) { block(g, -hw / 2 - 12, -top - 26, hw + 24, 92, [70, 70, 8, 8], p.cap); block(g, -6 + turn, -top + 44, hw * .72, BAND, 11, shade(p.cap)); }
      if (p.hat) { shape(g, [[-hw * .47, -top + 26, 10], [-hw * .4, -top - 78, 40], [0, -top - 58, 30], [hw * .4, -top - 78, 40], [hw * .47, -top + 26, 10]], 20, p.hat); block(g, -hw * .47, -top - 6, hw * .94, 34, 0, shade(p.hat, -.35)); block(g, -hw / 2 - 48, -top + 18, hw + 96, 28, 14, p.hat); }
      g.save(); g.translate(turn, nod);
      const ey = -top * .455, gap = hw * .2, browColor = p.browColor ?? (p.hair === 'bald' || p.hairColor === '#cfd4da' ? shade(p.hairColor, -.2) : p.hairColor);
      if (p.beard) { g.save(); g.translate(-turn, -nod); inside(g, () => { g.beginPath(); g.roundRect(-hw / 2, -top, hw, hh + 6, [64, 64, 76, 76]); }, () => { g.fillStyle = p.beard; g.beginPath(); g.moveTo(-hw, -top * .4); g.lineTo(-hw / 2 + 20, -top * .4); g.quadraticCurveTo(-hw * .3, -top * .24, 0, -top * .27); g.quadraticCurveTo(hw * .3, -top * .24, hw / 2 - 20, -top * .4); g.lineTo(hw, -top * .4); g.lineTo(hw, 60); g.lineTo(-hw, 60); g.fill(); }); g.restore(); }
      if (p.blush) { dot(g, -hw * .33, -top * .27, 17, p.blush); dot(g, hw * .33, -top * .27, 17, p.blush); }
      eye(g, -gap, ey, a, -1, skin); eye(g, gap, ey, a, 1, skin);
      const b = a.mood.brows, by = ey - 52;
      brow(g, -gap - 2, by, [b[0], b[1]], browColor); brow(g, gap + 2, by, [b[2], b[3]], browColor);
      block(g, -12 + turn * .35, ey + 10, 24, 40, 12, dark);
      if (p.glasses) { g.strokeStyle = p.glasses; g.lineWidth = LINE; for (const s of [-1, 1]) { g.beginPath(); g.roundRect(s * gap - 37, ey - 40, 74, 80, 34); g.stroke(); } }
      const talking = talk !== undefined && talk !== false && a.state.talk !== false && a.mood.mouth !== 'yawn';
      const spoken = talking ? speechShape(T, talk) : 'closed';
      mouth(g, spoken === 'closed' ? a.mood.mouth : spoken, 5 + turn * .3, -top * .165, open, p.beard ? shade(p.beard, -.45) : shade(skin, -.55));
      g.restore();
      });
      if (a.pose.front) arms();
      g.restore();
    });
    const hand = t => [at + t[0] * side * p.torso / 214 * scale, y - a.jump * scale + (neck + 24 + t[1] * p.torso / 214) * scale];
    return { x: at, y, scale, hands: { left: hand(a.left), right: hand(a.right) }, headX: at, headY: y + (neck - p.headH / 2) * scale, top: y + (neck - p.headH - 40) * scale };
  }

  // ---------- pets: dog and cat, sitting ----------
  const PET = { kind: 'dog', fur: '#e8a55c', light: '#fff1dc', ear: '#b87436', collar: '#e4504a', seed: 3 };
  function pet(g, T, who, { x = 960, y = 940, scale = 1, flip = false, beats = [], wag = true, ...start } = {}) {
    const p = { ...PET, ...who }, a = acting(beats, T, start, p.seed), side = flip ? -1 : 1, q = a.squash, dark = shade(p.fur, -.14);
    a.look = [a.look[0] * side, a.look[1]];
    const open = a.mood.mouth === 'yawn' ? smooth(clamp01(a.since / .4)) * (1 - smooth(clamp01((a.since - (a.state.yawn ?? 1.4)) / .3))) : 0;
    placed(g, x, y - a.jump * scale, [scale * side, scale], () => {
      const happy = wag && ['happy', 'laugh', 'curious'].includes(a.state.mood);
      placed(g, 92, -34, 1, () => { g.strokeStyle = dark; g.lineWidth = 40; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(70, -6, 78, -76); g.stroke(); }, happy ? 13 * Math.sin(T * 15) : 0);
      shape(g, [[-78, -250 + 18 * q, 60], [78, -250 + 18 * q, 60], [122 * (1 + .06 * q), 0, 56], [-122 * (1 + .06 * q), 0, 56]], 50, p.fur);
      inside(g, () => trace(g, [[-46, -250, 40], [46, -250, 40], [54, -40, 50], [-54, -40, 50]], 40), () => { g.fillStyle = p.light; g.fillRect(-100, -260, 200, 260); });
      for (const s of [-1, 1]) { line(g, [[s * 40, -120], [s * 40, -20]], dark, LIMB, 'round'); block(g, s * 40 - 36, -24, 72, 24, 12, p.light); }
      g.save(); g.translate(0, -238 + 22 * q); g.rotate(a.tilt * 1.4 * PI / 180);
      block(g, -66, -18, 132, BAND, 11, p.collar); dot(g, 0, 12, 15, '#ffd24a');
      const turn = a.look[0] * 10, nod = a.look[1] * 6;
      if (p.kind === 'cat') for (const s of [-1, 1]) { shape(g, [[s * 100, -150, 8], [s * 92, -262, 14], [s * 22, -190, 8]], 10, p.fur); shape(g, [[s * 84, -168, 6], [s * 80, -226, 8], [s * 44, -190, 6]], 6, p.ear); }
      block(g, -104, -196, 208, 190, [84, 84, 78, 78], p.fur);
      if (p.kind === 'dog') for (const s of [-1, 1]) placed(g, s * 88 - turn * .4, -176, 1, () => block(g, s < 0 ? -46 : -14, -8, 60, 128, [26, 26, 32, 32], p.ear), s * (-10 - 8 * q + (open ? -10 * open : 0)));
      g.save(); g.translate(turn, nod);
      if (p.kind === 'dog') inside(g, () => { g.beginPath(); g.roundRect(-16, -200, 32, 130, 16); }, () => { g.fillStyle = p.light; g.fillRect(-60, -200, 120, 200); });
      eye(g, -46, -112, a, -1, p.fur, .84); eye(g, 46, -112, a, 1, p.fur, .84);
      const chin = 26 * open;
      block(g, -60, -78, 120, 74 + chin, [40, 40, 44, 44], p.light);
      if (open > .02) openMouth(g, 0, -26 + 14 * open, 34 + 22 * open, 10 + 54 * open, false);
      else if (a.mood.mouth === 'grin' || a.mood.mouth === 'laugh') { halfMouth(g, 0, -38, 58, 24); }
      else { curve(g, -14, -42, 14, .1 * PI, .9 * PI, INK, 9); curve(g, 14, -42, 14, .1 * PI, .9 * PI, INK, 9); }
      block(g, -21, -78, 42, 28, 14, INK);
      if (p.kind === 'cat') for (const s of [-1, 1]) { line(g, [[s * 66, -48], [s * 112, -58]], INK, 6); line(g, [[s * 66, -34], [s * 112, -30]], INK, 6); }
      g.restore(); g.restore();
    });
    return { x, y, scale, headX: x, headY: y - 330 * scale, top: y - 440 * scale };
  }

  // ---------- places and props: quieter than the people ----------
  function place(g, { wall = '#cfe8ea', floor = '#efd9b8', base = '#ffffff', y = 860 } = {}) {
    g.fillStyle = wall; g.fillRect(0, 0, W, H);
    g.fillStyle = floor; g.fillRect(0, y, W, H - y);
    if (base) { g.fillStyle = base; g.fillRect(0, y - 24, W, 24); }
  }
  const PROPS = {
    rug: (g, { color = '#e0c295', w = 900 }) => block(g, -w / 2, -44, w, 88, 44, color),
    window: (g, { sky = '#a9dcf3', night }) => { block(g, -170, -300, 340, 300, 28, '#fff'); for (const s of [-1, 1]) inside(g, () => { g.beginPath(); g.roundRect(s < 0 ? -146 : 12, -276, 134, 252, 12); }, () => { g.fillStyle = night ? '#2f3f6e' : sky; g.fillRect(-200, -300, 400, 300); if (night) { dot(g, 76, -206, 32, '#ffe9a8'); dot(g, -90, -220, 6, '#fff'); dot(g, -50, -160, 5, '#fff'); } else { dot(g, -80, -20, 74, '#d8f0fa'); dot(g, 60, -10, 92, '#d8f0fa'); } }); block(g, -196, -14, 392, 30, 12, '#fff'); },
    plant: (g, { pot = '#e29a78', leaf = '#7dbb86' }) => { for (const [a, l] of [[-46, 190], [-20, 240], [8, 262], [34, 226], [58, 176]]) placed(g, 0, -112, 1, () => { g.fillStyle = a % 4 ? leaf : shade(leaf, -.1); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-46, -l * .55, 0, -l); g.quadraticCurveTo(46, -l * .55, 0, 0); g.fill(); }, a); shape(g, [[-62, -118, 8], [62, -118, 8], [46, 0, 16], [-46, 0, 16]], 12, pot); block(g, -74, -134, 148, 36, 12, shade(pot, -.1)); },
    lamp: (g, { color = '#ffd98a' }) => { block(g, -52, -20, 104, 20, 10, '#7f8694'); block(g, -6, -420, 12, 410, 6, '#7f8694'); shape(g, [[-52, -530, 14], [52, -530, 14], [92, -400, 14], [-92, -400, 14]], 14, color); },
    sofa: (g, { color = '#7fa7c9', w = 640 }) => { const d = shade(color, -.12); block(g, -w / 2, -290, w, 250, 50, d); block(g, -w / 2 + 40, -150, w - 80, 110, 26, color); block(g, -w / 2 - 34, -200, 90, 170, 42, color); block(g, w / 2 - 56, -200, 90, 170, 42, color); block(g, -w / 2 + 20, -34, 44, 34, 8, '#6a5444'); block(g, w / 2 - 64, -34, 44, 34, 8, '#6a5444'); },
    table: (g, { color = '#c98f5e', w = 520, h = 190 }) => { block(g, -w / 2 + 34, -h, 34, h, 8, shade(color, -.14)); block(g, w / 2 - 68, -h, 34, h, 8, shade(color, -.14)); block(g, -w / 2, -h - 30, w, 36, 14, color); },
    screen: (g, { w = 620, h = 380, stand = 90, color = '#2f343d', paint }) => { if (stand) { block(g, -18, -stand, 36, stand, 0, shade(color, .2)); block(g, -110, -18, 220, 18, 9, shade(color, .2)); } block(g, -w / 2, -stand - h, w, h, 26, color); inside(g, () => { g.beginPath(); g.roundRect(-w / 2 + 20, -stand - h + 20, w - 40, h - 40, 12); }, () => { g.save(); g.translate(0, -stand - 20); paint ? paint(g, w - 40, h - 40) : (g.fillStyle = '#7fc4e8', g.fillRect(-w, -h, w * 2, h * 2)); g.restore(); }); },
    laptop: (g, { color = '#aeb6c2' }) => { block(g, -120, -168, 240, 158, 16, shade(color, -.2)); block(g, -106, -154, 212, 130, 8, '#dff1fb'); block(g, -146, -14, 292, 16, 8, color); },
    shelf: (g, { color = '#c0a184', w = 300 }) => { block(g, -w / 2, 0, w, 22, 8, color); [['#e08a7c', 90], ['#f0c36a', 112], ['#7fb7c9', 80], ['#9aa8d8', 104]].forEach(([c, h], i) => block(g, -w / 2 + 30 + i * 40, -h, 32, h, 6, c)); },
    clock: (g, { hour = 3, minute = 0 }) => { dot(g, 0, 0, 74, '#fff'); curve(g, 0, 0, 74, 0, PI * 2, '#7f8694', 12); for (const [a, l] of [[(hour % 12 + minute / 60) * 30, 34], [minute * 6, 50]]) placed(g, 0, 0, 1, () => line(g, [[0, 0], [0, -l]], INK), a); },
    bed: (g, { color = '#8fb4dd', w = 700 }) => { block(g, -w / 2, -250, 40, 250, 14, '#a9785a'); block(g, w / 2 - 36, -150, 36, 150, 14, '#a9785a'); block(g, -w / 2 + 30, -130, w - 60, 80, 20, '#fff'); block(g, -w / 2 + 50, -186, 170, 76, 34, '#f4f7fb'); block(g, -w / 2 + 200, -164, w - 230, 116, 34, color); },
    tree: (g, { leaf = '#7fbf84' }) => { block(g, -20, -190, 40, 190, 10, '#a77c5b'); dot(g, -64, -250, 84, shade(leaf, -.08)); dot(g, 64, -250, 84, shade(leaf, -.08)); dot(g, 0, -320, 104, leaf); },
    building: (g, { color = '#c4cfe2', w = 260, h = 520, lit = '#fff3c4' }) => { block(g, -w / 2, -h, w, h + 4, [14, 14, 0, 0], color); for (let r = 0; r < Math.floor((h - 70) / 96); r++) for (let c = 0; c < Math.floor((w - 40) / 72); c++) block(g, -w / 2 + 36 + c * 72, -h + 40 + r * 96, 40, 56, 8, noise(r * 7 + c * 3 + w) > .55 ? lit : shade(color, -.1)); },
    cloud: (g, { color = '#ffffff' }) => { block(g, -130, -60, 260, 60, 30, color); dot(g, -44, -66, 56, color); dot(g, 42, -58, 44, color); },
    sun: (g, { color = '#ffd668' }) => { dot(g, 0, 0, 170, shade(color, .62)); dot(g, 0, 0, 124, shade(color, .36)); dot(g, 0, 0, 82, color); },
    mic: (g, { color = '#2f343d' }) => { block(g, -70, -18, 140, 18, 9, color); block(g, -7, -150, 14, 140, 0, color); block(g, -38, -270, 76, 132, 38, shade(color, .22)); for (const y of [-236, -210, -184]) line(g, [[-20, y], [20, y]], color, 8); },
    mug: (g, { color = '#e4604f' }) => { curve(g, 36, -40, 22, -PI / 2, PI / 2, color, 12); block(g, -40, -80, 78, 80, [8, 8, 22, 22], color); },
    phone: (g, { color = '#2f343d' }) => { block(g, -34, -64, 68, 128, 14, color); block(g, -26, -52, 52, 100, 6, '#9ed6f2'); },
  };
  function prop(g, name, { x = 960, y = 900, scale = 1, turn = 0, ...options } = {}) {
    if (!PROPS[name]) throw new Error('Unknown prop: ' + name + '. Use ' + Object.keys(PROPS).join(', '));
    placed(g, x, y, scale, () => PROPS[name](g, options), turn);
  }

  // ---------- camera and lettering ----------
  // Stops: [time, x, y, scale]. The camera travels in `dur` seconds and rests.
  function camera(g, T, stops, paint, dur = .5) {
    let v = stops[0].slice(1);
    for (const [time, ...to] of stops.slice(1)) { const p = smooth(clamp01((T - time) / dur)); v = v.map((n, i) => lerp(n, to[i], p)); }
    const [x, y, s] = v;
    // Never show past the edge of the stage.
    const cx = Math.min(W - W / 2 / s, Math.max(W / 2 / s, x)), cy = Math.min(H - H / 2 / s, Math.max(H / 2 / s, y));
    g.save(); g.translate(W / 2, H / 2); g.scale(s, s); g.translate(-cx, -cy); paint(); g.restore();
  }
  function word(g, t, text, { x = 960, y = 240, size = 190, color = INK, align = 'center' } = {}) {
    const p = arrive(t); if (t <= 0) return;
    g.save(); g.translate(x, y); g.scale(.7 + .3 * p, .7 + .3 * p); g.globalAlpha = clamp01(t / .08);
    g.font = '700 ' + size + 'px "Poppins Cartoon","Arial Rounded MT Bold",Arial,sans-serif'; g.textAlign = align; g.textBaseline = 'middle'; g.letterSpacing = -size * .02 + 'px'; g.fillStyle = color;
    g.fillText(text, 0, size * .06); g.restore();
  }
  function count(g, t, { to, from = 0, dur = .7, suffix = '', ...options }) {
    const v = Math.round(lerp(from, to, 1 - (1 - clamp01(t / dur)) ** 3));
    word(g, t, v.toLocaleString(document.documentElement.lang || 'en-US') + suffix, options);
  }

  window.Cartoon = { person, pet, place, prop, camera, word, count, block, dot, line, curve, shape, inside, placed, shade, SKIN, INK, addPose: (name, pose) => { POSES[name] = pose; }, POSES: Object.keys(POSES), MOODS: Object.keys(MOODS), HAIR: Object.keys(HAIR), PROPS: Object.keys(PROPS) };
})();
