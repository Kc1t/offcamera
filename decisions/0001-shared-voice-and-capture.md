# ADR 0001: shared voice and capture

Date: December 20, 2026. Status: accepted. Names updated on December 27, 2026, when the project became offcamera.

## Context

The skill joins two engines. The explainer reads words from `w` or `p`; the board and the direction extractor read `p`. Separate narrators would drift apart in cost, key handling, alignment and speed. The original capture scripts also assumed different ratios and local paths.

## Decision

One narrator. In `voice/narrate.mjs`, `buildBody` validates voices and speed, `unifyWords` saves `w` and `p` with the same times, and `markTurns` links speakers when the text can be aligned.

One capture. In `capture.mjs`, `createFileServer` serves local files with restricted paths, and `withFilm` detects size and engine through the time hooks both engines expose. The sheet command takes milliseconds and keeps the ratio. Fish documents `prosody.speed`, so there is no second speed-up and no scaling of the returned times.

The map uses `earth.jpg` by default. Tiles load only when set. Forks stay out of the package.

## Rejected

- Two narrators: duplicated credentials, estimates and protocol handling.
- Rewriting both engines around a new word field: larger scope and broken examples.
- Whisper after every cut: wastes alignment that already exists; the trim remaps the times.
- FFmpeg `atempo` as the default speed: the API already offers the control.
- Bundling tiles and forks: a bigger package with no gain for the examples.

## Consequences

The JSON repeats each word in two fields, in exchange for direct compatibility. Directions and the envelope must be regenerated after trimming audio. Words estimated by Whisper need a listen. The compact map loses sharpness in big zooms.
