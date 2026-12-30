# Cartoon

Flat characters that act out the narration. `node new.mjs name --format cartoon` creates the project with a template `scenes.js`. It runs on the explainer engine with `flat: true`, so `film`, `at` and the caption work as in the [explainer guide](../explainer/guide.md). Study `examples/yawn-16x9/` (one narrator) and `examples/two-voices-16x9/` (two characters talking).

Good for behavior, everyday life, health, money and dialogues. For a real case, a real person or a place, use another format: a cartoon must not put words in the mouth of someone who exists.

## Direct, do not decorate

1. **Write the action before the scene.** For each sentence: who does what, and who reacts? "Yawning spreads" is five people yawning one after the other, not a person beside a label.
2. **Act on the word.** Every change of pose or mood is a beat tied to `at('word')`. A reaction comes 0.1 to 0.3 seconds later.
3. **Somebody looks at something.** Use `look` to point the audience at the thing that matters.
4. **Vary the shot.** Alternate a wide scene, a close-up with `camera`, a crowd and a number. No scene over 5 seconds without a new beat.
5. **At most four words on screen**, only when they add a number, a date or a name.

## Characters

Describe each look once and reuse it in every scene. Give each person a different `seed`, or they all blink together.

```js
const DOCTOR = { hair: 'bun', hairColor: '#cfd4da', skin: 'brown', top: '#6cc5a1', coat: '#f6f8fb', glasses: '#33363d', seed: 4 };

person(g, T, DOCTOR, { x: 640, y: 942, scale: 1.2, beats: [
  [0, { mood: 'skeptical', pose: 'think', look: 'up-right' }],
  [at('nobody'), { mood: 'worried', pose: 'shrug', look: 'viewer' }],
] });
```

| Field | Options |
| --- | --- |
| `skin` | `light`, `tan`, `brown`, `dark` |
| `hair` | `short`, `spiky`, `long`, `bun`, `curly`, `bob`, `bald`, `tuft` |
| Clothes | `top`, `legs`, `shoes`, `sleeves: 'short'`, `stripes`, `coat`, `tie`, `dress`, `cap`, `hat` |
| Face | `glasses`, `beard`, `blush`, each with a color |
| Body | `leg`, `torso`, `width`, `headW`, `headH`. A child has a shorter `leg` and `torso`. |

`x` is the center and `y` is the floor under the feet. With `caption: true`, keep `y` at 945 or less so the caption does not cover the shoes. `flip: true` mirrors the person. `walk: [start, fromX, end]` makes them walk to `x`.

| Beat | Options |
| --- | --- |
| `pose` | `rest`, `hips`, `wave`, `point`, `up`, `think`, `shrug`, `cheer`, `scared`, `mouth`, `stretch`, `hold`, `show`, `facepalm` |
| `mood` | `calm`, `happy`, `laugh`, `curious`, `skeptical`, `proud`, `worried`, `sad`, `angry`, `shocked`, `sleepy`, `yawn` |
| `look` | `viewer`, `left`, `right`, `up`, `down`, `up-left`, `up-right`, `down-left`, `down-right` |
| Others | `jump` in pixels, `yawn` in seconds, `talk: false` to keep the mouth still |

Need another pose? `Cartoon.addPose('lens', { l: [-92, -30, .9], r: [98, 196, -.5], front: true })`: each hand is `[x, y, bend]` from the shoulders, and `front` draws the arms over the face. `person` returns `hands.left` and `hands.right`, so you can draw an object in the hand.

A beat inherits what it does not mention.

## Mouth and voice

`talk: true` moves the mouth with every word. In a dialogue, `talk: 0` and `talk: 1` follow the `<|speaker:0|>` and `<|speaker:1|>` marks of `script.txt`, so each character speaks only their own lines. Nothing to configure: the times come from `words.js`.

## Places, props and animals

- `place(g, { wall, floor, base, y })` paints the room. Change the colors in every scene.
- `prop(g, name, { x, y, scale })`: `rug`, `window`, `plant`, `lamp`, `sofa`, `table`, `screen`, `laptop`, `shelf`, `clock`, `bed`, `tree`, `building`, `cloud`, `sun`, `mic`, `mug`, `phone`. `screen` takes `paint: (g, w, h) => {}` to draw inside it: the origin is the bottom center of the screen, so x goes from `-w / 2` to `w / 2` and y from `-h` to 0. `window` takes `night: true`.
- `pet(g, T, { kind: 'dog' }, { x, y, scale, beats })`: `dog` or `cat`, with `fur`, `ear`, `light` and `collar`.
- `camera(g, T, [[time, x, y, scale]], paint)` travels between keys. Everything drawn in `paint` moves together.
- `word(g, T - at('word'), 'Text', { x, y, size, color })` and `count(...)` with `{ to: 29 }` write in Poppins Bold.
- For another object, build it with `block`, `dot`, `line`, `curve` and `shape`: flat colors, round corners, no outline, no gradient. Leave at least one empty side around the subject.

## Before showing it

Open the sheet and check: can you tell the story with the text covered? Does an arm cross a face? Is anyone cut by the caption? Do all the people in a crowd act at the same time? Spread the beats with a small delay per person.
