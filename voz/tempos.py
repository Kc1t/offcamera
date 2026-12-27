import os

CUDA = [p for p in os.environ.get('CUDA_DLL_DIRS', '').split(os.pathsep) if p]
DLL_HANDLES = [os.add_dll_directory(p) for p in CUDA] if os.name == 'nt' else []
os.environ['PATH'] = os.pathsep.join(CUDA + [os.environ.get('PATH', '')])

import argparse
import difflib
import json
import re
import subprocess
import sys
import tempfile
import unicodedata
from pathlib import Path


try:
    from num2words import num2words
except ImportError:
    num2words = None

MODELO = os.environ.get('WHISPER_MODEL', 'large-v3')
FFMPEG = os.environ.get('FFMPEG', 'ffmpeg')
TAG_SPEAKER = re.compile(r'<\|speaker:(\d+)\|>')
NUMERO = re.compile(r'\d+(?:[.,]\d+)*')
FOLGA = 0.3
MIN_PALAVRA = 0.06
ESPREMIDA = 0.02
UNIDADES = ('zero um dois três quatro cinco seis sete oito nove dez onze doze treze catorze quinze '
            'dezesseis dezessete dezoito dezenove').split()
DEZENAS = '- - vinte trinta quarenta cinquenta sessenta setenta oitenta noventa'.split()
CENTENAS = '- cento duzentos trezentos quatrocentos quinhentos seiscentos setecentos oitocentos novecentos'.split()


def norm(p):
    p = unicodedata.normalize('NFD', p.lower())
    return re.sub(r'[^a-z0-9]', '', ''.join(c for c in p if unicodedata.category(c) != 'Mn'))


def extenso_simples(n):
    if n < 20:
        return UNIDADES[n]
    if n < 100:
        return DEZENAS[n // 10] + ('' if n % 10 == 0 else ' e ' + UNIDADES[n % 10])
    if n == 100:
        return 'cem'
    if n < 1000:
        return CENTENAS[n // 100] + ('' if n % 100 == 0 else ' e ' + extenso_simples(n % 100))
    if n < 10000:
        milhar, resto = divmod(n, 1000)
        cabeca = 'mil' if milhar == 1 else extenso_simples(milhar) + ' mil'
        if resto == 0:
            return cabeca
        return cabeca + (' e ' if resto < 100 or resto % 100 == 0 else ' ') + extenso_simples(resto)
    return str(n)


def inteiro_extenso(n):
    return num2words(n, lang='pt_BR') if num2words else extenso_simples(n)


def por_extenso(numero):
    if re.fullmatch(r'\d{1,3}(\.\d{3})+', numero):
        numero = numero.replace('.', '')
    inteiro, _, frac = numero.replace('.', ',').partition(',')
    texto = inteiro_extenso(int(inteiro))
    if frac:
        zeros = len(frac) - len(frac.lstrip('0'))
        texto += ' vírgula ' + ' '.join(['zero'] * zeros + ([inteiro_extenso(int(frac))] if frac.strip('0') else []))
    return texto


def tokens(palavra):
    texto = NUMERO.sub(lambda m: f' {por_extenso(m.group())} ', palavra.replace('%', ' por cento'))
    return [t for t in map(norm, texto.split()) if t]


def tokens_com_tempo(ditas):
    saida = []
    for w in ditas:
        ts = tokens(w['p'])
        total = sum(map(len, ts))
        t = w['i']
        for tk in ts:
            dur = (w['f'] - w['i']) * len(tk) / total
            saida.append((tk, t, t + dur))
            t += dur
    return saida


def limpar(texto):
    texto = re.sub(r'\[[^\]]*\]', ' ', texto)
    texto = re.sub(r'<\|[^|]*\|>', ' ', texto)
    texto = re.sub(r'</?[a-zA-Z][^>]*>', ' ', texto)
    return [w for w in texto.split() if norm(w)]


def turnos(roteiro):
    partes = TAG_SPEAKER.split(roteiro)
    if len(partes) == 1:
        return [(0, limpar(roteiro))]
    saida = [(0, limpar(partes[0]))] if limpar(partes[0]) else []
    saida += [(int(n), limpar(trecho)) for n, trecho in zip(partes[1::2], partes[2::2]) if limpar(trecho)]
    return saida


def transcrever(modelo, audio, **extra):
    segmentos, info = modelo.transcribe(audio, language='pt', word_timestamps=True, beam_size=5,
                                        condition_on_previous_text=False, **extra)
    palavras = [{'p': w.word.strip(), 'i': w.start, 'f': w.end} for s in segmentos for w in s.words if norm(w.word)]
    return palavras, info.duration


def retranscrever(modelo, audio, ini, fim, texto):
    with tempfile.TemporaryDirectory() as tmp:
        wav = str(Path(tmp) / 'janela.wav')
        subprocess.run([FFMPEG, '-v', 'error', '-y', '-ss', f'{ini:.3f}', '-t', f'{fim - ini:.3f}', '-i', audio,
                        '-ac', '1', '-ar', '16000', wav], check=True)
        palavras, _ = transcrever(modelo, wav, initial_prompt=texto)
    return [{**w, 'i': w['i'] + ini, 'f': w['f'] + ini} for w in palavras]


def casar(escritas, ditas):
    rt = [(tk, k) for k, w in enumerate(escritas) for tk in tokens(w)]
    wt = tokens_com_tempo(ditas)
    tempos = {}
    sm = difflib.SequenceMatcher(None, [t for t, _ in rt], [t for t, _, _ in wt], autojunk=False)
    for bloco in sm.get_matching_blocks():
        for d in range(bloco.size):
            k = rt[bloco.a + d][1]
            _, i, f = wt[bloco.b + d]
            ini, fim = tempos.get(k, (i, f))
            tempos[k] = (min(ini, i), max(fim, f))
    return tempos


def buracos(n, tempos):
    k = 0
    while k < n:
        if k in tempos:
            k += 1
            continue
        a = k
        while k < n and k not in tempos:
            k += 1
        yield a, k - 1


def limites(tempos, a, b, n, duracao):
    return (tempos[a - 1][1] if a > 0 else 0.0), (tempos[b + 1][0] if b + 1 < n else duracao)


def estimar(escritas, tempos, a, b, duracao):
    n = len(escritas)
    ini, fim = limites(tempos, a, b, n, duracao)
    faixa = list(range(a, b + 1))
    if fim - ini < MIN_PALAVRA * len(faixa):
        if a > 0:
            faixa.insert(0, a - 1)
            ini = tempos[a - 1][0]
        if b + 1 < n:
            faixa.append(b + 1)
            fim = tempos[b + 1][1]
    pesos = [len(norm(escritas[k])) or 1 for k in faixa]
    t = ini
    for k, peso in zip(faixa, pesos):
        dur = (fim - ini) * peso / sum(pesos)
        tempos[k] = (t, t + dur)
        t += dur


def alinhar(modelo, audio, duracao, escritas, ditas):
    n = len(escritas)
    tempos = casar(escritas, ditas)
    origem = {k: 'inteira' for k in tempos}
    for a, b in list(buracos(n, tempos)):
        ctx_a, ctx_b = max(a - 1, 0), min(b + 1, n - 1)
        ini = tempos[ctx_a][0] if ctx_a < a else 0.0
        fim = tempos[ctx_b][1] if ctx_b > b else duracao
        contexto = escritas[ctx_a:ctx_b + 1]
        achadas = retranscrever(modelo, audio, max(0.0, ini - FOLGA), min(duracao, fim + FOLGA), ' '.join(contexto))
        for k, t in casar(contexto, achadas).items():
            tempos[k + ctx_a] = t
            if a <= k + ctx_a <= b:
                origem[k + ctx_a] = 'buraco'
    for a, b in list(buracos(n, tempos)):
        estimar(escritas, tempos, a, b, duracao)
        for k in range(a, b + 1):
            origem[k] = 'estimado'
    ordem, fim_ant = [], 0.0
    for k in range(n):
        i, f = tempos[k]
        i = max(i, fim_ant)
        ordem.append([i, max(f, i)])
        fim_ant = ordem[-1][1]
    for k in range(n - 1):
        if ordem[k][1] - ordem[k][0] < ESPREMIDA:
            pa, pb = len(norm(escritas[k])) or 1, len(norm(escritas[k + 1])) or 1
            ini, fim = ordem[k][0], ordem[k + 1][1]
            ordem[k][1] = ordem[k + 1][0] = ini + (fim - ini) * pa / (pa + pb)
    saida = [{'p': w, 'i': round(i, 2), 'f': round(f, 2)} for w, (i, f) in zip(escritas, ordem)]
    return saida, [origem[k] for k in range(n)]


def falas_por_turno(palavras, roteiro_turnos):
    falas, k = [], 0
    for speaker, ws in roteiro_turnos:
        falas.append({'speaker': speaker, 'ini': palavras[k]['i'], 'fim': palavras[k + len(ws) - 1]['f'], 'texto': ' '.join(ws)})
        k += len(ws)
    return falas


def main():
    ap = argparse.ArgumentParser(description='Tempo de cada palavra da narração com faster-whisper large-v3.')
    ap.add_argument('audio', nargs='?', default='voiceover.mp3')
    ap.add_argument('--roteiro', help='texto do roteiro: as palavras saem com a grafia dele, e gera falas.json')
    ap.add_argument('--pasta', help='onde gravar (padrão: pasta do áudio)')
    ap.add_argument('--modelo', default=MODELO)
    ap.add_argument('--device', choices=['auto', 'cuda', 'cpu'], default=os.environ.get('WHISPER_DEVICE', 'auto'))
    a = ap.parse_args()
    if not Path(a.audio).exists():
        sys.exit(f'Erro: não achei o áudio "{a.audio}".')
    pasta = Path(a.pasta or Path(a.audio).parent)
    from faster_whisper import WhisperModel
    import ctranslate2
    device = 'cuda' if a.device == 'auto' and ctranslate2.get_cuda_device_count() else ('cpu' if a.device == 'auto' else a.device)
    try:
        modelo = WhisperModel(a.modelo, device=device, compute_type='int8_float16' if device == 'cuda' else 'int8')
        ditas, duracao = transcrever(modelo, a.audio)
    except (RuntimeError, OSError) as erro:
        if a.device != 'auto' or device != 'cuda':
            raise
        print('CUDA indisponível; usando CPU:', erro, file=sys.stderr)
        modelo = WhisperModel(a.modelo, device='cpu', compute_type='int8')
        ditas, duracao = transcrever(modelo, a.audio)
    if not ditas:
        sys.exit('Erro: nenhuma palavra reconhecida no áudio.')
    pasta.mkdir(parents=True, exist_ok=True)
    falas_js = ''
    if a.roteiro:
        roteiro_turnos = turnos(Path(a.roteiro).read_text(encoding='utf8'))
        escritas = [w for _, ws in roteiro_turnos for w in ws]
        palavras, origem = alinhar(modelo, a.audio, duracao, escritas, ditas)
        falas = falas_por_turno(palavras, roteiro_turnos)
        (pasta / 'falas.json').write_text(json.dumps(falas, ensure_ascii=False, indent=2), encoding='utf8')
        por_speaker = {}
        for f in falas:
            por_speaker.setdefault(str(f['speaker']), []).append([f['ini'], f['fim']])
        falas_js = f'window.FALAS = {json.dumps(por_speaker)};\n'
        for tipo in ('buraco', 'estimado'):
            achadas = [f"{w['p']} ({w['i']:.2f}-{w['f']:.2f})" for w, o in zip(palavras, origem) if o == tipo]
            if achadas:
                print(f'{tipo.capitalize()}: ' + ', '.join(achadas))
        print(f'Passada inteira: {origem.count("inteira")}, retranscrição de buraco: {origem.count("buraco")}, '
              f'estimadas: {origem.count("estimado")} (de {len(escritas)} no roteiro)')
        print(f'Falas: {pasta / "falas.json"} ({len(falas)} turnos)')
    else:
        palavras = [{**w, 'i': round(w['i'], 2), 'f': round(w['f'], 2)} for w in ditas]
    palavras = [{**w, 'w': w['p']} for w in palavras]
    if a.roteiro:
        falantes = [speaker for speaker, ws in roteiro_turnos for _ in ws]
        palavras = [{**w, 'speaker': sp} for w, sp in zip(palavras, falantes)]
    (pasta / 'palavras.json').write_text(json.dumps(palavras, ensure_ascii=False, indent=1), encoding='utf8')
    dados = json.dumps(palavras, ensure_ascii=False, indent=2)
    (pasta / 'palavras.js').write_text('window.PALAVRAS=' + dados + ';\n' + falas_js, encoding='utf8')
    print(f'Palavras: {pasta / "palavras.js"} ({len(palavras)} palavras, até {palavras[-1]["f"]:.2f} s)')


if __name__ == '__main__':
    main()
