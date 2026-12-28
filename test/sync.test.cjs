const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function load(words) {
  const context = vm.createContext({ window: { WORDS: words } });
  const run = name => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', name), 'utf8'), context);
  run('formats/explainer/engine/engine.js');
  if (!words) run('examples/nothing-recorded-16x9/words.js');
  run('examples/nothing-recorded-16x9/sync.js');
  return context.window;
}

test('Entrances follow the narration to the reveal and tell both occurrences of "nada" apart', () => {
  const { markScenes } = load();
  assert.deepEqual({...markScenes()}, {
    date: 0, record: 1980, stamp: 4580, title: 5720, video: 6800,
    nothing: 8260, question: 8720, voice: 9760, editing: 10580,
    text: 11860, flow: 12760, narrated: 13900, cut: 14560, each: 15560,
    scene: 15840, entering: 16180, na: 16660, word: 16820, right: 17040, pullback: 17940,
    dir: 18900, proof: 20180, clean: 21420, reveal: 22340, now: 23040
  });
});
test('Accepts w and p, ignores case, accents and punctuation, counts from 1', () => {
  const { at } = load([{ w: 'PAÍS,', i: 0, f: .3 }, { p: 'país.', i: .7, f: 1 }]);
  assert.equal(at('pais'), 0);
  assert.equal(at('País', 2), .7);
});

test('A missing word or an invalid occurrence stops the build', () => {
  const { at } = load();
  assert.throws(() => at('ausente'), /ausente/);
  assert.throws(() => at('prova', 0), /occurrence/);
  assert.throws(() => at('nada', 99), /nada/);
});
