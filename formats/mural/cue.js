(function () {
  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
  const isTag = p => /^\[.*\]$/.test(p.trim());
  const endsSentence = p => /[.!?:;…]$/.test(p.trim());
  const hasPunctuation = p => /[.,!?:;…]$/.test(p.trim());
  const PAUSE = .35, GAP = .25;
  const MAGNITUDES = new Set('mil milhao milhoes bilhao bilhoes hundred thousand million billion trillion'.split(' '));
  const WEAK_WORDS = new Set(('a o as os ao aos de da do das dos em no na nos nas num numa um uma e ou mas que com por pra pro para pelo pela se seu sua sem mais menos esse essa esses essas este esta aquele aquela muito '
    + 'an the of at to for from by with into onto and or but if than that this these those is are was were be been its his her their your our my it he she they we you i not very').split(' '));
  const NUMBER_WORDS = new Set(('um uma dois duas tres quatro cinco seis sete oito nove dez onze doze treze catorze quatorze quinze dezesseis dezessete dezoito dezenove vinte trinta quarenta cinquenta sessenta setenta oitenta noventa cem cento duzentos trezentos quatrocentos quinhentos seiscentos setecentos oitocentos novecentos mil milhao milhoes bilhao bilhoes '
    + 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million billion trillion').split(' '));
  const isNumber = p => /\d/.test(p) || NUMBER_WORDS.has(norm(p));
  window.normWord = norm;
  window.isWeakWord = p => !hasPunctuation(p) && WEAK_WORDS.has(norm(p));
  const WEAK_COST = 100, INSIDE_NUMBER_COST = 100, AFTER_NUMBER_COST = 6;
  const cutCost = (a, b, c) => {
    if (hasPunctuation(a.p)) return 0;
    const na = norm(a.p), nb = norm(b.p);
    if (isNumber(a.p) && (MAGNITUDES.has(nb) || ((nb === 'e' || nb === 'and') && c && isNumber(c.p)))) return INSIDE_NUMBER_COST;
    if (WEAK_WORDS.has(na)) return WEAK_COST;
    return isNumber(a.p) && !NUMBER_WORDS.has(nb) ? AFTER_NUMBER_COST : 0;
  };

  window.at = (word, n = 1, offset = 0) => {
    if (!Number.isInteger(n) || n < 1 || !Number.isFinite(offset)) throw new Error('Invalid occurrence or offset.');
    const target = norm(word), found = (window.WORDS || []).filter(w => norm(w.p) === target);
    if (!target || found.length < n) throw new Error('Word not found: ' + word + ' (' + n + ')');
    return found[n - 1].i + offset;
  };

  window.buildCaptions = (words, { maxWords = 4, splitAt = () => false } = {}) => {
    const ws = words.filter(w => !isTag(w.p)), phrases = []; let current = [];
    ws.forEach((w, k) => {
      current.push(w);
      const next = ws[k + 1];
      if (!next || hasPunctuation(w.p) || next.i - w.f > PAUSE || splitAt(w, next)) { phrases.push(current); current = []; }
    });
    const glue = (a, b) => a && b && !splitAt(a[a.length - 1], b[0]);
    for (let k = 0; k < phrases.length; k++) {
      const tr = phrases[k], prev = phrases[k - 1], next = phrases[k + 1];
      if (tr.length > 1) continue;
      const withPrev = glue(prev, tr), withNext = glue(tr, next);
      if (withPrev && (endsSentence(tr[0].p) || !withNext)) { prev.push(...tr); phrases.splice(k--, 1); }
      else if (withNext) { next.unshift(...tr); phrases.splice(k--, 1); }
    }
    const blocks = [];
    for (const tr of phrases) {
      const n0 = Math.ceil(tr.length / maxWords);
      let best = null, score = Infinity, n, mean, largest = maxWords;
      const attempt = (begin, sizes) => {
        if (sizes.length === n) {
          if (begin !== tr.length) return;
          let s = 3 * Math.abs(n - n0), k = 0;
          for (const size of sizes) { k += size; s += (size - mean) ** 2 + 20 * Math.max(0, size - maxWords) + (k < tr.length ? cutCost(tr[k - 1], tr[k], tr[k + 1]) : 0); }
          if (s < score) { score = s; best = sizes; }
          return;
        }
        for (let size = Math.min(largest, tr.length - begin); size >= Math.min(2, tr.length); size--) attempt(begin + size, [...sizes, size]);
      };
      const searchFn = () => { for (n = Math.ceil(tr.length / largest); n <= n0 + 1 && (n === Math.ceil(tr.length / largest) || 2 * n <= tr.length); n++) { mean = tr.length / n; attempt(0, []); } };
      searchFn();
      for (const extra of [1, 2]) if (score >= AFTER_NUMBER_COST * 10) { largest = maxWords + extra; searchFn(); }
      for (let j = 0, begin = 0; j < best.length; j++) { blocks.push(tr.slice(begin, begin + best[j])); begin += best[j]; }
    }
    return blocks.map((b, k) => {
      const begin = b[0].i, next = blocks[k + 1], end = b[b.length - 1].f, nextStart = next && next[0].i;
      return [begin, next && nextStart >= end && nextStart - end < GAP ? nextStart : end, b.map(w => w.p).join(' '), b];
    });
  };
})();
