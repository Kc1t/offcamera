<p align="center"><img src="media/cover.webp" alt="offcamera: type a topic and a style, get a narrated video. Five styles: explainer, board, cartoon, iceberg and map"></p>

<p align="center"><b>English</b> · <a href="README.pt-BR.md">Português</a></p>

Give your coding AI a topic. It researches, writes the script, narrates it, finds the photos and edits the video. You record nothing.

The voice is [Fish Audio](https://fish.audio/) S3 Pro, and every scene lands on the exact word that names it. Works with Claude Code, Codex, Gemini CLI, Cursor and any coding AI that can read files.

## Install

You don't need to install anything first. Copy the text in your language and paste it into Claude Code, Codex or another AI that runs commands on your computer:

<details open>
<summary><b>English</b></summary>

```text
Install the offcamera skill for me: https://github.com/Kc1t/offcamera

1. Check which AI you are and which system I use. Put the skill in your own skills folder, named offcamera. If I don't have Git, download the ZIP.
2. Read the "Setup" part of its SKILL.md and install whatever is missing on my computer, like Node.js and FFmpeg. Tell me before each program.
3. Also install the Fish Audio plugin, which makes the voice through MCP: https://github.com/fishaudio/fish-audio-plugin
4. Ask me to reload the skills and the plugins, and tell me exactly what to type.
5. Send me the link to create a Fish Audio account, in case I don't have one, and open the sign-in page for me. At the end, test it and tell me if it worked.

I'm not a programmer: use simple words, one step at a time. Never ask for my password in the chat.
```

</details>

<details>
<summary><b>Português (Brasil)</b></summary>

```text
Instale a skill offcamera para mim: https://github.com/Kc1t/offcamera

1. Veja qual IA você é e qual é o meu sistema. Coloque a skill na sua pasta de skills, com o nome offcamera. Se eu não tiver o Git, baixe o ZIP.
2. Leia a parte "Setup" do SKILL.md dela e instale o que faltar no meu computador, como o Node.js e o FFmpeg. Avise-me antes de instalar cada programa.
3. Instale também o plugin da Fish Audio, que faz a voz pelo MCP: https://github.com/fishaudio/fish-audio-plugin
4. Peça para eu recarregar as skills e os plugins e diga exatamente o que digitar.
5. Mande-me o link para criar a conta na Fish Audio, caso eu não tenha, e abra a página de login para mim. No fim, teste e diga se funcionou.

Eu não sou programador: use palavras simples e explique um passo por vez. Nunca peça a minha senha no chat.
```

</details>

When it asks about Fish Audio:

1. No account yet? [Create one here](https://fish.audio/?fpr=wl1ol9) (affiliate link).
2. In Claude Code, type `/reload-skills` and then `/reload-plugins --force` when it asks. No need to close anything. In other AIs, open a new session.
3. The Fish page opens in your browser: sign in and press **Allow**. It may ask for a code sent to your email. No key to copy.

## Styles

<table>
  <tr>
    <td width="50%"><img src="media/contrails.gif" alt="Explainer about the white lines planes leave"><br><b>Explainer</b>: a concept, a number, a comparison<br><code>/offcamera why planes leave white lines in the sky</code></td>
    <td width="50%"><img src="media/art-heist.gif" alt="Investigation board about the Gardner Museum heist"><br><b>Investigation board</b>: a case, a crime, clues<br><code>/offcamera the $500 million art heist, board style</code></td>
  </tr>
  <tr>
    <td width="50%"><img src="media/cartoon.webp" alt="A man yawns and his dog yawns after him"><br><b>Cartoon</b>: behavior, everyday life, a funny fact<br><code>/offcamera why yawning is contagious, cartoon style</code></td>
    <td width="50%"><img src="media/two-voices.webp" alt="Two cartoon characters talk about WannaCry"><br><b>Cartoon with two voices</b>: a conversation, each mouth with its own voice<br><code>/offcamera two friends talk about WannaCry, cartoon style</code></td>
  </tr>
  <tr>
    <td width="50%"><img src="media/map.webp" alt="Satellite map from Krakatoa to Rodrigues"><br><b>Satellite map</b>: a place, a route, a disaster<br><code>/offcamera the volcano heard 4,800 km away, map style</code></td>
    <td width="50%"><img src="media/iceberg.webp" alt="Iceberg of the most expensive bugs"><br><b>Iceberg</b>: a list from well known to obscure<br><code>/offcamera the most expensive bugs, iceberg style</code></td>
  </tr>
</table>

Any style works in English, Portuguese or another language. Explainer, cartoon and two voices are 16:9. Board and map go 16:9 or vertical. Iceberg is vertical.

The previews are silent. To hear the narration, run `npm run examples` after installing. No key needed.

## Install by hand

You need [Node.js 22 or newer](https://nodejs.org) and [FFmpeg](https://ffmpeg.org/download.html). [Git](https://git-scm.com/downloads) is optional: without it, download the [ZIP](https://github.com/Kc1t/offcamera/archive/refs/heads/main.zip), unzip it, rename the folder to `offcamera` and move it to the skills folder.

macOS and Linux:

```sh
git clone https://github.com/Kc1t/offcamera.git ~/.claude/skills/offcamera
cd ~/.claude/skills/offcamera
npm install
```

Windows (PowerShell):

```powershell
git clone https://github.com/Kc1t/offcamera.git "$HOME\.claude\skills\offcamera"
cd "$HOME\.claude\skills\offcamera"
npm install
```

Then install the official Fish Audio plugin, open Claude Code and ask for `/offcamera setup` to sign in:

```sh
claude plugin marketplace add fishaudio/fish-audio-plugin
claude plugin install fish-audio@fish-audio
```

Without Git, use `claude mcp add --scope user --transport http fish-audio https://api.fish.audio/mcp` instead. In Codex, it is one command: `codex mcp add fish-audio --url https://api.fish.audio/mcp`. For other AIs, see the [Fish guide](https://docs.fish.audio/overview/mcp).

`npm run check` says what is missing on your computer and which command fixes it. If you have no Chrome or Edge, run `npx playwright install chromium` too.

**Prefer an API key?** `npm run setup` opens `.env` for you to paste it. [Create the key here](https://fish.audio/app/developers/api-keys/), type **Scoped**, permission **Standard Inference**. A key spends only API credit, not the credits of the site.

### Other AIs

| AI | How to use it |
| --- | --- |
| Codex and Gemini CLI | Put the folder in `~/.agents/skills/offcamera`. |
| Antigravity | Put the folder in `~/.gemini/config/skills/offcamera`. |
| Cursor and others | Open the folder and ask: "Read AGENTS.md and make a video about this topic". |

## Make a video

```text
/offcamera the virus that shut down hospitals in 2017
```

The topic is enough. The AI picks the style and the voice, shows you the script and the price of the narration, and waits for your ok before spending anything. Then it opens the video in your browser, and only exports the MP4 when you approve. Want something specific? Say it: "board style, vertical, 60 seconds, in Portuguese".

## Voices

| English | Portuguese | Good for |
| --- | --- | --- |
| `narrator` | `narrador` | most videos |
| `second` | `segunda` | a second voice that asks and reacts |
| `detective` | `detetive` | investigation and suspense |
| `calm` | `calmo` | slow and serious |
| `woman` | `mulher` | female narration |

To use another one, open it in the [Fish library](https://fish.audio/discovery/), copy the link and tell your AI: "use this voice". S3 Pro speaks other languages too: pick a voice in that language. Check the rights first, since the library has clones of characters and real people.

In the script, direction goes in brackets:

```text
<|speaker:0|>[curious] What does this clue reveal?
<|speaker:1|>[calm] Look at the date on the document.
```

## What it costs

offcamera is free. Fish charges US$ 15 per million bytes of text on S3 Pro. A 40-second narration has 750 to 950 bytes: a little over one cent. With the Fish connection, the credits of your Fish account pay first, one per byte, and API credit covers the rest. On the free plan, changing the speed of the voice needs API credit. [Official pricing](https://docs.fish.audio/developer-guide/models-pricing/pricing-and-rate-limits).

Audio from the free plan on the Fish site is for non-commercial use only. Check [their terms](https://fish.audio/plan/) before monetizing.

## Troubleshooting

| What you see | What to do |
| --- | --- |
| Any installation error | `npm run check` |
| `/offcamera` does not show up | Close and reopen Claude Code. The folder must be `.claude/skills/offcamera`. |
| The AI does not find Fish Audio | Close and reopen it and ask for `/offcamera setup`. |
| HTTP 401 with a key | Wrong key: create another one and run `npm run setup`. |
| HTTP 402 with a key, or not enough credits | No API credit at Fish. It is separate from the credits on the site. New accounts may get some on [Get Started](https://fish.audio/app/developers/get-started/); otherwise add it on [Billing](https://fish.audio/app/developers/billing/). |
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
| `formats/` | The engines, templates and guides ([explainer](formats/explainer/guide.md), [cartoon](formats/cartoon/guide.md), [board, map and iceberg](formats/mural/guide.md)) |
| `voice/` | Narration and its helpers ([guide](voice/guide.md)) |
| `examples/` | Fourteen videos that play in the browser: two in English and twelve in Portuguese |
| `forks/` | Optional tools, cloned only if you choose them |

## License

The code is [MIT](LICENSE), by Kauã Miguel ([@Kc1t](https://github.com/Kc1t)). Photos, voices, logos and illustrations keep their own licenses, listed in [CREDITS.md](CREDITS.md). Read it before redistributing or monetizing the examples.
