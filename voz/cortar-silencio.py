import argparse
import json
import math
import os
import subprocess
import sys
from pathlib import Path


TAXA = 48000
CANAIS = 2
JANELA = 0.01
ENTRE_ARQUIVOS = 0.12
FOLGA_INICIO = 0.03
FOLGA_FIM = 0.15
FADE = 0.008
FFMPEG = os.environ.get('FFMPEG', 'ffmpeg')


def ler(arquivo):
    import numpy as np
    cmd = [FFMPEG, '-v', 'error', '-i', str(arquivo), '-ac', str(CANAIS), '-ar', str(TAXA), '-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, dtype=np.float32).reshape(-1, CANAIS)


def gravar(pcm, saida):
    import numpy as np
    cmd = [FFMPEG, '-v', 'error', '-y', '-f', 'f32le', '-ac', str(CANAIS), '-ar', str(TAXA), '-i', '-',
           '-c:a', 'libmp3lame', '-b:a', '192k', '-ar', str(TAXA), '-ac', str(CANAIS), str(saida)]
    subprocess.run(cmd, input=np.ascontiguousarray(pcm, dtype=np.float32).tobytes(), check=True)


def trechos_com_voz(pcm, limiar):
    import numpy as np
    j = int(TAXA * JANELA)
    n = len(pcm) // j
    rms = np.sqrt(np.mean(pcm[:n * j].mean(axis=1).reshape(n, j) ** 2, axis=1))
    voz = 20 * np.log10(np.maximum(rms, 1e-9)) >= limiar
    bordas = np.flatnonzero(np.diff(np.concatenate([[0], voz.astype(int), [0]])))
    return [(a * j, b * j) for a, b in zip(bordas[::2], bordas[1::2])]


def com_fade(bloco, entra, sai):
    import numpy as np
    bloco = bloco.copy()
    f = min(int(TAXA * FADE), len(bloco) // 2)
    rampa = np.linspace(0, 1, f, dtype=np.float32)[:, None]
    if entra:
        bloco[:f] *= rampa
    if sai:
        bloco[len(bloco) - f:] *= rampa[::-1]
    return bloco


def cortar(pcm, limiar, maximo, alvo):
    import numpy as np
    voz = trechos_com_voz(pcm, limiar)
    if not voz:
        sys.exit(f'Erro: nada acima de {limiar} dB. Confira o áudio ou baixe o --limiar.')
    inicio = max(0, voz[0][0] - int(TAXA * FOLGA_INICIO))
    fim = min(len(pcm), voz[-1][1] + int(TAXA * FOLGA_FIM))
    meio = int(TAXA * alvo / 2)
    mantidos, cortes, a = [], [], inicio
    for (_, fala_fim), (prox_ini, _) in zip(voz, voz[1:]):
        if (prox_ini - fala_fim) / TAXA <= maximo:
            continue
        mantidos.append((a, fala_fim + meio))
        cortes.append((fala_fim + meio, prox_ini - meio))
        a = prox_ini - meio
    mantidos.append((a, fim))
    blocos = [com_fade(pcm[x:y], k > 0, k < len(mantidos) - 1) for k, (x, y) in enumerate(mantidos)]
    saida = np.concatenate(blocos)
    emendas, t = [], 0
    for (x, y), (c0, c1) in zip(mantidos, cortes):
        t += (y - x) / TAXA
        emendas.append({'saida_s': round(t, 3), 'cortado_de_s': round(c0 / TAXA, 3), 'cortado_ate_s': round(c1 / TAXA, 3), 'removido_s': round((c1 - c0) / TAXA, 3)})
    return saida, emendas, inicio / TAXA, (len(pcm) - fim) / TAXA


def remapear(palavras, emendas, cabeca, duracao):
    def tempo(t):
        removido = sum(max(0, min(t, e['cortado_ate_s']) - e['cortado_de_s']) for e in emendas)
        return round(min(duracao, max(0, t - cabeca - removido)), 6)
    saida = []
    for p in palavras:
        palavra = p.get('w', p.get('p'))
        if not isinstance(palavra, str) or not palavra.strip():
            raise ValueError('Palavra vazia ou inválida.')
        if not all(isinstance(p.get(k), (int, float)) and math.isfinite(p[k]) for k in ('i', 'f')) or p['i'] < 0 or p['f'] < p['i']:
            raise ValueError('Tempo inválido em ' + palavra)
        saida.append({**p, 'w': palavra, 'p': palavra, 'i': tempo(p['i']), 'f': tempo(p['f'])})
    return saida


def salvar_palavras(palavras, pasta):
    dados = json.dumps(palavras, ensure_ascii=False, indent=2)
    falas = {}
    anterior = None
    for p in palavras:
        speaker = str(p.get('speaker', 0))
        if anterior != speaker:
            falas.setdefault(speaker, []).append([p['i'], p['f']])
        else:
            falas[speaker][-1][1] = p['f']
        anterior = speaker
    (pasta / 'palavras.json').write_text(dados + '\n', encoding='utf8')
    (pasta / 'palavras.js').write_text('window.PALAVRAS=' + dados + ';\nwindow.FALAS=' + json.dumps(falas) + ';\n', encoding='utf8')


def main():
    import numpy as np
    ap = argparse.ArgumentParser(description='Aperta as pausas da narração. Vários arquivos são juntados na ordem, com 0,12 s entre eles.')
    ap.add_argument('entradas', nargs='+')
    ap.add_argument('--limiar', type=float, default=-45, help='dB abaixo do qual é silêncio (padrão -45)')
    ap.add_argument('--max', type=float, default=0.30, help='pausa interna maior que isso é apertada (padrão 0,30 s)')
    ap.add_argument('--alvo', type=float, default=0.12, help='duração da pausa apertada (padrão 0,12 s)')
    ap.add_argument('--saida', default='voiceover.mp3')
    ap.add_argument('--palavras', nargs='+', help='um palavras.json por entrada, na mesma ordem; remapeia sem Whisper')
    a = ap.parse_args()
    if not all(math.isfinite(v) for v in (a.limiar, a.max, a.alvo)) or a.max <= 0 or a.alvo < 0 or a.alvo >= a.max:
        ap.error('Use 0 <= alvo < max, com max positivo e limiar finito.')
    if a.palavras and len(a.palavras) != len(a.entradas):
        ap.error('Informe um palavras.json por áudio de entrada.')
    for e in a.entradas:
        if not Path(e).exists():
            sys.exit(f'Erro: não achei "{e}".')
    vao = np.zeros((int(TAXA * ENTRE_ARQUIVOS), CANAIS), dtype=np.float32)
    partes = [ler(e) for e in a.entradas]
    palavras, deslocamento = [], 0
    if a.palavras:
        for arquivo, parte in zip(a.palavras, partes):
            locais = json.loads(Path(arquivo).read_text(encoding='utf8'))
            validadas = remapear(locais, [], 0, len(parte) / TAXA)
            palavras.extend({**p, 'i': p['i'] + deslocamento, 'f': p['f'] + deslocamento} for p in validadas)
            deslocamento += len(parte) / TAXA + ENTRE_ARQUIVOS
    pcm = np.concatenate([p for k, parte in enumerate(partes) for p in ([vao, parte] if k else [parte])])
    saida, emendas, cabeca, rabo = cortar(pcm, a.limiar, a.max, a.alvo)
    Path(a.saida).parent.mkdir(parents=True, exist_ok=True)
    gravar(saida, a.saida)
    if a.palavras:
        salvar_palavras(remapear(palavras, emendas, cabeca, len(saida) / TAXA), Path(a.saida).parent)
    relatorio = Path(a.saida).with_name('cortes.json')
    relatorio.write_text(json.dumps({
        'entradas': a.entradas, 'limiar_db': a.limiar, 'max_s': a.max, 'alvo_s': a.alvo,
        'antes_s': round(len(pcm) / TAXA, 3), 'depois_s': round(len(saida) / TAXA, 3),
        'cabeca_removida_s': round(cabeca, 3), 'rabo_removido_s': round(rabo, 3), 'emendas': emendas,
    }, ensure_ascii=False, indent=2), encoding='utf8')
    print(f'Antes: {len(pcm) / TAXA:.2f} s')
    print(f'Depois: {len(saida) / TAXA:.2f} s ({len(emendas)} pausas apertadas)')
    print(f'Gravado: {a.saida} e {relatorio}')


if __name__ == '__main__':
    main()
