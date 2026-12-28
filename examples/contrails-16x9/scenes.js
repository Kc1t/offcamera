const { film, title, photo, arrow, number, tag, compare } = Explainer;
const ice = '#bfe4ff', gold = '#ffd27a';

film({
  audio: 'voiceover.mp3', caption: true,
  images: {
    jumbo: 'assets/jumbo.jpg', turbine: 'assets/turbine.jpg', engines: 'assets/engines.jpg', plane: 'assets/plane.jpg', breath: 'assets/breath.jpg',
    coast: 'assets/coast.jpg', short: 'assets/short.jpg', thick: 'assets/thick.jpg', cloud: 'assets/cloud.jpg', crossing: 'assets/crossing.jpg',
  },
  scenes: [
    [0, (g, t, m) => {
      photo(g, t, m.jumbo, { enter: 0, dark: 0, credit: 'Sergey Kustov / CC BY-SA 3.0' });
      title(g, t - at('ice'), [{ text: 'Ice', color: gold }], { x: 1500, y: 760, size: 300 });
    }],
    [at('engine', 1, -.15), (g, t, m) => photo(g, t, m.turbine, { enter: 0, dark: .05, credit: 'Olivier Cleynen / CC BY 4.0', zoom: { to: 1.5, point: [.85, .7], at: .7 } })],
    [at('vapor', 1, -.4), (g, t, m) => photo(g, t, m.engines, { enter: 0, dark: 0, focus: [.5, .76], credit: 'Simons, Staff Sgt. / Public domain', zoom: { to: 1.7, point: [.35, .45], at: .35 } })],
    [at('ten', 1, -.15), (g, t, m, T) => {
      photo(g, t, m.plane, { enter: 0, dark: .1, credit: 'Wilfredo Rodríguez / CC0' });
      tag(g, T - at('ten'), '33,000 ft', { x: 560, y: 250, size: 130, sub: '10 km up' });
    }],
    [at('40', 1, -.15), (g, t, m) => {
      photo(g, 9, m.plane, { enter: 0, dark: .62, credit: 'Wilfredo Rodríguez / CC0', zoom: { to: 1.7, point: [.7, .3], at: 0 } });
      number(g, t, { to: -40, suffix: ' °C', y: 480, size: 440, color: ice, dur: .6 });
    }],
    [at('cools', 1, -.45), (g, t, m, T) => {
      photo(g, t, m.jumbo, { enter: 0, dark: 0, focus: [1, .3], credit: 'Sergey Kustov / CC BY-SA 3.0', zoom: { to: 2, point: [.95, .2], at: at('sticks') - at('cools') } });
      arrow(g, T - at('sticks'), { from: [700, 780], to: [1180, 470], color: ice });
    }],
    [at('cousin', 1, -.3), (g, t, m) => photo(g, t, m.breath, { enter: 0, dark: .05, credit: 'Alain Wong / CC0', zoom: { to: 1.6, point: [.68, .2], at: .8 } })],
    [at('line', 2, -.35), (g, t, m) => photo(g, t, m.coast, { enter: 0, dark: .05, credit: 'Cyr~commonswiki / CC BY-SA 3.0', zoom: { to: 1.5, point: [.55, .3], at: at('sky') - at('line', 2) } })],
    [at('vanishes', 1, -.3), (g, t, m) => compare(g, t, { items: [
      { media: m.short, name: 'Dry air', sub: 'Gone in minutes', color: gold, credit: 'Yannkemper / CC0', zoom: { to: 1.5, point: [.6, .35], at: -1 } },
      { media: m.thick, name: 'Humid air', sub: 'Lasts for hours', color: ice, credit: 'K. L. Bishop / Public domain', at: at('stays') - at('vanishes') },
    ] })],
    [at('then', 1, -.1), (g, t, m) => photo(g, t, m.cloud, { enter: 0, dark: .15, credit: 'PiccoloNamek / CC BY-SA 3.0', zoom: { to: 1.4, point: [.4, .35], at: at('real') - at('then') } })],
    [at('right', 1, -.3), (g, t, m) => photo(g, t, m.crossing, { enter: 0, dark: .05, focus: [.5, .25], credit: 'Seth Showalter / CC0' })],
  ],
}).catch(error => {
  const notice = document.createElement('output');
  notice.id = 'error';
  notice.textContent = error.message;
  document.body.append(notice);
});
