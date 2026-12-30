# Voice and sync

There are two ways to narrate, and both write the same files. `voice/mcp.mjs` prepares the calls to the Fish connection and joins the results; the steps are in [SKILL.md](../SKILL.md). `voice/narrate.mjs` calls the API with a key. Run commands from the root of the skill. Node.js 22 or newer is enough for Fish; the Python helpers are optional.

```sh
node voice/narrate.mjs projects/name/script.txt --voices id0,id1 --speed 1.1 --out projects/name/voiceover.mp3 --dry-run
```

`--dry-run` does not read the key, makes no request and writes no audio. Remove it only for authorized generation. `--voice` takes the same list as `--voices`; do not use both. Without either, the script's language picks the default voices. `.env` sits in the root. `--model` is optional, default `s3-pro`; the cost shown always uses the S3 Pro price.

The API is `POST /v1/tts/stream/with-timestamp`, header `model: s3-pro`, and `reference_id` as text for one voice or a list for several. The `<|speaker:N|>` marks stay in the text that is sent. `prosody.speed` goes from 0.5 to 2. The SSE events join the audio in order, replace alignment snapshots of the same `chunk_seq` and add `chunk_audio_offset_sec` to local times. See the [timestamp docs](https://docs.fish.audio/api-reference/endpoint/openapi-v1/text-to-speech-stream-with-timestamps) and [prosody](https://docs.fish.audio/api-reference/endpoint/openapi-v1/text-to-speech).

The saved contract is a JSON list of `{w, p, i, f, speaker}`: the word, repeated in `w` and `p` so both engines read it, then its start (`i`) and end (`f`) in seconds. The JavaScript file defines `window.WORDS` and `window.TURNS`, grouped by speaker. Do not mix new audio with old times.

## Trim silence without transcribing again

Both narrators already cut silences over 0.3 s, except where the script has `[pause]`. Use this only for audio from somewhere else, or with other limits. Needs Python 3.10+, NumPy and FFmpeg. Install the helpers with `python -m pip install -r voice/requirements.txt`. Write to another folder to keep the source:

```sh
python voice/trim-silence.py projects/name/voiceover.mp3 --words projects/name/words.json --out projects/name/trimmed/voiceover.mp3
node voice/envelope.mjs projects/name/trimmed/voiceover.mp3
```

By default, pauses above 0.30 s become 0.12 s, with margins at the ends and a fade. It writes `cuts.json`, `words.json` and `words.js`. `--threshold`, `--max` and `--target` change that. For several inputs, pass one JSON per audio after `--words`, in the same order. Words that cross a removed region have their ends remapped; check words with zero length and lower the threshold if speech was cut. Without `--words`, you get only the audio and the report.

Copy the script and the film to the trimmed folder and regenerate the directions. Do not reuse directions or an envelope from before the cut:

```sh
node voice/directions.cjs projects/name/trimmed
```

`directions.cjs` reads the script and the words, matches the text and writes the time of the first word after each bracket. Mismatches show up in the terminal and need a look.

## Plan B with Whisper

Install separately: `python -m pip install faster-whisper num2words`. No model is downloaded while you use the examples, `--dry-run`, the envelope or the trim.

```sh
python voice/timings.py projects/name/voiceover.mp3 --script projects/name/script.txt --lang en --device auto
```

`WHISPER_MODEL` or `--model` sets a model name or local folder; the default is `large-v3`, which may need a download. `WHISPER_DEVICE` or `--device` takes `auto`, `cuda` and `cpu`. `auto` tries CUDA and falls back to CPU. `CUDA_DLL_DIRS` is a list of folders split by the system separator. `FFMPEG` sets the audio executable.

It reports words that were retranscribed or estimated. Listen to those: they are not as reliable as the times returned by Fish.
