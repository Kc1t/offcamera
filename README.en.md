# Canal dark

Turn a topic into a faceless video narrated by [Fish Audio](https://fish.audio/) S3 Pro. Voice drives the edit: multiple speakers in one request, emotional direction, speed control and scenes anchored to individual word timestamps.

Includes a serif and water-effect 16:9 explainer, 9:16 and 16:9 investigation boards, a satellite map and an iceberg format. Any coding AI that can read files and run Node.js can use it, including Claude Code, Codex, Gemini CLI and Cursor. No agent-specific plugin is required.

## Installation

Copy the entire folder, keeping engines, fonts and examples together. Install Node.js 22+ with npm, then run inside the copied folder:

```sh
npm install
npx playwright install chromium
```

For an existing Playwright browser cache, set `PLAYWRIGHT_BROWSERS_PATH`. `CHROMIUM` or `CHROMIUM_EXECUTABLE_PATH` can point to a compatible executable. FFmpeg is needed only for audio trimming, envelopes, Whisper processing or MP4 export. Python 3.10+ is optional; helper dependencies are listed in `voz/requirements.txt`.

| Agent | Setup |
| --- | --- |
| Claude Code | Copy into `~/.claude/skills/canal-dark`, then invoke `/canal-dark topic`. |
| Codex | Copy it to `~/.codex/skills/canal-dark`. If your version does not load skills from that folder, open the skill folder and ask the agent to follow `AGENTS.md`. |
| Gemini CLI and Cursor | Open the folder and ask: “Read AGENTS.md and follow SKILL.md to make a video about this topic”. Explicit reading works even without automatic AGENTS.md loading. |

On Windows, `~` means your user directory. Install dependencies in the copy your agent uses. No repository cloning or publishing is required.

## Try it without an API key

All five examples include existing narration, word timestamps and scenes. From the root:

```sh
npm run servir
```

Open [the example list](http://127.0.0.1:8000/exemplos/). Choose vertical or horizontal Capital One, xz noir, iceberg, or the “Sem gravar nada” explainer (`sem-gravar-nada-16x9`), which shows the explainer style with two voices.

Press Space to play or pause. Boards also provide a button and scrubber; the explainer has native audio controls. Watching, capturing contact sheets and running tests require no API key.

```sh
npm run stills -- exemplos/capital-one-9x16/index.html
npm test
```

## Make a video

Ask your AI to follow `SKILL.md`, create a 40-second video about your topic, and reuse existing audio or `--seco` until you authorize narration. The workflow chooses a format, researches primary sources, writes `fontes.md` and `roteiro.txt`, prepares voice, builds scenes, generates a contact sheet and checks the preview. MP4 is exported only when requested.

For new narration, copy `.env.exemplo` to `.env` in the root and set `FISH_API_KEY=`. The environment variable takes precedence. Keep the key out of commits, screenshots and logs.

```text
<|speaker:0|>[curious] What does this clue reveal?
<|speaker:1|>[calm] Look at the date on the document.
```

```sh
npm run narrar -- projeto/roteiro.txt --vozes id0,id1 --velocidade 1.1 --saida projeto/voiceover.mp3 --seco
```

Replace IDs with voices from Fish's library. `--voz` aliases `--vozes`. Dry mode prints the request and cost estimate without network access, credentials or audio output. Remove `--seco` only for authorized generation. Default model: `s3-pro`; `--modelo` allows an explicit alternative. Speed uses the API's `prosody.speed`. Output includes MP3, JSON and JavaScript word timestamps and speaker turns compatible with both engines. See [the voice guide](voz/guia.md) for silence trimming with timestamp remapping and optional Whisper recovery.

**Cost:** input UTF-8 bytes, including markup, × 15 ÷ 1,000,000 US dollars for S3 Pro. Example: 1,000 bytes cost $0.015. The estimate uses this list price even when another model is selected. [Official pricing](https://docs.fish.audio/developer-guide/models-pricing/pricing-and-rate-limits).

**Commercial use:** audio generated on Fish's free plan is for non-commercial use only. Check your plan and voice rights before monetizing; creative subscriptions and API credit are separate products. [Fish terms](https://fish.audio/plan/).

## Review and export

```sh
node stills.mjs projeto/index.html
node stills.mjs projeto/index.html 600 1980 4200
```

One command supports both engines. Without explicit times, it captures twelve samples; explicit times are milliseconds. Output is `folha.jpg` and `quadros/*.png` alongside the HTML, preserving the aspect ratio. Open them and inspect images, readability, cuts and synchronization. The portable guard limits browser jobs to two:

```sh
node trava.mjs "node stills.mjs projeto/index.html"
```

Only when MP4 is wanted, with FFmpeg on PATH or configured through `FFMPEG`:

```sh
node render.mjs projeto/index.html
```

Produces `projeto/filme.mp4` at 30 fps with narration and the film's aspect ratio. Existing MP4 files are not overwritten. `node formatos/mural/render.cjs projeto --stills 1,5,12` remains available with times in seconds; prefer the unified root command.

## Contents and licensing

`SKILL.md` defines the workflow; `formatos/` holds both engines and starter templates; `voz/` holds narration helpers; `exemplos/` contains five browser-playable videos; `test/` and `decisoes/` contain checks and new architecture decisions. [Optional forks](forks/README.md) are cloned only when selected, into ignored subdirectories.

Kauã Miguel's own code uses [MIT](LICENSE). Assets retain their individual licenses in [CREDITOS.md](CREDITOS.md), including the email screenshot's unconfirmed license and the illustrations' provenance. `.gitignore` does not remove third-party license obligations. Review credits before redistribution or monetization.
