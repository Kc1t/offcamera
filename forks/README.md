# Optional tools

Checked against the real repositories on December 20, 2026. No fork was cloned or bundled. The AI clones only on request, when the person chooses and authorizes it, into `forks/<name>/`. Those folders are in `.gitignore`.

| Project | License | Use |
| --- | --- | --- |
| [harry0703/MoneyPrinterTurbo](https://github.com/harry0703/MoneyPrinterTurbo) | [MIT](https://github.com/harry0703/MoneyPrinterTurbo/blob/main/LICENSE) | Short videos from a topic, with script, footage, voice and captions. |
| [OpenMontageInc/OpenMontage](https://github.com/OpenMontageInc/OpenMontage) | [AGPL-3.0](https://github.com/OpenMontageInc/OpenMontage/blob/main/LICENSE) | Agent-driven production and editing, with several providers. The old address `calesthio/OpenMontage` redirects there. |
| [ManimCommunity/manim-voiceover](https://github.com/ManimCommunity/manim-voiceover) | [MIT](https://github.com/ManimCommunity/manim-voiceover/blob/main/LICENSE) | Syncs narration, bookmarks and Manim animations. |

With permission, run only the chosen clone, from the root:

```sh
git clone https://github.com/harry0703/MoneyPrinterTurbo.git forks/MoneyPrinterTurbo
git clone https://github.com/OpenMontageInc/OpenMontage.git forks/OpenMontage
git clone https://github.com/ManimCommunity/manim-voiceover.git forks/manim-voiceover
```

Record the revision before adapting it and keep the project's license. Do not copy AGPL code into the MIT engines. `.gitignore` avoids accidental inclusion but does not cancel the AGPL.

## Plugging in S3 Pro

These are proposals. They were not built or tested.

**MoneyPrinterTurbo** already has a [Fish provider](https://github.com/harry0703/MoneyPrinterTurbo/blob/main/app/providers/tts/fish_audio.py) with `prosody.speed` and a configurable model. Select `s3-pro`; to get the same experience as here, swap the simple endpoint for the one with timestamps, read the cumulative snapshots and turn words into captions. Extend `reference_id` to a list and keep the speaker marks. Do not change speed a second time on audio the API already sped up.

**OpenMontage**: its [provider guide](https://github.com/OpenMontageInc/OpenMontage/blob/main/docs/PROVIDERS.md) uses `model_id` to select speech. Start by importing the MP3 and times from `voice/narrate.mjs` as external assets. For a direct integration, inspect the cloned revision and register a Fish adapter. The internal API names were not verified; do not assume them. Make the changes only inside the AGPL fork.

**manim-voiceover**: its [service base](https://github.com/ManimCommunity/manim-voiceover/blob/main/src/manim_voiceover/services/base.py) has `SpeechService` and the `timestamps_to_word_boundaries` converter. Build a Fish service on that contract: cached audio, words turned into `word_boundaries` and offsets in the unit the tracker expects. Open the tracker to check that unit; never guess it. Keep bookmarks out of the spoken text and the global speed at 1 when `prosody.speed` was already applied.

None of these is needed to open the examples or use the engines.
