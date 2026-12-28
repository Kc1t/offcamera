(() => {
  const normalizeWord = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  const times = new Map();
  for (const [index, {w, p, i, f}] of window.WORDS.entries()) {
    const word = w ?? p;
    if (typeof word !== 'string' || !normalizeWord(word) || !Number.isFinite(i) || !Number.isFinite(f) || i < 0 || f < i)
      throw new Error('Marcação inválida na posição ' + index);
    const key = normalizeWord(word);
    times.set(key, [...(times.get(key) ?? []), i]);
  }
  window.at = (word, n = 1) => {
    const start = times.get(normalizeWord(word))?.[n - 1];
    if (start === undefined) throw new Error('Marcação ausente para ' + word + ' (' + n + ')');
    return start;
  };
})();