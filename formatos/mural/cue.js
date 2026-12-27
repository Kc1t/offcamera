(function () {
  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
  const ehTag = p => /^\[.*\]$/.test(p.trim());
  const fimDeFrase = p => /[.!?:;…]$/.test(p.trim());
  const pontuada = p => /[.,!?:;…]$/.test(p.trim());
  const PAUSA = .35, VAO = .25;
  const GRANDEZAS = new Set(['mil', 'milhao', 'milhoes', 'bilhao', 'bilhoes']);
  const FRACAS = new Set('a o as os ao aos de da do das dos em no na nos nas num numa um uma e ou mas que com por pra pro para pelo pela se seu sua sem mais menos esse essa esses essas este esta aquele aquela muito'.split(' '));
  const NUMERAIS = new Set('um uma dois duas tres quatro cinco seis sete oito nove dez onze doze treze catorze quatorze quinze dezesseis dezessete dezoito dezenove vinte trinta quarenta cinquenta sessenta setenta oitenta noventa cem cento duzentos trezentos quatrocentos quinhentos seiscentos setecentos oitocentos novecentos mil milhao milhoes bilhao bilhoes'.split(' '));
  const ehNumero = p => /\d/.test(p) || NUMERAIS.has(norm(p));
  window.normPalavra = norm;
  window.palavraFraca = p => !pontuada(p) && FRACAS.has(norm(p));
  const PESO_FRACA = 100, PESO_DENTRO_NUMERO = 100, PESO_DEPOIS_NUMERO = 6;
  const custoCorte = (a, b, c) => {
    if (pontuada(a.p)) return 0;
    const na = norm(a.p), nb = norm(b.p);
    if (ehNumero(a.p) && (GRANDEZAS.has(nb) || (nb === 'e' && c && ehNumero(c.p)))) return PESO_DENTRO_NUMERO;
    if (FRACAS.has(na)) return PESO_FRACA;
    return ehNumero(a.p) && !NUMERAIS.has(nb) ? PESO_DEPOIS_NUMERO : 0;
  };

  window.em = (palavra, n = 1, ajuste = 0) => {
    if (!Number.isInteger(n) || n < 1 || !Number.isFinite(ajuste)) throw new Error('Ocorrência ou ajuste inválido.');
    const alvo = norm(palavra), achadas = (window.PALAVRAS || []).filter(w => norm(w.p) === alvo);
    if (!alvo || achadas.length < n) throw new Error('Palavra ausente: ' + palavra + ' (' + n + ')');
    return achadas[n - 1].i + ajuste;
  };

  window.montarLegendas = (palavras, { maxPalavras = 4, separa = () => false } = {}) => {
    const ws = palavras.filter(w => !ehTag(w.p)), trechos = []; let atual = [];
    ws.forEach((w, k) => {
      atual.push(w);
      const prox = ws[k + 1];
      if (!prox || pontuada(w.p) || prox.i - w.f > PAUSA || separa(w, prox)) { trechos.push(atual); atual = []; }
    });
    const cola = (a, b) => a && b && !separa(a[a.length - 1], b[0]);
    for (let k = 0; k < trechos.length; k++) {
      const tr = trechos[k], ant = trechos[k - 1], prox = trechos[k + 1];
      if (tr.length > 1) continue;
      const comAnt = cola(ant, tr), comProx = cola(tr, prox);
      if (comAnt && (fimDeFrase(tr[0].p) || !comProx)) { ant.push(...tr); trechos.splice(k--, 1); }
      else if (comProx) { prox.unshift(...tr); trechos.splice(k--, 1); }
    }
    const blocos = [];
    for (const tr of trechos) {
      const n0 = Math.ceil(tr.length / maxPalavras);
      let melhor = null, nota = Infinity, n, media, maior = maxPalavras;
      const tenta = (ini, tams) => {
        if (tams.length === n) {
          if (ini !== tr.length) return;
          let s = 3 * Math.abs(n - n0), k = 0;
          for (const tam of tams) { k += tam; s += (tam - media) ** 2 + 20 * Math.max(0, tam - maxPalavras) + (k < tr.length ? custoCorte(tr[k - 1], tr[k], tr[k + 1]) : 0); }
          if (s < nota) { nota = s; melhor = tams; }
          return;
        }
        for (let tam = Math.min(maior, tr.length - ini); tam >= Math.min(2, tr.length); tam--) tenta(ini + tam, [...tams, tam]);
      };
      const busca = () => { for (n = Math.ceil(tr.length / maior); n <= n0 + 1 && (n === Math.ceil(tr.length / maior) || 2 * n <= tr.length); n++) { media = tr.length / n; tenta(0, []); } };
      busca();
      for (const extra of [1, 2]) if (nota >= PESO_DEPOIS_NUMERO * 10) { maior = maxPalavras + extra; busca(); }
      for (let j = 0, ini = 0; j < melhor.length; j++) { blocos.push(tr.slice(ini, ini + melhor[j])); ini += melhor[j]; }
    }
    return blocos.map((b, k) => {
      const ini = b[0].i, prox = blocos[k + 1], fim = b[b.length - 1].f, proxIni = prox && prox[0].i;
      return [ini, prox && proxIni >= fim && proxIni - fim < VAO ? proxIni : fim, b.map(w => w.p).join(' '), b];
    });
  };
})();
