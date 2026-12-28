<p align="center"><img src="media/banner.jpg" alt="offcamera: give your AI a topic, get a narrated video"></p>

<p align="center"><b>English</b> · <a href="README.pt-BR.md">Português</a></p>

Give your coding AI a topic. It researches, writes the script, narrates it, finds the photos and edits the video. You record nothing.

The voice is [Fish Audio](https://fish.audio/) S3 Pro, and every scene lands on the exact word that names it. Works with Claude Code, Codex, Gemini CLI, Cursor and any coding AI that can read files.

<table>
  <tr>
    <td width="50%"><img src="media/contrails.gif" alt="Explainer about why planes leave white lines"><br><b>Explainer</b><br><code>/offcamera why planes leave white lines in the sky</code></td>
    <td width="50%"><img src="media/art-heist.gif" alt="Investigation board about the Gardner Museum heist"><br><b>Investigation board</b><br><code>/offcamera the $500 million art heist, board style</code></td>
  </tr>
</table>

The GIFs are silent. To hear the narration, run `npm run examples` after installing. No key needed.

## Install

You need [Node.js 22 or newer](https://nodejs.org) and [Git](https://git-scm.com/downloads).

### The easy way: ask your AI

Paste this into Claude Code:

```text
Install the skill at https://github.com/Kc1t/offcamera in my Claude Code skills folder, as "offcamera". Run npm install inside it and copy .env.example to .env. Tell me where the .env file is so I can paste my key myself. Never ask me for the key in the chat.
```

Then:

1. Create a key at [fish.audio/app/developers/api-keys](https://fish.audio/app/developers/api-keys), type **Scoped**, permission **Standard Inference**.
2. Paste it into the `.env` file, after `FISH_API_KEY=`.
3. Ask your AI to run `npm run check` in the skill folder.
4. Close and reopen Claude Code.

### By hand

macOS and Linux:

```sh
git clone https://github.com/Kc1t/offcamera.git ~/.claude/skills/offcamera
cd ~/.claude/skills/offcamera
npm install
cp .env.example .env
npm run check
```

Windows (PowerShell):

```powershell
git clone https://github.com/Kc1t/offcamera.git "$HOME\.claude\skills\offcamera"
cd "$HOME\.claude\skills\offcamera"
npm install
copy .env.example .env
npm run check
```

`npm run check` says what is missing and which command fixes it. If you have no Chrome or Edge, run `npx playwright install chromium` too.

### Other AIs

| AI | How to use it |
| --- | --- |
| Codex | Clone into `~/.codex/skills/offcamera`, or open the folder and ask it to follow `AGENTS.md`. |
| Gemini CLI and Cursor | Open the folder and ask: "Read AGENTS.md and make a video about this topic". |

## Make a video

```text
/offcamera the virus that shut down hospitals in 2017
```

The topic is enough. The AI picks the format and the voice, shows you the script and the price of the narration, and waits for your ok before spending anything. Want something specific? Say it: "board style, vertical, 60 seconds, in Portuguese".

## Formats

| | Format | Good for |
| --- | --- | --- |
| <img src="media/wannacry.gif" width="300" alt="WannaCry explainer"> | **Explainer**, 16:9 | a concept, a number, a comparison |
| <img src="media/just-a-prompt.gif" width="300" alt="Investigation board with videos"> | **Investigation board**, 16:9 or 9:16 | a case, a crime, clues |
| <img src="media/iceberg.gif" width="150" alt="Iceberg of the most expensive bugs"> | **Iceberg**, 9:16 | a list from well known to obscure |
| <img src="media/map.jpg" width="150" alt="Satellite map"> | **Satellite map**, 9:16 or 16:9 | a place, a route, a disaster |

The repo ships nine finished examples: two in English and seven in Portuguese.

## Voices

| English | Portuguese | Good for |
| --- | --- | --- |
| `narrator` | `narrador` | most videos |
| `second` | `segunda` | a second voice that asks and reacts |
| `detective` | `detetive` | investigation and suspense |
| `calm` | `calmo` | slow and serious |
| `woman` | `mulher` | female narration |

To use another one, copy its ID from the Fish library and pass it instead of the name, or add it to [voice/voices.json](voice/voices.json). S3 Pro speaks other languages too: pick a voice in that language. Check the rights first, since the library has clones of characters and real people.

In the script, direction goes in brackets:

```text
<|speaker:0|>[curious] What does this clue reveal?
<|speaker:1|>[calm] Look at the date on the document.
```

## What it costs

offcamera is free. Fish charges US$ 15 per million bytes of text on S3 Pro. A 40-second narration has 750 to 950 bytes: a little over one cent. [Official pricing](https://docs.fish.audio/developer-guide/models-pricing/pricing-and-rate-limits).

Audio from the free plan on the Fish site is for non-commercial use only. Check [their terms](https://fish.audio/plan/) before monetizing.

## Troubleshooting

| What you see | What to do |
| --- | --- |
| Any installation error | `npm run check` |
| `/offcamera` does not show up | Close and reopen Claude Code. The folder must be `.claude/skills/offcamera`. |
| HTTP 401 when narrating | Wrong key: create another one and paste it into `.env`. |
| HTTP 402 when narrating | No API credit left at Fish. |
| The voice misreads a name | Spell it the way it sounds, only in `script.txt`. |

## Doing it by hand

Your AI runs all of this for you. Step by step, it is:

```sh
node new.mjs my-video --format explainer
node voice/narrate.mjs projects/my-video/script.txt --out projects/my-video/voiceover.mp3 --dry-run
node photos.mjs search "volcano eruption" --project projects/my-video
node stills.mjs projects/my-video/index.html
node serve.mjs projects/my-video --open
node render.mjs projects/my-video/index.html
```

| Command | What it does |
| --- | --- |
| `new.mjs` | Creates the project, wired to the engine. `--lang pt` for Portuguese. |
| `narrate.mjs` | Generates the voice and the time of every word. With `--dry-run` it only shows the cost. |
| `photos.mjs` | Finds openly licensed photos on Wikimedia Commons and Openverse and records each credit. |
| `stills.mjs` | Takes one frame per scene and builds `sheet.jpg`. |
| `render.mjs` | Exports the MP4. Needs [FFmpeg](https://ffmpeg.org/download.html), as do the board, map and iceberg formats. |

Your videos live in `projects/`, outside Git.

## Inside the repo

| Folder | What is in it |
| --- | --- |
| `SKILL.md` | The workflow the AI follows |
| `formats/` | The two engines, templates and guides ([explainer](formats/explainer/guide.md), [board, map and iceberg](formats/mural/guide.md)) |
| `voice/` | Narration and its helpers ([guide](voice/guide.md)) |
| `examples/` | Nine videos that play in the browser |
| `forks/` | Optional tools, cloned only if you choose them |

## License

The code is [MIT](LICENSE), by Kauã Miguel ([@Kc1t](https://github.com/Kc1t)). Photos, voices, logos and illustrations keep their own licenses, listed in [CREDITS.md](CREDITS.md). Read it before redistributing or monetizing the examples.
