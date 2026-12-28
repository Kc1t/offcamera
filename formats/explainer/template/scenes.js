// Template: swap words, photos and texts for the ones in your script. One idea per scene.
const { film, title, photo, arrow, number, tag } = Explainer;

film({
  audio: 'voiceover.mp3',
  caption: true,
  images: { opening: 'assets/opening.jpg', detail: 'assets/detail.jpg' },
  scenes: [
    // Full-screen real photo and a short title that does not repeat the voice.
    [0, (g, t, m) => {
      photo(g, t, m.opening, { credit: 'Author / CC BY 4.0', enter: 0 });
      title(g, t, ['Made', { text: 'of ice', color: '#ffd27a' }], { y: 460, size: 230 });
    }],
    // Clean background and the big number at the moment it is spoken.
    [at('degrees'), (g, t) => {
      number(g, t, { to: -40, suffix: ' °C', y: 470, size: 380 });
    }],
    // The same scene evolves: the camera reaches the detail on the word that names it.
    [at('engine'), (g, t, m, T) => {
      photo(g, t, m.detail, { credit: 'Author / CC0', dark: .1, zoom: { to: 1.6, point: [.6, .5], at: at('vapor') - at('engine') } });
      tag(g, T - at('vapor'), 'Vapor at 600 °C', { x: 560, y: 220 });
      arrow(g, T - at('vapor'), { from: [620, 290], to: [980, 520] });
    }],
  ],
}).catch(error => {
  const notice = document.createElement('output');
  notice.id = 'error';
  notice.textContent = error.message;
  document.body.append(notice);
});
