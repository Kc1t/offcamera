---
name: offcamera
description: Turn a topic into a faceless narrated video with Fish Audio S3 Pro, scenes synced to each spoken word, and one of five styles - explainer, investigation board, cartoon with characters, satellite map or iceberg. Use when the person asks for a narrated video, short, reel or explainer without recording, in English, Portuguese or another language, wants to edit a project made with offcamera, or asks for offcamera setup.
---

# offcamera

This folder is the base for any coding AI. The Fish voice drives the edit: emotion, several voices in one call and the time of every word. Nothing here depends on private commands of one AI vendor. Each production lives in its own folder, never on top of the examples. Installation and commands are in [README.md](README.md).

**Language.** Write the script, the on-screen text and your replies in the language of the request, unless the person asks for another. Create the project with `--lang en` or `--lang pt`. For another language, use `--lang en`, change `lang` in `index.html` and `locale` in `film.js`, and pick a voice in that language by its Fish ID.

## Setup

Follow this when the person asks for `setup`, when you are installing the skill for the first time, or when the Fish key is missing or rejected. Talk in plain words, one step at a time, and skip what is already done.

1. **Skills folder.** The skill lives in a folder named `offcamera` inside the skills folder of the AI you are: Claude Code `~/.claude/skills`, Codex and Gemini CLI `~/.agents/skills`, Antigravity `~/.gemini/config/skills`. For another AI, check its documentation. Never overwrite an `offcamera` folder that is already there: it may hold a key and videos.
2. **Git is optional.** Without it, download `https://github.com/Kc1t/offcamera/archive/refs/heads/main.zip`, unzip it and rename `offcamera-main` to `offcamera`.
3. **Programs.** Node.js 22 or newer is required. FFmpeg is needed for the investigation boards and MP4. Say what you will install and wait for the ok before each one.
   - Windows: `winget install --id OpenJS.NodeJS.LTS -e` and `winget install --id Gyan.FFmpeg -e`.
   - macOS: `brew install node ffmpeg`. Without Homebrew, send the person to https://nodejs.org and https://ffmpeg.org/download.html.
   - Linux: the package manager of the system. Check that the Node version is 22 or newer.
   - A terminal that was already open does not see a new program. In PowerShell, reload it with `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')`. If it still is not found, ask the person to close and reopen the AI.
   - If PowerShell blocks `npm` because scripts are disabled, use `npm.cmd` with the same arguments. Do not change the execution policy.
4. **Dependencies.** Run `npm install` in this folder, then `npm run check`. Only the key should be missing. If the browser is missing too, run `npx playwright install chromium`.
5. **Key.** Send this message, in the person's language, with the full links:

   > Everything is installed. Only the voice key is missing.
   > 1. No Fish Audio account yet? Create one here: https://fish.audio/?fpr=wl1ol9 (affiliate link of the skill's author)
   > 2. With the account ready, open this link and create the key: https://fish.audio/app/developers/api-keys/ (type Scoped, permission Standard Inference). Copy it and do not send it here.
   > 3. Can I open the `.env` file for you to paste the key?

   After the yes, run `npm run setup`: it creates `.env` and opens it in VS Code or in the text editor of the system. Ask the person to paste the key after `FISH_API_KEY=`, save and tell you. Never read `.env` and never ask for the key in the chat.
6. **Test.** Run `npm run check` and explain the result in plain words. If this was a new installation, ask the person to close and reopen the AI, and give one example request to try.

## Short requests

If the person gives only a topic, do not ask questions: use the defaults and say which ones you chose. Defaults: 40 seconds, format from the table below, voice `narrator` (`detective` for cases and suspense), speed 1.15. In Portuguese: `narrador` and `detetive`. Stop only once, before generating the narration: show the script, the voice, the length and the cost from `--dry-run`, and wait for the ok. If something in the installation fails, run `npm run check` and explain the fix in plain words.

## 1. Pick the format and create the project

Respect the format the person asked for. If there is none, choose by topic and say so:

| Topic | `--format` | Read before building |
| --- | --- | --- |
| Concept, comparison, number or curiosity | `explainer` | [Guide](formats/explainer/guide.md) |
| Case, investigation, clues and timeline | `board-16x9` or `board-9x16` | [Guide](formats/mural/guide.md) |
| Behavior, everyday life, a funny fact or a dialogue | `cartoon` | [Guide](formats/cartoon/guide.md) |
| Place, route or geographic event | `map` | [Guide](formats/mural/guide.md) |
| Layers of knowledge or growing severity | `iceberg` | [Guide](formats/mural/guide.md) |

```sh
node new.mjs video-name --format explainer --lang en
```

The command creates `projects/video-name/` with the paths ready and prints the order of the steps. Never work inside `examples/`.

## 2. Research

Record every claim, URL and date checked in `sources.md`. Prefer primary sources: an official document, the original publication, a direct statement. If a site refuses access, use reliable press and say so in `sources.md`. Drop what does not hold up. Tell accusation, conviction and speculation apart. Check sums and lists: if the voice says thirteen works, the list cannot have ten without a warning.

## 3. Write the script

No emoji and no dashes as punctuation. One line of speech per line in `script.txt`, with direction in brackets:

```text
<|speaker:0|>[grave, impactful] Thirteen works of art left a Boston museum in 81 minutes.
<|speaker:0|>[intrigued] And the frames still hang on the wall, empty.
```

- **The first sentence is the strongest fact.** No "have you ever wondered", loose date or introduction.
- **One voice by default.** A second one comes in only if the person asks, or for a character or a real quote. In `cartoon`, two characters can talk, each with its own voice. In the other formats, made-up question and answer dialogue sounds fake.
- Short, conversational sentences. Every sentence needs something to show on screen.
- The ending answers or turns what the first sentence opened.
- Write years and amounts in digits ("2013", "$500 million"): the voice reads them right and the caption stays clean.
- A foreign name the voice misreads is spelled the way it sounds, only in `script.txt`. In Portuguese, "Clód" for Claude.
- Never invent speech for a real person. A real face needs a photo with a verified license; without one, use the ready silhouette: a `photo` card with no `src`.

## 4. Narrate with Fish

Voices are in [voice/voices.json](voice/voices.json), by name. English: `narrator`, `second`, `detective`, `calm`, `woman`. Portuguese: `narrador`, `segunda`, `detetive`, `calmo`, `mulher`. An ID from the Fish library works too. Start with the simulation:

```sh
node voice/narrate.mjs projects/name/script.txt --voices detective --speed 1.15 --out projects/name/voiceover.mp3 --dry-run
```

`--dry-run` shows cost and estimated length without spending. Adjust the text until it is close to the requested length. After the ok, repeat without `--dry-run`, once. The real length varies by up to 20%: if it differs, adjust the scenes, do not generate again. The key comes from `FISH_API_KEY` or the `.env` in the root: never print, open or copy it. Speed goes from 0.5 to 2; 1.1 to 1.25 holds attention better in short videos.

You get `voiceover.mp3`, `words.json` and `words.js`, with the time of every word. Board, map and iceberg also need `node voice/envelope.mjs projects/name/voiceover.mp3` (requires FFmpeg) and `node voice/directions.cjs projects/name`. If you cannot listen to audio, say so and ask the person to check proper names. Trimming pauses and other cases: [voice guide](voice/guide.md).

## 5. Gather real images

**This is what separates a good video from clip art.** The exception is `cartoon`, which draws everything: skip to step 6. For every other format, and for every concrete thing in the narration, look for a photo before thinking about drawing:

```sh
node photos.mjs search "contrail airplane" --project projects/name
node photos.mjs use 2 trail --project projects/name
```

The search only returns open licenses and builds a numbered sheet in `search/`. Open that sheet and choose by what the photo shows, not by its title. Numbers continue across searches, so you can search for everything first and choose at the end. `use` downloads the large version and writes the credit to `credits.json`. English terms, one to three words, find more. Run one search at a time: the sites limit repeated requests. Aim for a different photo every 5 to 8 seconds of video. A photo that requires credit shows it on screen, in the language of the video.

**The photo must be true to the sentence.** If the voice says "it lasts for hours in humid air", the photo's own description has to support that. If it only illustrates, do not write on screen as if it were proof. Read the source page when in doubt.

Draw only what a photo cannot show: a process, a relation, a number. Outside `cartoon`, never hand-draw a person, face, plane, car or animal out of geometric shapes. In `cartoon`, use the ready cast in `formats/cartoon/cast.js` instead of inventing bodies.

## 6. Build scenes tied to words

Use `at('word', occurrence, offset)` to tie a scene to the voice; occurrences start at 1 and the offset is in seconds. The search ignores accents, case and punctuation, so prefer long, rare words. A missing word is an error: fix the scene, do not replace it with zero. The first scene starts at zero, already with an image, and the first 3 seconds show the strong fact, not just the place: the stolen painting, the number, the damage.

- **Something changes every 2 or 3 seconds**: a new photo, a zoom on a detail, an arrow, a number, a tag. No scene stays the same for more than 5 seconds.
- **Do not repeat the composition** in consecutive scenes: alternate full-screen photo, detail, big number and comparison.
- **On-screen text does not repeat the voice.** At most four words, and they add something: a name, a date, an amount. Good: "33,000 ft", "Boeing 747", "$500M". Bad: "Combustion", "Clue in the sky", "Look up". If it adds nothing, leave just the photo. The whole narration is already in the caption.
- **The subject fills the screen.** The main card or photo takes more than half the height. Nothing small in the middle of emptiness.
- Labels start with a capital letter. Important text at 44 px or more in 1080p, with high contrast.
- **No** stamps, scratched film, pulsing glow, shaking, constant floating, gratuitous tilt, emoji or decorative dashes, unless the person asks.
- Every entrance ends at rest. Each frame depends only on time: no timers, accumulated physics or CSS transitions.

For styles from other projects, read [forks/README.md](forks/README.md). Clone only when the person chooses that path.

## 7. Check the sheet

```sh
node stills.mjs projects/name/index.html
node stills.mjs projects/name/index.html 600 1980 4200
```

Without times, it takes a frame near the end of each scene, with everything on screen. With times, in milliseconds, it shows that instant. **Open `sheet.jpg` and answer, scene by scene:**

1. Can you tell the topic from the image alone, without reading?
2. Is there a real photo, or did it turn into a drawing of shapes? In `cartoon`: do the characters act out the sentence, or just stand there?
3. Does any scene look like the previous one? Is any frame empty, dark or with a small subject?
4. Does the caption or the credit cover something? Is any text cut?
5. Does the on-screen text repeat the voice?

Fix what fails and take another sheet. Do at least one round of fixes: the first build is almost never the best. At the end, say what is still weak instead of praising it.

For the person to watch with sound: `node serve.mjs projects/name --open`. Hand over that command, the folder and the sources.

## 8. MP4 only on request

```sh
node render.mjs projects/name/index.html
```

Requires FFmpeg. Exports with audio, in the film's ratio, and never overwrites an existing MP4. Audio from the free plan on the Fish site is for non-commercial use only. Read the [terms](https://fish.audio/plan/) before monetizing.
