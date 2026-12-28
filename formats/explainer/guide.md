# Explainer, 16:9

`node new.mjs name --format explainer` creates the project with a template `scenes.js`. Replace the content. Background, grid, grain and vignette come from the engine.

```js
film({
  audio: 'voiceover.mp3',
  caption: true,   // or { y, size, color, highlight }
  images: { sky: 'assets/sky.jpg' },
  videos: { flight: { src: 'assets/flight.mp4', start: at('flight'), end: at('landing'), clipStart: 2 } },
  scenes: [
    [0, (g, t, m, T) => { photo(g, t, m.sky, { enter: 0, credit: 'Author / CC BY 4.0' }); title(g, t, 'Ice', { size: 260 }); }],
    [at('degrees'), (g, t) => number(g, t, { to: -40, suffix: ' °C' })],
  ],
});
```

Each scene receives `g` (canvas), `t` (seconds since the scene started), `m` (images and videos) and `T` (seconds of the whole video). Times must increase. For something to enter in the middle of a scene, use `T - at('word')` as its time. The stage is 1920 × 1080; the caption uses the band below 940. Decimals follow `lang` in `index.html`.

| Piece | Use |
| --- | --- |
| `photo(g, t, m.x, {x, y, w, h, dark, focus: [0.5, 0.5], credit, enter, zoom})` | Full screen by default, or a window. `dark` from 0 to 1 makes room for text. `focus` picks the crop. |
| `zoom: {to: 1.6, point: [0.7, 0.3], at: 1.2, dur: 0.7}` | Inside `photo`: the camera reaches the detail and stops. `point` goes from 0 to 1 on screen, `at` in seconds from the start of the scene. The credit stays put. |
| `tag(g, t, text, {x, y, size, color, sub})` | Short text on a plate, for use over photos. |
| `compare(g, t, {items: [{media, name, sub, color, credit, at, focus, zoom}]})` | Photos side by side; each one enters at its own `at`. |
| `title(g, t, lines, {x, y, size, color, align, upright})` | Italic serif, letter by letter. A line can be `{text, color}`. |
| `number(g, t, {to, from, decimals, suffix, x, y, size})` | A number counting up to its value. |
| `arrow(g, t, {from: [x,y], to: [x,y], curve, color})` | Points at the detail the voice mentions. |
| `label(g, text, x, y, size, color, align)` | Short, still text on a plain background. |
| `beforeAfter(g, t, {before, after})`, `board(g, t, {items, steps})`, `semi(g, t, {media, name})` | Compare or walk through images. |
| `terminal(g, t, {command, name})`, `timeline(g, t, {milestones})` | A typed command and milestones over time. |
| `box`, `group`, `easeEnter`, `smooth`, `progress` | Base for a diagram of your own. |

## Composition

- **Start with a full-screen photo** and a title of up to three words.
- Alternate: full photo, detail with an arrow, number on a clean background, side by side. Text on an empty background, at most one scene in four.
- A photo behind text asks for `dark` between 0.5 and 0.7. A photo that is the subject, between 0.1 and 0.3.
- The same photo can come back in another crop: use `zoom` with `at: -1` to start on the detail.
- A number over a darkened photo (`dark: .6`) works better than a number on nothing. Never two empty backgrounds in a row.
- A push-in is a short move that reaches something mentioned and stops. No photo drifting slowly for no reason.
- `water: true` in `film` ripples the whole picture. Only when the person asks.
- Diagrams are only for a process a photo cannot show. Few, large shapes, with one move that explains.
- Colors: cream `#f0ece8`, accent `#ffd27a`, signal `#ff674b`. One accent per scene.

`examples/contrails-16x9/` is made with these pieces and is the one to study. `examples/nothing-recorded-16x9/` and `examples/wannacry-16x9/` show the finish, but are hand built: do not copy their code.
