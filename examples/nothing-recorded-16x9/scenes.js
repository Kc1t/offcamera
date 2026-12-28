const { W, H, clamp01: clamp, noise: rndM, smooth: easeIO, cream, serif } = Explainer;
const MS = 1000;
const T = markScenes();
const mix = (a, b, p) => a + (b - a) * p;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const enter = (t, start, dur = 400) => Explainer.easeEnter(t, start, dur);
const smooth = (t, start, dur) => easeIO(seg(t, start, start + dur));
const mint = '#99dfcc', coral = '#ff8768', gray = '#b4b1ab', background = '#06070a';
const tau = Math.PI * 2;
const red = '#fa574c', paper = '#17191e', border = '#494c53';
const step = 38, centerX = W / 2, centerY = H / 2;
const colors = [mint, coral];
const turns = [
  [0, '[ritmo de documentário]', 21],
  [1, '[desconfiado]', 1],
  [0, '', 27],
  [1, '[curioso]', 5],
  [0, '[tenso]', 9],
  [1, '', 1],
  [0, '[baixo, pausado]', 5]
];
const phrases = turns.map(([voice, direction, count], k) => {
  const start = turns.slice(0, k).reduce((sum, turn) => sum + turn[2], 0);
  const words = WORDS.slice(start, start + count);
  const line = '<|speaker:' + voice + '|>' + direction + ' ' + words.map(p => p.w).join(' ');
  return { begin: words[0].i, end: words.at(-1).f, color: colors[voice], line };
});
const strokes = [
  { d: 'M-62 -105a62 62 0 0 1 124 0V14a62 62 0 0 1 -124 0Z M-105 0V15a105 105 0 0 0 210 0V0 M0 120V172 M-62 172H62', width: 12 },
  { d: 'M-60 -90h32 M-60 -55h32 M60 -90h-32 M60 -55h-32', width: 8 }
];

function paint(ctx) {
  ctx.lineCap = ctx.lineJoin = 'round';
  function layer(alpha, paint) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha *= clamp(alpha);
    paint();
    ctx.restore();
  }
  function text(...args) {
    Explainer.label(ctx, ...args);
  }
  function line(d, color, thicknessPx = 3) {
    ctx.strokeStyle = color;
    ctx.lineWidth = thicknessPx;
    ctx.stroke(new Path2D(d));
  }
  function shape(d, color) {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(d));
  }
  function disc(x, y, radius, color, border = 0) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, tau);
    if (border) {
      ctx.strokeStyle = color;
      ctx.lineWidth = border;
      return ctx.stroke();
    }
    ctx.fillStyle = color;
    ctx.fill();
  }
  function box(x, y, w, h, radius, color) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function local(x, y, scale, draw) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    draw();
    ctx.restore();
  }
  function panel(x, y, w, h, color = paper, outline = border, radius = 8) {
    box(x, y, w, h, radius, color);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  function date(t) {
    const value = 'DEZEMBRO · 2026';
    const n = Math.floor(seg(t, T.date, T.date + 780) * value.length);
    const x = centerX - value.length * 33;
    text(value.slice(0, n), x, centerY, 110, cream, 'left');
    if (n < value.length) box(x + n * 66, 486, 6, 100, 0, cream);
  }
  function record(t) {
    const p = enter(t, T.record);
    layer(p, () => local(centerX, centerY + 48 * (1 - p), .96 + .04 * p, () => {
      panel(-730, -250, 1460, 500, '#191a1c', '#c6bfb3', 2);
      panel(-670, -190, 380, 380, background, '#77756e', 0);
      text('KM', -480, 3, 196, cream, 'center', serif);
      text('KAUÃ MIGUEL', -220, -46, 143, cream, 'left', serif);
      text('youtuber · @kc_1t · São Paulo', -215, 82, 47, '#d4cfc5', 'left');
      const q = seg(t, T.stamp, T.stamp + 150);
      layer(clamp(q * 4), () => local(305, 217, mix(1.3, 1, q), () => {
        panel(-367, -67, 734, 134, '#221619', red, 3);
        line('M-357 -57H357V57H-357Z', red, 5);
        text('NÃO CONFIRMADO', 0, 2, 74, red);
      }));
    }));
  }
  function lettering(t) {
    const dur = 340, point = T.nothing - dur;
    const groups = ['Sem ', 'gravar ', 'nada', '.'];
    const starts = [T.title, T.video, point - groups[2].length * step, point];
    ctx.font = 'italic 232px ' + serif;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = cream;
    const width = s => ctx.measureText(s).width;
    let x = centerX - width(groups.join('')) / 2;
    groups.forEach((group, i) => {
      const start = x;
      [...group].forEach((letter, j) => {
        const p = enter(t, starts[i] + j * step, dur);
        layer(p, () => ctx.fillText(letter, x, centerY + 60 * (1 - p)));
        x += width(letter);
      });
      if (i === 2) box(start, centerY + 130, (x - start) * enter(t, T.question, 350), 10, 0, red);
    });
  }
  function ruler(x, y, width, n) {
    for (let i = 0; i <= n; i++) box(x + width * i / n, y, 2, i % 5 ? 12 : 26, 0, '#87888a');
  }
  function needle(x, y, h) {
    local(x, y, 1, () => {
      box(-2, 0, 4, h, 0, red);
      shape('M-12 0H12V15L0 27L-12 15Z', red);
    });
  }
  function empty(t) {
    const p = enter(t, T.editing, 390);
    layer(enter(t, T.voice), () => local(mix(960, 345, p), 475, 1, () => {

      local(0, 0, 1.12, () => strokes.forEach(({ d, width }) => line(d, cream, width)));
      disc(-70, 277, 16, '#686a70');
      text('REC', 25, 277, 60, gray);
    }));
    layer(p, () => local(1180 + (1 - p) * 120, 540, 1, () => {
      panel(-550, -250, 1100, 500);
      text('00:00', -411, -199, 42, cream, 'left');
      ruler(-412, -157, 920, 40);
      ['V1', 'A1', 'A2'].forEach((name, i) => {
        const y = -114 + i * 112;
        box(-526, y, 1052, 102, 3, '#24272e');
        text(name, -470, y + 51, 40);
        box(-412, y, 930, 102, 0, '#0e1015');
      });
      needle(-412, -156, 370);
    }));
  }
  function file(x) {
    local(x, 540, 1, () => {
      panel(-393, -359, 786, 718, '#101217', '#63656a', 14);
      box(-392, -357, 784, 80, 12, '#22252b');
      line('M-348 -337h24l11 11v29h-35Z M-324 -337v11h11', cream);
      text('roteiro.txt', -285, -317, 38, cream, 'left');
      let y = -228;
      phrases.forEach(({ line, color }, i) => {
        const lines = line.match(/.{1,48}(?:\s|$)/g);
        text(String(i + 1).padStart(2, '0'), -338, y, 21, '#818590');
        lines.forEach((part, j) => {
          text(part, -293, y, 22, j ? cream : color, 'left');
          y += 31;
        });
        y += 17;
      });
    });
  }

  function wave(x, y, width, height, progress, cut, duration) {
    const compress = duration === undefined;
    const end = duration ?? phrases.at(-1).end;
    const pauseTime = compress ? mix(1.55, 0, cut) : 0;
    const unit = width / (end + pauseTime * (phrases.length - 1));
    const pos = s => (s + pauseTime * phrases.filter(f => f.end <= s).length) * unit;
    local(x, y, 1, () => {
      ctx.beginPath();
      ctx.rect(-2, -height, width * progress + 2, height * 2);
      ctx.clip();
      box(0, -1, width, 2, 0, border);
      phrases.forEach(({ begin, end, color }, i) => {
        const a = pos(begin), w = (end - begin) * unit;
        const bars = Math.max(2, Math.floor(w / 5));
        for (let j = 0; j < bars; j++) {
          const s = mix(begin, end, (j + .5) / bars);
          const word = WORDS.find(({ i, f }) => i <= s && s < f);
          const envelope = word ? Math.sin(Math.PI * seg(s, word.i, word.f)) ** .5 : .04;
          const h = 3 + height * envelope * (.22 + .78 * rndM(j + i * 71));
          box(a + j * w / bars, -h, w / bars * .72, h * 2, 2, color);
        }
        if (i && compress) layer(cut, () => {
          box(a - 1, -height, 3, height * 2, 0, cream);
          box(a - 6, -height, 13, 5, 1, cream);
        });
      });
    });
    return pos;
  }
  function thumbnail(start) {
    if (start === T.voice) return local(0, 0, .19, () => strokes.forEach(({ d, width }) => line(d, cream, width)));
    if (start === T.record) {
      panel(-48, -26, 96, 52, paper, gray, 1);
      text('KM', -23, 1, 22, cream, 'center', serif);
      return line('M2 -6H36M2 6H28', gray, 3);
    }
    if (start === T.text) {
      for (let i = 0; i < 5; i++) box(-38, i * 10 - 22, i % 2 ? 57 : 76, 4, 1, i % 2 ? cream : mint);
      return;
    }
    if (start === T.dir) return shape('M-36 -27H-8L0 -18H36V25H-36Z', gray);
    if (start === T.date) return text('2026', 0, 0, 30);
    ctx.font = 'italic 48px ' + serif;
    ctx.fillStyle = cream;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Sem', 0, 0);
  }
  function blocks(x, y, pos, end, t) {
    const final = t >= T.reveal;
    const starts = [T.date, T.record, T.title, T.voice, T.text];
    const inputs = [T.each, T.scene, T.entering, (T.entering + T.na) / 2, T.na, T.word];
    if (final) starts.push(T.dir, T.reveal);
    if (!final) starts.push(T.word);
    local(x, y, 1, () => {
      starts.forEach((start, j) => {
        const a = pos(start / MS), b = pos((starts[j + 1] ?? end) / MS);
        const ultimo = j === starts.length - 1;
        const p = final ? 1 : enter(t, inputs[j], ultimo ? T.right - T.word : 155);
        const focus = !final && ultimo && t >= T.word;
        const color = focus ? coral : '#8794a5';
        if (!final) {
          box(a, -48, focus ? 5 : 2, 152, 0, color);
          disc(a, -48, focus ? 10 : 5, color);
          if (focus) {
            const q = seg(t, T.word, T.right);
            layer(1 - q, () => disc(a, -48, 11 + 28 * q, coral, 4));
          }
        }
        layer(p, () => {
          const w = b - a - 6;
          const dx = a + (1 - p) * 44;
          panel(dx + 3, 0, w, 94, focus ? '#482f29' : '#252d38', color, 5);
          local(dx + 3 + w / 2, 47, Math.min(1, w / 116), () => thumbnail(start));
        });
      });
    });
  }
  function montage(t) {
    const p = enter(t, T.text), q = smooth(t, T.flow, 480);
    const sending = seg(t, T.flow, T.narrated);
    const cut = smooth(t, T.cut, 280);
    const track = enter(t, T.each, 320);
    local(960, 540, 1 - .115 * smooth(t, T.pullback, 580), () => {
      ctx.translate(-960, -540);
      layer(p, () => file(mix(960, 477, q)));
      layer(q, () => {
        const y = 540 - 116 * track;
        local(912, y, 1, () => line('M0 0H90M67 -23L90 0L67 23', cream, 6));
        const pos = wave(1045, y, 790, 115, seg(sending, .25, 1), cut);
        layer(track, () => {
          ruler(1045, 587, 790, 40);
          blocks(1045, 656, pos, phrases.at(-1).end * MS, t);
        });
      });
    });
  }
  function dir(t) {
    const p = enter(t, T.dir);
    layer(p, () => local(960, 540 + 55 * (1 - p), .9 + .1 * p, () => {
      shape('M-360 -170Q-360 -208 -322 -208H-110L-57 -155H322Q360 -155 360 -117V216H-360Z', '#a59c8b');
      panel(-360, -128, 720, 365, '#292a2b', '#d5cebf', 24);
      line('M-45 3V-27a45 45 0 0 1 90 0V3', cream, 14);
      box(-74, -3, 148, 112, 15, cream);
      disc(0, 42, 14, paper);
      box(-6, 42, 12, 39, 4, paper);
      text('técnica/', 0, 174, 57);
      const q = enter(t, T.proof, 220);
      layer(q, () => local(315, -155 - 84 * (1 - q), 1.2 - .2 * q, () => {
        panel(-198, -65, 396, 130, red, '#ff9580', 3);
        disc(-163, 0, 13, background);
        text('PROVA 01', 20, 1, 61, background);
      }));
    }));
  }

  function app(t) {
    box(0, 0, W, H, 0, '#101115');
    box(0, 0, W, 71, 0, '#21232a');
    [0, 1, 2].forEach(i => disc(48 + 32 * i, 36, 9, '#94969c'));
    text('Sem gravar nada · edição', 960, 36, 32);
    panel(442, 94, 1036, 587, background, border, 2);
    box(0, 706, W, 374, 0, '#1b1d23');
    const seconds = t / MS;
    const code = [0, Math.floor(seconds), Math.floor(t % MS * .03)].map(n => String(n).padStart(2, '0')).join(':');
    text(code, 57, 751, 36, cream, 'left');
    const x = 151, width = 1700, duration = 25;
    const pos = s => s / duration * width;
    for (let s = 0; s <= duration; s += 5) text('00:' + String(s).padStart(2, '0'), x + pos(s), 795, 21, gray);
    ruler(x, 818, width, 125);
    text('V1', 78, 901, 28, gray);
    text('A1', 78, 1008, 28, gray);
    blocks(x, 854, pos, phrases.at(-1).end * MS, t);
    box(x, 959, width, 96, 5, '#11161b');
    wave(x, 1007, width, 44, 1, 0, duration);
    needle(x + pos(seconds), 815, 245);
    const zoom = easeIO(seg(t, T.reveal, T.now));
    local(960, 540 - 153 * zoom, mix(1, 8 / 15, zoom), () => {
      ctx.translate(-960, -540);
      box(0, 0, W, H, 0, background);
      lettering(t);
    });
  }
  return { date, record, lettering, empty, montage, dir, app };
}

function water(g, t) {
  const wave = document.querySelector('#waveOff');
  document.querySelector('#waveDisp').setAttribute('scale', 12 * (.75 + .25 * Math.sin(t * 2.2)));
  wave.setAttribute('dy', (t * 45) % 160);
  wave.setAttribute('dx', Math.sin(t * 1.1) * 45);
}

const scene = (start, name) => [start / MS, (g, t, media, absolute) => paint(g)[name](absolute * MS)];
Explainer.film({
  audio: 'voiceover.mp3',
  scenes: [
    scene(T.date, 'date'),
    scene(T.record, 'record'),
    scene(T.title, 'lettering'),
    scene(T.voice, 'empty'),
    scene(T.text, 'montage'),
    scene(T.dir, 'dir'),
    [T.clean / MS, () => {}],
    scene(T.reveal, 'app'),
  ],
  effects: [water],
}).catch(error => {
  const notice = document.createElement('output');
  notice.id = 'error';
  notice.setAttribute('role', 'alert');
  notice.textContent = error.message;
  document.body.append(notice);
});
