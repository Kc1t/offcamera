import argparse
import os

import numpy as np
from PIL import Image, ImageFilter

Image.MAX_IMAGE_PIXELS = None

PASTA = os.path.dirname(os.path.abspath(__file__))
ALTA = os.environ.get('BLUE_MARBLE_HIGH')
N = 33
PESO_PRIOR = 30
LADO = 1800
BORDA = 4


def termos(x):
    r, g, b = x[:, 0:1], x[:, 1:2], x[:, 2:3]
    return np.hstack([np.ones_like(r), r, g, b, r * r, g * g, b * b, r * g, g * b, r * b,
                      r ** 3, g ** 3, b ** 3, r * r * g, r * r * b, g * g * r, g * g * b, b * b * r, b * b * g, r * g * b])


def medir_lut(alta, referencia):
    im = Image.open(alta)
    im.draft('RGB', (im.width // 4, im.height // 4))
    ref = Image.open(referencia).convert('RGB')
    reduzida = im.convert('RGB').resize(ref.size, Image.LANCZOS)
    a = np.asarray(reduzida, dtype=np.float32).reshape(-1, 3) / 255
    e = np.asarray(ref, dtype=np.float32).reshape(-1, 3) / 255
    idx = np.random.default_rng(0).choice(len(a), min(len(a), 1_500_000), replace=False)
    A, T = a[idx], e[idx]
    M = np.linalg.lstsq(termos(A), T, rcond=None)[0]
    grade = np.stack(np.meshgrid(*(np.linspace(0, 1, N),) * 3, indexing='ij'), -1).reshape(-1, 3)
    prior = np.clip(termos(grade) @ M, 0, 1)
    q = np.clip((A * (N - 1)).round().astype(int), 0, N - 1)
    chave = (q[:, 0] * N + q[:, 1]) * N + q[:, 2]
    soma, conta = np.zeros((N ** 3, 3)), np.zeros(N ** 3)
    np.add.at(soma, chave, T)
    np.add.at(conta, chave, 1)
    nos = ((soma + PESO_PRIOR * prior) / (conta + PESO_PRIOR)[:, None]).reshape(N, N, N, 3)
    lut = ImageFilter.Color3DLUT(N, nos.transpose(2, 1, 0, 3).reshape(-1).tolist())
    d = (np.asarray(reduzida.filter(lut), dtype=np.float32).reshape(-1, 3) / 255 - e) * 255
    print('erro médio por canal depois da correção:', np.abs(d).mean(0).round(2), 'viés:', d.mean(0).round(2))
    return lut


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--alta', default=ALTA)
    ap.add_argument('--referencia', default=os.path.join(PASTA, 'assets', 'earth.jpg'))
    ap.add_argument('--saida', default=os.path.join(PASTA, 'assets', 'tiles'))
    ap.add_argument('--qualidade', type=int, default=88)
    args = ap.parse_args()
    if not args.alta:
        ap.error('Informe --alta ou a variável BLUE_MARBLE_HIGH.')
    lut = medir_lut(args.alta, args.referencia)
    os.makedirs(args.saida, exist_ok=True)
    im = Image.open(args.alta)
    im.load()
    linhas, colunas = im.height // LADO, im.width // LADO
    for r in range(linhas):
        y0, y1 = r * LADO - BORDA, (r + 1) * LADO + BORDA
        faixa = np.asarray(im.crop((0, max(0, y0), im.width, min(im.height, y1))).convert('RGB'))
        faixa = np.pad(faixa, ((max(0, -y0), max(0, y1 - im.height)), (0, 0), (0, 0)), mode='edge')
        faixa = np.concatenate([faixa[:, -BORDA:], faixa, faixa[:, :BORDA]], axis=1)
        faixa = Image.fromarray(faixa).filter(lut)
        for c in range(colunas):
            faixa.crop((c * LADO, 0, (c + 1) * LADO + 2 * BORDA, LADO + 2 * BORDA)).save(os.path.join(args.saida, f'r{r}c{c}.jpg'), quality=args.qualidade)
        del faixa
        print(f'linha {r + 1}/{linhas}')


if __name__ == '__main__':
    main()
