const { W, H, limite: clamp, ruido: rndM, suave: easeIO, creme, serif } = Edicao;
const MS = 1000;
const T = marcarCenas();
const mix = (a, b, p) => a + (b - a) * p;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const entra = (t, inicio, dur = 400) => Edicao.entrada(t, inicio, dur);
const suave = (t, inicio, dur) => easeIO(seg(t, inicio, inicio + dur));
const menta = '#99dfcc', coral = '#ff8768', cinza = '#b4b1ab', fundo = '#06070a';
const tau = Math.PI * 2;
const vermelho = '#fa574c', papel = '#17191e', borda = '#494c53';
const passo = 38, centroX = W / 2, centroY = H / 2;
const cores = [menta, coral];
const falas = [
  [0, '[ritmo de documentário]', 21],
  [1, '[desconfiado]', 1],
  [0, '', 27],
  [1, '[curioso]', 5],
  [0, '[tenso]', 9],
  [1, '', 1],
  [0, '[baixo, pausado]', 5]
];
const trechos = falas.map(([voz, direcao, quantidade], k) => {
  const inicio = falas.slice(0, k).reduce((soma, fala) => soma + fala[2], 0);
  const palavras = PALAVRAS.slice(inicio, inicio + quantidade);
  const linha = '<|speaker:' + voz + '|>' + direcao + ' ' + palavras.map(p => p.w).join(' ');
  return { ini: palavras[0].i, fim: palavras.at(-1).f, cor: cores[voz], linha };
});
const tracos = [
  { d: 'M-62 -105a62 62 0 0 1 124 0V14a62 62 0 0 1 -124 0Z M-105 0V15a105 105 0 0 0 210 0V0 M0 120V172 M-62 172H62', largura: 12 },
  { d: 'M-60 -90h32 M-60 -55h32 M60 -90h-32 M60 -55h-32', largura: 8 }
];

function desenhar(ctx) {
  ctx.lineCap = ctx.lineJoin = 'round';
  function camada(alpha, desenhar) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha *= clamp(alpha);
    desenhar();
    ctx.restore();
  }
  function texto(...args) {
    Edicao.rotulo(ctx, ...args);
  }
  function linha(d, cor, espessura = 3) {
    ctx.strokeStyle = cor;
    ctx.lineWidth = espessura;
    ctx.stroke(new Path2D(d));
  }
  function forma(d, cor) {
    ctx.fillStyle = cor;
    ctx.fill(new Path2D(d));
  }
  function disco(x, y, raio, cor, borda = 0) {
    ctx.beginPath();
    ctx.arc(x, y, raio, 0, tau);
    if (borda) {
      ctx.strokeStyle = cor;
      ctx.lineWidth = borda;
      return ctx.stroke();
    }
    ctx.fillStyle = cor;
    ctx.fill();
  }
  function caixa(x, y, w, h, raio, cor) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, raio);
    ctx.fillStyle = cor;
    ctx.fill();
  }

  function local(x, y, escala, desenho) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(escala, escala);
    desenho();
    ctx.restore();
  }
  function painel(x, y, w, h, cor = papel, contorno = borda, raio = 8) {
    caixa(x, y, w, h, raio, cor);
    ctx.strokeStyle = contorno;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  function data(t) {
    const valor = 'DEZEMBRO · 2026';
    const n = Math.floor(seg(t, T.data, T.data + 780) * valor.length);
    const x = centroX - valor.length * 33;
    texto(valor.slice(0, n), x, centroY, 110, creme, 'left');
    if (n < valor.length) caixa(x + n * 66, 486, 6, 100, 0, creme);
  }
  function ficha(t) {
    const p = entra(t, T.ficha);
    camada(p, () => local(centroX, centroY + 48 * (1 - p), .96 + .04 * p, () => {
      painel(-730, -250, 1460, 500, '#191a1c', '#c6bfb3', 2);
      painel(-670, -190, 380, 380, fundo, '#77756e', 0);
      texto('KM', -480, 3, 196, creme, 'center', serif);
      texto('KAUÃ MIGUEL', -220, -46, 143, creme, 'left', serif);
      texto('youtuber · @kc_1t · São Paulo', -215, 82, 47, '#d4cfc5', 'left');
      const q = seg(t, T.carimbo, T.carimbo + 150);
      camada(clamp(q * 4), () => local(305, 217, mix(1.3, 1, q), () => {
        painel(-367, -67, 734, 134, '#221619', vermelho, 3);
        linha('M-357 -57H357V57H-357Z', vermelho, 5);
        texto('NÃO CONFIRMADO', 0, 2, 74, vermelho);
      }));
    }));
  }
  function lettering(t) {
    const dur = 340, ponto = T.nada - dur;
    const grupos = ['Sem ', 'gravar ', 'nada', '.'];
    const inicios = [T.titulo, T.video, ponto - grupos[2].length * passo, ponto];
    ctx.font = 'italic 232px ' + serif;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = creme;
    const largura = s => ctx.measureText(s).width;
    let x = centroX - largura(grupos.join('')) / 2;
    grupos.forEach((grupo, i) => {
      const inicio = x;
      [...grupo].forEach((letra, j) => {
        const p = entra(t, inicios[i] + j * passo, dur);
        camada(p, () => ctx.fillText(letra, x, centroY + 60 * (1 - p)));
        x += largura(letra);
      });
      if (i === 2) caixa(inicio, centroY + 130, (x - inicio) * entra(t, T.pergunta, 350), 10, 0, vermelho);
    });
  }
  function regua(x, y, largura, n) {
    for (let i = 0; i <= n; i++) caixa(x + largura * i / n, y, 2, i % 5 ? 12 : 26, 0, '#87888a');
  }
  function agulha(x, y, h) {
    local(x, y, 1, () => {
      caixa(-2, 0, 4, h, 0, vermelho);
      forma('M-12 0H12V15L0 27L-12 15Z', vermelho);
    });
  }
  function vazio(t) {
    const p = entra(t, T.edicao, 390);
    camada(entra(t, T.voz), () => local(mix(960, 345, p), 475, 1, () => {

      local(0, 0, 1.12, () => tracos.forEach(({ d, largura }) => linha(d, creme, largura)));
      disco(-70, 277, 16, '#686a70');
      texto('REC', 25, 277, 60, cinza);
    }));
    camada(p, () => local(1180 + (1 - p) * 120, 540, 1, () => {
      painel(-550, -250, 1100, 500);
      texto('00:00', -411, -199, 42, creme, 'left');
      regua(-412, -157, 920, 40);
      ['V1', 'A1', 'A2'].forEach((nome, i) => {
        const y = -114 + i * 112;
        caixa(-526, y, 1052, 102, 3, '#24272e');
        texto(nome, -470, y + 51, 40);
        caixa(-412, y, 930, 102, 0, '#0e1015');
      });
      agulha(-412, -156, 370);
    }));
  }
  function arquivo(x) {
    local(x, 540, 1, () => {
      painel(-393, -359, 786, 718, '#101217', '#63656a', 14);
      caixa(-392, -357, 784, 80, 12, '#22252b');
      linha('M-348 -337h24l11 11v29h-35Z M-324 -337v11h11', creme);
      texto('roteiro.txt', -285, -317, 38, creme, 'left');
      let y = -228;
      trechos.forEach(({ linha, cor }, i) => {
        const linhas = linha.match(/.{1,48}(?:\s|$)/g);
        texto(String(i + 1).padStart(2, '0'), -338, y, 21, '#818590');
        linhas.forEach((parte, j) => {
          texto(parte, -293, y, 22, j ? creme : cor, 'left');
          y += 31;
        });
        y += 17;
      });
    });
  }

  function onda(x, y, largura, altura, progresso, corte, duracao) {
    const compactar = duracao === undefined;
    const fim = duracao ?? trechos.at(-1).fim;
    const pausa = compactar ? mix(1.55, 0, corte) : 0;
    const unit = largura / (fim + pausa * (trechos.length - 1));
    const pos = s => (s + pausa * trechos.filter(f => f.fim <= s).length) * unit;
    local(x, y, 1, () => {
      ctx.beginPath();
      ctx.rect(-2, -altura, largura * progresso + 2, altura * 2);
      ctx.clip();
      caixa(0, -1, largura, 2, 0, borda);
      trechos.forEach(({ ini, fim, cor }, i) => {
        const a = pos(ini), w = (fim - ini) * unit;
        const barras = Math.max(2, Math.floor(w / 5));
        for (let j = 0; j < barras; j++) {
          const s = mix(ini, fim, (j + .5) / barras);
          const palavra = PALAVRAS.find(({ i, f }) => i <= s && s < f);
          const envelope = palavra ? Math.sin(Math.PI * seg(s, palavra.i, palavra.f)) ** .5 : .04;
          const h = 3 + altura * envelope * (.22 + .78 * rndM(j + i * 71));
          caixa(a + j * w / barras, -h, w / barras * .72, h * 2, 2, cor);
        }
        if (i && compactar) camada(corte, () => {
          caixa(a - 1, -altura, 3, altura * 2, 0, creme);
          caixa(a - 6, -altura, 13, 5, 1, creme);
        });
      });
    });
    return pos;
  }
  function miniatura(inicio) {
    if (inicio === T.voz) return local(0, 0, .19, () => tracos.forEach(({ d, largura }) => linha(d, creme, largura)));
    if (inicio === T.ficha) {
      painel(-48, -26, 96, 52, papel, cinza, 1);
      texto('KM', -23, 1, 22, creme, 'center', serif);
      return linha('M2 -6H36M2 6H28', cinza, 3);
    }
    if (inicio === T.texto) {
      for (let i = 0; i < 5; i++) caixa(-38, i * 10 - 22, i % 2 ? 57 : 76, 4, 1, i % 2 ? creme : menta);
      return;
    }
    if (inicio === T.pasta) return forma('M-36 -27H-8L0 -18H36V25H-36Z', cinza);
    if (inicio === T.data) return texto('2026', 0, 0, 30);
    ctx.font = 'italic 48px ' + serif;
    ctx.fillStyle = creme;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Sem', 0, 0);
  }
  function blocos(x, y, pos, fim, t) {
    const final = t >= T.revela;
    const inicios = [T.data, T.ficha, T.titulo, T.voz, T.texto];
    const entradas = [T.cada, T.cena, T.entrando, (T.entrando + T.na) / 2, T.na, T.palavra];
    if (final) inicios.push(T.pasta, T.revela);
    if (!final) inicios.push(T.palavra);
    local(x, y, 1, () => {
      inicios.forEach((inicio, j) => {
        const a = pos(inicio / MS), b = pos((inicios[j + 1] ?? fim) / MS);
        const ultimo = j === inicios.length - 1;
        const p = final ? 1 : entra(t, entradas[j], ultimo ? T.certa - T.palavra : 155);
        const foco = !final && ultimo && t >= T.palavra;
        const cor = foco ? coral : '#8794a5';
        if (!final) {
          caixa(a, -48, foco ? 5 : 2, 152, 0, cor);
          disco(a, -48, foco ? 10 : 5, cor);
          if (foco) {
            const q = seg(t, T.palavra, T.certa);
            camada(1 - q, () => disco(a, -48, 11 + 28 * q, coral, 4));
          }
        }
        camada(p, () => {
          const w = b - a - 6;
          const dx = a + (1 - p) * 44;
          painel(dx + 3, 0, w, 94, foco ? '#482f29' : '#252d38', cor, 5);
          local(dx + 3 + w / 2, 47, Math.min(1, w / 116), () => miniatura(inicio));
        });
      });
    });
  }
  function montagem(t) {
    const p = entra(t, T.texto), q = suave(t, T.fluxo, 480);
    const envio = seg(t, T.fluxo, T.narrado);
    const corte = suave(t, T.corte, 280);
    const trilha = entra(t, T.cada, 320);
    local(960, 540, 1 - .115 * suave(t, T.recuo, 580), () => {
      ctx.translate(-960, -540);
      camada(p, () => arquivo(mix(960, 477, q)));
      camada(q, () => {
        const y = 540 - 116 * trilha;
        local(912, y, 1, () => linha('M0 0H90M67 -23L90 0L67 23', creme, 6));
        const pos = onda(1045, y, 790, 115, seg(envio, .25, 1), corte);
        camada(trilha, () => {
          regua(1045, 587, 790, 40);
          blocos(1045, 656, pos, trechos.at(-1).fim * MS, t);
        });
      });
    });
  }
  function pasta(t) {
    const p = entra(t, T.pasta);
    camada(p, () => local(960, 540 + 55 * (1 - p), .9 + .1 * p, () => {
      forma('M-360 -170Q-360 -208 -322 -208H-110L-57 -155H322Q360 -155 360 -117V216H-360Z', '#a59c8b');
      painel(-360, -128, 720, 365, '#292a2b', '#d5cebf', 24);
      linha('M-45 3V-27a45 45 0 0 1 90 0V3', creme, 14);
      caixa(-74, -3, 148, 112, 15, creme);
      disco(0, 42, 14, papel);
      caixa(-6, 42, 12, 39, 4, papel);
      texto('técnica/', 0, 174, 57);
      const q = entra(t, T.prova, 220);
      camada(q, () => local(315, -155 - 84 * (1 - q), 1.2 - .2 * q, () => {
        painel(-198, -65, 396, 130, vermelho, '#ff9580', 3);
        disco(-163, 0, 13, fundo);
        texto('PROVA 01', 20, 1, 61, fundo);
      }));
    }));
  }

  function aplicativo(t) {
    caixa(0, 0, W, H, 0, '#101115');
    caixa(0, 0, W, 71, 0, '#21232a');
    [0, 1, 2].forEach(i => disco(48 + 32 * i, 36, 9, '#94969c'));
    texto('Sem gravar nada · edição', 960, 36, 32);
    painel(442, 94, 1036, 587, fundo, borda, 2);
    caixa(0, 706, W, 374, 0, '#1b1d23');
    const segundos = t / MS;
    const codigo = [0, Math.floor(segundos), Math.floor(t % MS * .03)].map(n => String(n).padStart(2, '0')).join(':');
    texto(codigo, 57, 751, 36, creme, 'left');
    const x = 151, largura = 1700, duracao = 25;
    const pos = s => s / duracao * largura;
    for (let s = 0; s <= duracao; s += 5) texto('00:' + String(s).padStart(2, '0'), x + pos(s), 795, 21, cinza);
    regua(x, 818, largura, 125);
    texto('V1', 78, 901, 28, cinza);
    texto('A1', 78, 1008, 28, cinza);
    blocos(x, 854, pos, trechos.at(-1).fim * MS, t);
    caixa(x, 959, largura, 96, 5, '#11161b');
    onda(x, 1007, largura, 44, 1, 0, duracao);
    agulha(x + pos(segundos), 815, 245);
    const zoom = easeIO(seg(t, T.revela, T.agora));
    local(960, 540 - 153 * zoom, mix(1, 8 / 15, zoom), () => {
      ctx.translate(-960, -540);
      caixa(0, 0, W, H, 0, fundo);
      lettering(t);
    });
  }
  return { data, ficha, lettering, vazio, montagem, pasta, aplicativo };
}

function agua(g, t) {
  const onda = document.querySelector('#ondaOff');
  document.querySelector('#ondaDisp').setAttribute('scale', 12 * (.75 + .25 * Math.sin(t * 2.2)));
  onda.setAttribute('dy', (t * 45) % 160);
  onda.setAttribute('dx', Math.sin(t * 1.1) * 45);
}

const cena = (inicio, nome) => [inicio / MS, (g, t, midia, absoluto) => desenhar(g)[nome](absoluto * MS)];
Edicao.filme({
  audio: 'voiceover.mp3',
  cenas: [
    cena(T.data, 'data'),
    cena(T.ficha, 'ficha'),
    cena(T.titulo, 'lettering'),
    cena(T.voz, 'vazio'),
    cena(T.texto, 'montagem'),
    cena(T.pasta, 'pasta'),
    [T.limpa / MS, () => {}],
    cena(T.revela, 'aplicativo'),
  ],
  efeitos: [agua],
}).catch(erro => {
  const aviso = document.createElement('output');
  aviso.id = 'erro';
  aviso.setAttribute('role', 'alert');
  aviso.textContent = erro.message;
  document.body.append(aviso);
});
