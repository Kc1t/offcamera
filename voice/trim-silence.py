import argparse
import json
import math
import os
import subprocess
import sys
from pathlib import Path


RATE = 48000
CHANNELS = 2
WINDOW = 0.01
BETWEEN_FILES = 0.12
HEAD_MARGIN = 0.03
TAIL_MARGIN = 0.15
FADE = 0.008
FFMPEG = os.environ.get('FFMPEG', 'ffmpeg')


def read(file):
    import numpy as np
    cmd = [FFMPEG, '-v', 'error', '-i', str(file), '-ac', str(CHANNELS), '-ar', str(RATE), '-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, dtype=np.float32).reshape(-1, CHANNELS)


def write(pcm, out):
    import numpy as np
    cmd = [FFMPEG, '-v', 'error', '-y', '-f', 'f32le', '-ac', str(CHANNELS), '-ar', str(RATE), '-i', '-',
           '-c:a', 'libmp3lame', '-b:a', '192k', '-ar', str(RATE), '-ac', str(CHANNELS), str(out)]
    subprocess.run(cmd, input=np.ascontiguousarray(pcm, dtype=np.float32).tobytes(), check=True)


def voiced_spans(pcm, threshold):
    import numpy as np
    j = int(RATE * WINDOW)
    n = len(pcm) // j
    rms = np.sqrt(np.mean(pcm[:n * j].mean(axis=1).reshape(n, j) ** 2, axis=1))
    voice = 20 * np.log10(np.maximum(rms, 1e-9)) >= threshold
    edges = np.flatnonzero(np.diff(np.concatenate([[0], voice.astype(int), [0]])))
    return [(a * j, b * j) for a, b in zip(edges[::2], edges[1::2])]


def with_fade(block, fade_in, fade_out):
    import numpy as np
    block = block.copy()
    f = min(int(RATE * FADE), len(block) // 2)
    ramp = np.linspace(0, 1, f, dtype=np.float32)[:, None]
    if fade_in:
        block[:f] *= ramp
    if fade_out:
        block[len(block) - f:] *= ramp[::-1]
    return block


def trim(pcm, threshold, longest, target):
    import numpy as np
    voice = voiced_spans(pcm, threshold)
    if not voice:
        sys.exit(f'Error: nothing above {threshold} dB. Check the audio or lower --threshold.')
    start = max(0, voice[0][0] - int(RATE * HEAD_MARGIN))
    end = min(len(pcm), voice[-1][1] + int(RATE * TAIL_MARGIN))
    half = int(RATE * target / 2)
    kept, cuts, a = [], [], start
    for (_, speech_end), (next_start, _) in zip(voice, voice[1:]):
        if (next_start - speech_end) / RATE <= longest:
            continue
        kept.append((a, speech_end + half))
        cuts.append((speech_end + half, next_start - half))
        a = next_start - half
    kept.append((a, end))
    blocks = [with_fade(pcm[x:y], k > 0, k < len(kept) - 1) for k, (x, y) in enumerate(kept)]
    out = np.concatenate(blocks)
    joins, t = [], 0
    for (x, y), (c0, c1) in zip(kept, cuts):
        t += (y - x) / RATE
        joins.append({'out_s': round(t, 3), 'cut_from_s': round(c0 / RATE, 3), 'cut_to_s': round(c1 / RATE, 3), 'removed_s': round((c1 - c0) / RATE, 3)})
    return out, joins, start / RATE, (len(pcm) - end) / RATE


def remap(words, joins, head, duration):
    def time_at(t):
        removed = sum(max(0, min(t, e['cut_to_s']) - e['cut_from_s']) for e in joins)
        return round(min(duration, max(0, t - head - removed)), 6)
    out = []
    for p in words:
        word = p.get('w', p.get('p'))
        if not isinstance(word, str) or not word.strip():
            raise ValueError('Empty or invalid word.')
        if not all(isinstance(p.get(k), (int, float)) and math.isfinite(p[k]) for k in ('i', 'f')) or p['i'] < 0 or p['f'] < p['i']:
            raise ValueError('Invalid time at ' + word)
        out.append({**p, 'w': word, 'p': word, 'i': time_at(p['i']), 'f': time_at(p['f'])})
    return out


def save_words(words, folder):
    data = json.dumps(words, ensure_ascii=False, indent=2)
    turns = {}
    previous = None
    for p in words:
        speaker = str(p.get('speaker', 0))
        if previous != speaker:
            turns.setdefault(speaker, []).append([p['i'], p['f']])
        else:
            turns[speaker][-1][1] = p['f']
        previous = speaker
    (folder / 'words.json').write_text(data + '\n', encoding='utf8')
    (folder / 'words.js').write_text('window.WORDS=' + data + ';\nwindow.TURNS=' + json.dumps(turns) + ';\n', encoding='utf8')


def main():
    import numpy as np
    ap = argparse.ArgumentParser(description='Tightens the pauses of a narration. Several files are joined in order, 0.12 s apart.')
    ap.add_argument('inputs', nargs='+')
    ap.add_argument('--threshold', type=float, default=-45, help='dB below which it counts as silence (default -45)')
    ap.add_argument('--max', type=float, default=0.30, help='inner pauses longer than this are tightened (default 0.30 s)')
    ap.add_argument('--target', type=float, default=0.12, help='length of a tightened pause (default 0.12 s)')
    ap.add_argument('--out', default='voiceover.mp3')
    ap.add_argument('--words', nargs='+', help='one words.json per input, in the same order; remaps without Whisper')
    a = ap.parse_args()
    if not all(math.isfinite(v) for v in (a.threshold, a.max, a.target)) or a.max <= 0 or a.target < 0 or a.target >= a.max:
        ap.error('Use 0 <= target < max, with a positive max and a finite threshold.')
    if a.words and len(a.words) != len(a.inputs):
        ap.error('Give one words.json per input audio.')
    for e in a.inputs:
        if not Path(e).exists():
            sys.exit(f'Error: not found "{e}".')
    gap = np.zeros((int(RATE * BETWEEN_FILES), CHANNELS), dtype=np.float32)
    parts = [read(e) for e in a.inputs]
    words, offset = [], 0
    if a.words:
        for file, part in zip(a.words, parts):
            local = json.loads(Path(file).read_text(encoding='utf8'))
            valid = remap(local, [], 0, len(part) / RATE)
            words.extend({**p, 'i': p['i'] + offset, 'f': p['f'] + offset} for p in valid)
            offset += len(part) / RATE + BETWEEN_FILES
    pcm = np.concatenate([p for k, part in enumerate(parts) for p in ([gap, part] if k else [part])])
    out, joins, head, tail = trim(pcm, a.threshold, a.max, a.target)
    Path(a.out).parent.mkdir(parents=True, exist_ok=True)
    write(out, a.out)
    if a.words:
        save_words(remap(words, joins, head, len(out) / RATE), Path(a.out).parent)
    report = Path(a.out).with_name('cuts.json')
    report.write_text(json.dumps({
        'inputs': a.inputs, 'threshold_db': a.threshold, 'max_s': a.max, 'target_s': a.target,
        'before_s': round(len(pcm) / RATE, 3), 'after_s': round(len(out) / RATE, 3),
        'head_removed_s': round(head, 3), 'tail_removed_s': round(tail, 3), 'joins': joins,
    }, ensure_ascii=False, indent=2), encoding='utf8')
    print(f'Before: {len(pcm) / RATE:.2f} s')
    print(f'After: {len(out) / RATE:.2f} s ({len(joins)} pauses tightened)')
    print(f'Saved: {a.out} and {report}')


if __name__ == '__main__':
    main()
