import argparse
import json
import os
import subprocess
import sys
from pathlib import Path

import numpy as np

FPS = 30
TAXA = 48000
PISO_DB = -45


def ler_mono(arquivo):
    cmd = [os.environ.get('FFMPEG', 'ffmpeg'), '-v', 'error', '-i', str(arquivo), '-ac', '1', '-ar', str(TAXA), '-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, dtype=np.float32)


def envelope(pcm):
    quadro = TAXA // FPS
    n = int(np.ceil(len(pcm) / quadro))
    blocos = np.pad(pcm, (0, n * quadro - len(pcm))).reshape(n, quadro)
    rms = np.sqrt(np.mean(blocos ** 2, axis=1))
    db = 20 * np.log10(np.maximum(rms, 1e-9))
    teto = np.percentile(db[db > PISO_DB], 95) if np.any(db > PISO_DB) else 0
    return np.clip((db - PISO_DB) / max(1e-6, teto - PISO_DB), 0, 1)


def main():
    ap = argparse.ArgumentParser(description='Volume da narração por quadro (1/30 s) para o mascote quicar sem WebAudio.')
    ap.add_argument('audio', nargs='?', default='voiceover.mp3')
    ap.add_argument('--saida', default='envelope.js')
    a = ap.parse_args()
    if not Path(a.audio).exists():
        sys.exit(f'Erro: não achei o áudio "{a.audio}".')
    v = envelope(ler_mono(a.audio))
    Path(a.saida).write_text(f'window.ENVELOPE = {{ fps: {FPS}, v: {json.dumps([round(float(x), 3) for x in v])} }};\n', encoding='utf8')
    print(f'{a.saida}: {len(v)} quadros ({len(v) / FPS:.2f} s), {np.mean(v > .1) * 100:.0f}% com voz')


if __name__ == '__main__':
    main()
