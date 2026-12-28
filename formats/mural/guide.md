# Board, map and iceberg

`node new.mjs name --format board-16x9` (or `board-9x16`, `map`, `iceberg`) creates the project with the paths ready. For the board, the generated `film.js` already has audio, caption, credit, card entrances and the right spacing: change the content, not the structure. `duration` is optional and follows the narration. The silent demos in `template/` use synthetic words; do not mix them with real narration.

Order: `assets/countries.js`, words, envelope, directions, `cue.js`, `scene-kit.js`, `assets/icons/icons.js`, `board.js`, `film.js`, `engine.js`. `FILM.format` takes `9:16` or `16:9`; `size` allows explicit dimensions. `FILM.locale` sets the number format. Times in `at`, camera, duration and layers are seconds. `window.__filmSeek` and the sheet command use milliseconds.

## Board

`BOARD.build` returns `scene`, `camera`, `preload`, `card`, `OVERVIEW` and `BOX`. Pass `Q.scene` and `Q.preload` to `FILM`.

| Where | Option | Effect |
| --- | --- | --- |
| Setup | `screen: [W,H]` | Reference screen; must match `FILM.size` or the format. Default 1080 × 1920. |
| Setup | `start` | First card id, or `overview`. |
| Setup | `focusY` | Height of the focus on screen; default 620. Adjust for landscape. |
| Setup | `zoomBase` | Global multiplier for the focus zoom; default 1. |
| Setup | `pace` | Multiplies automatic travel times; lower means faster. An explicit `dur` wins. |
| Setup | `fullScreen` | Fills the screen in the overview, with no footer reserved. |
| Setup | `wall` | Draws the outer wall and adds margin to the overview. |
| Setup | `popIn: true` | Each card enters when the camera first reaches it. Hides clues not mentioned yet. `enter` on the card wins. |
| Setup | `cork: 'light'` | Swaps the default dark background for brown cork. |
| Setup | `threadsBehind: false` | Threads pass over the cards. The default is behind. |
| Setup | `finale` | `{target, t, dur, closeUp: {t, dur, zoom}}`: ties every card to the target, opens the board and returns to the target. The target must exist and have a pin. |
| `FILM` | `creditTop: true` | Credit of the `source` layer in the top corner, away from the caption. On by default in the template. |
| Card | `pos: [x,y]` | Fixed position. Without it, the layout uses columns and automatic spacing. |
| Card | `zoom`, `focusDx`, `focusDy` | Zoom and offsets of that card. |
| Step | `t`, `focus`, `thread` | Reaches the card at time `t`; `thread` connects it to the previous focus. |
| Step | `zoom`, `dx`, `dy` | Zoom multiplier and offsets in board coordinates. |
| Step | `punch` | Zoom pulse after arriving; `true` or a number. |
| Step | `overview: true`, `dur` | Opens the overview; explicit travel time. |

### Cards

Every card takes `id`, `pos`, `size: [w,h]`, `enter`, `date: {text, at, side: 'right'}` (yellow note; `side` can be `'left'`) and `tags: [{text, at, x, y, size}]` (red strip; `x` and `y` start at the centre of the card; without `y`, it sits at the top). `pinDx` and `pinDy` move the pin, and `pin: false` removes it.

| `type` | Fields |
| --- | --- |
| `photo` | `src`, `caption`, `captionSize`, `photoFocus` from 0 to 1 for the crop height. The image is cropped to fill the card. For a painting, poster or document, replace `size` with `ratio` (width ÷ height, printed by `photos.mjs use`) and, if you want, `height`: it shows whole. `filter: 'grayscale(.35)'` drains color. Without `src` it becomes a silhouette; `mystery: true` adds the question mark. |
| `document` | `title`, `titleSize`, `lines` (text or `{text, size, color}`), `lineSize`, `step`, `marks: [{line, at}]`, `circles: [{at, x, y, rx, ry}]`, `fold`, `tape: 'left'` or `'right'` |
| `terminal` | `title`, `sub`, `lines`, `typeAt` (when typing starts), `alert: {line, at}` |
| `note` | `title`, `sub`, `titleSize`, `tape` |
| `record` | `title`, `fields: [[label, value]]` |
| `sticker` | `src` or `icon` (Lucide), `shape: 'circle'`, `caption`, `captionSize`, `captionWidth` |
| `logo` | `src`, `caption` |
| `prompt` | `prompts: [{at, text, typeSpeed}]`, typed text; the second replaces the first |
| `screen` | Video playing on the card: `src` is a strip of frames, with `columns`, `lines`, `phase`, `logo` and `caption` |
| `wave` | Wave of the voice itself, from `envelope.js` |

Strip of frames for the `screen` card (3 s at 15 frames per second):

```sh
ffmpeg -i video.mp4 -t 3 -vf "fps=15,scale=240:-2,tile=9x5" -frames:v 1 projects/name/assets/strip.jpg
```

### Composition

- Landscape: main card 800 to 900 tall with `zoom` near 1, to fill the screen. Neighbours 1500 apart horizontally and 1180 vertically.
- Prefer a wide `photo` to a `sticker` with an icon. Icons are only for what has no image.
- Put consecutive clues side by side: a long trip crosses cards that were not mentioned yet.
- An upright photo takes little of a landscape screen: move closer to the work or the face, or put two side by side.
- `zoom` above 1.15 pushes the card's caption behind the spoken caption. Compensate with `dy`, or leave `caption` empty on that card.
- A note with a number is only for amounts. An object that is mentioned asks for a photo.
- The camera arrives at `t` and travels before that. Leave at least 1 second still on each card; `stills.mjs` warns when the rest is too short. In a list spoken fast, frame two or three works together instead of visiting them one by one.
- `at: 0` and `enter: 0` are ready on the first frame.
- Come back to a card with `zoom` 1.3 and `dx`/`dy` on a detail, instead of creating another one with only text.
- One overview (`overview: true`) in the middle and the `finale` at the end are enough. Use `punch` three times at most.

The board uses paper, cork, threads and light. Keep contrast and room for the caption, especially in 16:9. Text has to be readable on a phone. Drawing functions depend on time; no timers, accumulated physics or CSS transitions.

`examples/art-heist-16x9/` is the one to study.

## Map

Without `FILM.scene`, `engine.js` uses `assets/earth.jpg`. `camera` holds keys `{t, lon, lat, span, rot, hold}`; `span` controls the area shown. `layers` takes `label`, `title`, `arrow`, `ring`, `pulse`, `counter`, `image`, `sticker`, `icon`, `source` and `draw`, among others. A `source` layer shows the credit.

The map asks for no tiles by default. For high resolution, get the October 2004 Blue Marble at 21600 × 10800 and generate the optional tiles:

```sh
python formats/mural/tiles.py --high path/blue-marble.jpg
```

`BLUE_MARBLE_HIGH` works too. Then set `FILM.tiles` to the path of `formats/mural/assets/tiles/` relative to the HTML. The output is ignored by version control. It needs NumPy and Pillow and can use more than 1 GB of RAM. Without tiles, prefer wide shots: zooming in does not invent detail in the 4096 × 2048 map.

## Iceberg and mascot

`examples/iceberg/film.js` uses `FILM.scene(g, t, kit)` and the helpers in `scene-kit.js`, with zoom between levels. It is in Portuguese: a new project starts from it, so replace the texts and the words inside `at`. The mascot is a layer: `{type: 'mascot', side: 'right', size: .44, in: .15, directions: true, poses: [[at('word'), 'fright']]}`. Poses: `explaining`, `doubt`, `fright`, `pride`, `look-at-this`, `shame`, `laughing`, `link`, `shrug`, `celebrating`. With `directions: true`, the pose follows the brackets in the script, in English or Portuguese. The envelope drives the movement by voice; without it, there is an estimate from the word times.

For the sheet, use `node stills.mjs path/index.html`. For a requested MP4, `node render.mjs path/index.html`.
