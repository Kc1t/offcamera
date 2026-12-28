import argparse
import os

import numpy as np
from PIL import Image, ImageFilter

Image.MAX_IMAGE_PIXELS = None

FOLDER = os.path.dirname(os.path.abspath(__file__))
HIGH = os.environ.get('BLUE_MARBLE_HIGH')
N = 33
PRIOR_WEIGHT = 30
SIDE = 1800
EDGE = 4


def terms(x):
    r, g, b = x[:, 0:1], x[:, 1:2], x[:, 2:3]
    return np.hstack([np.ones_like(r), r, g, b, r * r, g * g, b * b, r * g, g * b, r * b,
                      r ** 3, g ** 3, b ** 3, r * r * g, r * r * b, g * g * r, g * g * b, b * b * r, b * b * g, r * g * b])


def measure_lut(high, reference):
    im = Image.open(high)
    im.draft('RGB', (im.width // 4, im.height // 4))
    ref = Image.open(reference).convert('RGB')
    reduced = im.convert('RGB').resize(ref.size, Image.LANCZOS)
    a = np.asarray(reduced, dtype=np.float32).reshape(-1, 3) / 255
    e = np.asarray(ref, dtype=np.float32).reshape(-1, 3) / 255
    idx = np.random.default_rng(0).choice(len(a), min(len(a), 1_500_000), replace=False)
    A, T = a[idx], e[idx]
    M = np.linalg.lstsq(terms(A), T, rcond=None)[0]
    grid = np.stack(np.meshgrid(*(np.linspace(0, 1, N),) * 3, indexing='ij'), -1).reshape(-1, 3)
    prior = np.clip(terms(grid) @ M, 0, 1)
    q = np.clip((A * (N - 1)).round().astype(int), 0, N - 1)
    key = (q[:, 0] * N + q[:, 1]) * N + q[:, 2]
    total, count = np.zeros((N ** 3, 3)), np.zeros(N ** 3)
    np.add.at(total, key, T)
    np.add.at(count, key, 1)
    nodes = ((total + PRIOR_WEIGHT * prior) / (count + PRIOR_WEIGHT)[:, None]).reshape(N, N, N, 3)
    lut = ImageFilter.Color3DLUT(N, nodes.transpose(2, 1, 0, 3).reshape(-1).tolist())
    d = (np.asarray(reduced.filter(lut), dtype=np.float32).reshape(-1, 3) / 255 - e) * 255
    print('mean error per channel after correction:', np.abs(d).mean(0).round(2), 'bias:', d.mean(0).round(2))
    return lut


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--high', default=HIGH)
    ap.add_argument('--reference', default=os.path.join(FOLDER, 'assets', 'earth.jpg'))
    ap.add_argument('--out', default=os.path.join(FOLDER, 'assets', 'tiles'))
    ap.add_argument('--quality', type=int, default=88)
    args = ap.parse_args()
    if not args.high:
        ap.error('Pass --high or set BLUE_MARBLE_HIGH.')
    lut = measure_lut(args.high, args.reference)
    os.makedirs(args.out, exist_ok=True)
    im = Image.open(args.high)
    im.load()
    rows, cols = im.height // SIDE, im.width // SIDE
    for r in range(rows):
        y0, y1 = r * SIDE - EDGE, (r + 1) * SIDE + EDGE
        span = np.asarray(im.crop((0, max(0, y0), im.width, min(im.height, y1))).convert('RGB'))
        span = np.pad(span, ((max(0, -y0), max(0, y1 - im.height)), (0, 0), (0, 0)), mode='edge')
        span = np.concatenate([span[:, -EDGE:], span, span[:, :EDGE]], axis=1)
        span = Image.fromarray(span).filter(lut)
        for c in range(cols):
            span.crop((c * SIDE, 0, (c + 1) * SIDE + 2 * EDGE, SIDE + 2 * EDGE)).save(os.path.join(args.out, f'r{r}c{c}.jpg'), quality=args.quality)
        del span
        print(f'row {r + 1}/{rows}')


if __name__ == '__main__':
    main()
