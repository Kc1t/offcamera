---
name: offcamera
description: Turn a topic into a faceless narrated video with Fish Audio S3 Pro, scenes synced to each spoken word, and one of five styles - explainer, investigation board, cartoon with characters, satellite map or iceberg. Use when the person asks for a narrated video, short, reel or explainer without recording, in English, Portuguese or another language, wants to edit a project made with offcamera, or asks for offcamera setup.
---

# offcamera

This folder is the base for any coding AI. The Fish voice drives the edit: emotion, several voices in one call and the time of every word. Nothing here depends on private commands of one AI vendor. Each production lives in its own folder, never on top of the examples. Installation and commands are in [README.md](README.md).

**Language.** Write the script, the on-screen text and your replies in the language of the request, unless the person asks for another. Create the project with `--lang en` or `--lang pt`. For another language, use `--lang en`, change `lang` in `index.html` and `locale` in `film.js`, and pick a voice in that language by its Fish ID.

## Setup

Follow this when the person asks for `setup`, when you are installing the skill for the first time, or when Fish Audio is not connected. Talk in plain words, one step at a time, and skip what is already done.

1. **Skills folder.** The skill lives in a folder named `offcamera` inside the skills folder of the AI you are: Claude Code `~/.claude/skills`, Codex and Gemini CLI `~/.agents/skills`, Antigravity `~/.gemini/config/skills`. For another AI, check its documentation. Never overwrite an `offcamera` folder that is already there: it may hold a key and videos.
2. **Git is optional.** Without it, download `https://github.com/Kc1t/offcamera/archive/refs/heads/main.zip`, unzip it and rename `offcamera-main` to `offcamera`.
3. **Programs.** Node.js 22 or newer is required. FFmpeg joins the narration, cuts the silences and exports the MP4. Say what you will install and wait for the ok before each one.
   - Windows: `winget install --id OpenJS.NodeJS.LTS -e` and `winget install --id Gyan.FFmpeg -e`.
   - macOS: `brew install node ffmpeg`. Without Homebrew, send the person to https://nodejs.org and https://ffmpeg.org/download.html.
   - Linux: the package manager of the system. Check that the Node version is 22 or newer.
   - A terminal that was already open does not see a new program. In PowerShell, reload it with `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')`. If it still is not found, ask the person to close and reopen the AI.
   - If PowerShell blocks `npm` because scripts are disabled, use `npm.cmd` with the same arguments. Do not change the execution policy.
4. **Dependencies.** Run `npm install` in this folder, then `npm run check`. Everything should be ok; the Fish key is optional. If the browser is missing, run `npx playwright install chromium`.
5. **Fish Audio.** The voice comes from the Fish connection (MCP): the person only signs in, without a key. If you already have the Fish `text_to_speech` tool, go to step 6. First install it:
   - Claude Code: run `claude plugin marketplace add fishaudio/fish-audio-plugin`, then `claude plugin install fish-audio@fish-audio`. Then ask the person to type these, one at a time, and tell you when it is done. You cannot type them, and nothing has to be closed:

     ```text
     /reload-skills
     /reload-plugins --force
     ```

     If the plugin fails, for example without Git, or if a command does not exist in this version or in the desktop app: run `claude mcp add --scope user --transport http fish-audio https://api.fish.audio/mcp` when the plugin is not installed, then ask the person to close and reopen Claude Code and type `/offcamera setup`. Never leave both the plugin and the separate server.
   - Codex: `codex mcp add fish-audio --url https://api.fish.audio/mcp`. It opens the sign-in page, so send the message below before running it. Then ask the person to open a new session.
   - Antigravity: `agy mcp add --type http fish-audio https://api.fish.audio/mcp`. Then the person reopens it, types `/mcp`, picks `fish-audio`, chooses **Authenticate** and pastes the code from the browser there.
   - Another AI: follow https://docs.fish.audio/overview/mcp.

   When it is time to sign in, send this message, in the person's language, with the full link:

   > Everything is installed. Only the voice is missing.
   > 1. No Fish Audio account yet? Create one here: https://fish.audio/?fpr=wl1ol9 (affiliate link of the skill's author)
   > 2. With the account ready, I open the Fish sign-in page in your browser. You sign in and press **Allow**. Fish may ask for a 6-digit code it sends to your email.
   > 3. Can I open it?

   In Claude Code, after the yes, call the `authenticate` tool of the Fish server, whose name has `fish-audio` in it. If it returns a link, send it to the person. Without that tool, the person types `/mcp`, picks `fish-audio` and chooses **Authenticate**. Do not run `claude mcp login` yourself: it only works in a terminal the person types in.
   Never ask for a password or a code in the chat, and never type them for the person.
   **Plan B, a key.** If the AI has no MCP, or the person prefers it: create a key at https://fish.audio/app/developers/api-keys/ (type Scoped, permission Standard Inference), then run `npm run setup`, which opens `.env` for the person to paste it. A key only spends API credit. Never read `.env` and never ask for the key in the chat.
6. **Test.** Run `npm run check` and call `get_credit_balance` of Fish, which is free. Tell the person, in plain words, that it is connected and how much credit there is, and give one example request to try.

## Short requests

If the person gives only a topic, do not ask questions: use the defaults and say which ones you chose. Defaults: 40 seconds, format from the table below, voice `narrator` (`detective` for cases and suspense), speed 1.15. In Portuguese: `narrador` and `detetive`. Stop only twice: before generating the narration, to show the script, the voice, the length and the price from the plan, and at the preview, before exporting. If something in the installation fails, run `npm run check` and explain the fix in plain words.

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

Voices are in [voice/voices.json](voice/voices.json), by name. English: `narrator`, `second`, `detective`, `calm`, `woman`. Portuguese: `narrador`, `segunda`, `detetive`, `calmo`, `mulher`. Any voice from the Fish library works too: pass its ID, the last part of a link such as `https://fish.audio/m/ID/`, or find one with `search_voices`. Do not suggest clones of real people or characters.

**With the Fish connection.** Use it whenever you have the Fish `text_to_speech` tool.

1. Call `get_credit_balance`, which is free. `tts_max_text_bytes_per_call` is the limit of each call. The plan credits pay first; if they do not cover a call, API credit pays all of it. If neither covers it, say so before going on. A speed other than 1 needs a paid plan or API credit: without them, leave `--speed` out.
2. Plan. It splits the script inside the limit and shows the length and the price, without spending:

   ```sh
   node voice/mcp.mjs plan projects/name/script.txt --voices detective --speed 1.15 --limit 500
   ```

   Adjust the text until it is close to the requested length. Show the script, the voice, the length and the price, and wait for the ok.
3. After the ok, call `text_to_speech` once for each item, with the fields exactly as printed. Never repeat a call: it charges again. If it answers `running`, wait and use `get_speech` with the `task_id`. If `next_segment_offset` is not null, get the other pages with `get_speech` too.
4. Save each result in the project as `part-1.json`, `part-2.json` and so on, with its `audio_url` and every segment, in order. To write less, a segment can be `["Word", 0.08, 0.32]`: text, start and end. `{"audio_url": "...", "segments": [["Word", 0.08, 0.32], ...]}`.
5. Join them: `node voice/mcp.mjs save projects/name`.

**With a key.** Without the connection, but with a key in `.env`: run `node voice/narrate.mjs projects/name/script.txt --voices detective --speed 1.15 --out projects/name/voiceover.mp3 --dry-run`, show the same information and, after the ok, repeat once without `--dry-run`. Never print, open or copy the key.

With neither, go to step 5 of Setup.

Both ways write `voiceover.mp3`, `words.json` and `words.js`, with the time of every word, and **shorten every silence over 0.3 s** to 0.18 s. For a pause that has to stay, write `[pause]` in the script at that point. `--keep-pauses` keeps them all. The real length varies by up to 20%: if it differs, adjust the scenes, do not generate again. To change only the voice, plan again with the other voice, narrate, and keep the scenes: they follow the words. Write the directions in brackets in the language of the script. Speed goes from 0.5 to 2; 1.1 to 1.25 holds attention better in short videos.

Board, map and iceberg also need `node voice/envelope.mjs projects/name/voiceover.mp3` and `node voice/directions.cjs projects/name`, again after every new narration. If you cannot listen to audio, say so and ask the person to check proper names. Other cases: [voice guide](voice/guide.md).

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
- The film ends within a second of the last word: no silent tail.
- Every entrance ends at rest. Each frame depends only on time: no timers, accumulated physics or CSS transitions.

For styles from other projects, read [forks/README.md](forks/README.md). Clone only when the person chooses that path.

## 7. Check the sheet

```sh
node stills.mjs projects/name/index.html
node stills.mjs projects/name/index.html 600 1980 4200
```

Without times, it takes a frame near the end of each scene, with everything on screen. With times, in milliseconds, it shows that instant and replaces `sheet.jpg`. **Open `sheet.jpg` and answer, scene by scene:**

1. Can you tell the topic from the image alone, without reading?
2. Is there a real photo, or did it turn into a drawing of shapes? In `cartoon`: do the characters act out the sentence, or just stand there?
3. Does any scene look like the previous one? Is any frame empty, dark or with a small subject?
4. Does the caption or the credit cover something? Is any text cut?
5. Does the on-screen text repeat the voice?

Fix what fails and take another sheet. Do at least one round of fixes: the first build is almost never the best. At the end, say what is still weak instead of praising it.

## 8. Preview first, MP4 only after approval

Never export before the person approves. The preview opens at once; the MP4 takes minutes. When the sheet is good, start this in the background and leave it running:

```sh
node serve.mjs projects/name --open
```

If the port is taken, add another number at the end, such as `8001`. It opens the video in the browser, with sound. Say so in one line, with the link it prints, and ask: "Do you want to change anything, or can I export the MP4?" For each change, edit the project and ask the person to reload the page. Do not take a full sheet again for a small change: check only the times that changed.

After the approval:

```sh
node render.mjs projects/name/index.html
```

Exports with audio, in the film's ratio, and never overwrites an existing MP4. Audio from the free plan on the Fish site is for non-commercial use only. Read the [terms](https://fish.audio/plan/) before monetizing.
