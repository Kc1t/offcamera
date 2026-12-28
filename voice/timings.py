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

MODEL = os.environ.get('WHISPER_MODEL', 'large-v3')
FFMPEG = os.environ.get('FFMPEG', 'ffmpeg')
TAG_SPEAKER = re.compile(r'<\|speaker:(\d+)\|>')
NUMBER = re.compile(r'\d+(?:[.,]\d+)*')
MARGIN = 0.3
MIN_WORD = 0.06
SQUEEZED = 0.02
LANG = 'en'
PT_UNITS = ('zero um dois três quatro cinco seis sete oito nove dez onze doze treze catorze quinze '
            'dezesseis dezessete dezoito dezenove').split()
PT_TENS = '- - vinte trinta quarenta cinquenta sessenta setenta oitenta noventa'.split()
PT_HUNDREDS = '- cento duzentos trezentos quatrocentos quinhentos seiscentos setecentos oitocentos novecentos'.split()


def norm(p):
    p = unicodedata.normalize('NFD', p.lower())
    return re.sub(r'[^a-z0-9]', '', ''.join(c for c in p if unicodedata.category(c) != 'Mn'))


def spell_pt(n):
    if n < 20:
        return PT_UNITS[n]
    if n < 100:
        return PT_TENS[n // 10] + ('' if n % 10 == 0 else ' e ' + PT_UNITS[n % 10])
    if n == 100:
        return 'cem'
    if n < 1000:
        return PT_HUNDREDS[n // 100] + ('' if n % 100 == 0 else ' e ' + spell_pt(n % 100))
    if n < 10000:
        thousands, rest = divmod(n, 1000)
        head = 'mil' if thousands == 1 else spell_pt(thousands) + ' mil'
        if rest == 0:
            return head
        return head + (' e ' if rest < 100 or rest % 100 == 0 else ' ') + spell_pt(rest)
    return str(n)


def spell_integer(n):
    if num2words:
        return num2words(n, lang='pt_BR' if LANG == 'pt' else LANG)
    return spell_pt(n) if LANG == 'pt' else str(n)


def spell_number(number):
    group, decimal = ('.', ',') if LANG == 'pt' else (',', '.')
    if re.fullmatch(rf'\d{{1,3}}([{group}]\d{{3}})+', number):
        number = number.replace(group, '')
    integer, _, fraction = number.replace(group, decimal).partition(decimal)
    text = spell_integer(int(integer))
    if fraction:
        zeros = len(fraction) - len(fraction.lstrip('0'))
        text += (' vírgula ' if LANG == 'pt' else ' point ') + ' '.join(['zero'] * zeros + ([spell_integer(int(fraction))] if fraction.strip('0') else []))
    return text


def tokens(word):
    text = NUMBER.sub(lambda m: f' {spell_number(m.group())} ', word.replace('%', ' por cento' if LANG == 'pt' else ' percent'))
    return [t for t in map(norm, text.split()) if t]


def timed_tokens(heard):
    out = []
    for w in heard:
        ts = tokens(w['p'])
        total = sum(map(len, ts))
        t = w['i']
        for tk in ts:
            dur = (w['f'] - w['i']) * len(tk) / total
            out.append((tk, t, t + dur))
            t += dur
    return out


def clean(text):
    text = re.sub(r'\[[^\]]*\]', ' ', text)
    text = re.sub(r'<\|[^|]*\|>', ' ', text)
    text = re.sub(r'</?[a-zA-Z][^>]*>', ' ', text)
    return [w for w in text.split() if norm(w)]


def split_turns(script):
    parts = TAG_SPEAKER.split(script)
    if len(parts) == 1:
        return [(0, clean(script))]
    out = [(0, clean(parts[0]))] if clean(parts[0]) else []
    out += [(int(n), clean(chunk)) for n, chunk in zip(parts[1::2], parts[2::2]) if clean(chunk)]
    return out


def transcribe(model, audio, **extra):
    segments, info = model.transcribe(audio, language=LANG, word_timestamps=True, beam_size=5,
                                        condition_on_previous_text=False, **extra)
    words = [{'p': w.word.strip(), 'i': w.start, 'f': w.end} for s in segments for w in s.words if norm(w.word)]
    return words, info.duration


def retranscribe(model, audio, begin, end, text):
    with tempfile.TemporaryDirectory() as tmp:
        wav = str(Path(tmp) / 'window.wav')
        subprocess.run([FFMPEG, '-v', 'error', '-y', '-ss', f'{begin:.3f}', '-t', f'{end - begin:.3f}', '-i', audio,
                        '-ac', '1', '-ar', '16000', wav], check=True)
        words, _ = transcribe(model, wav, initial_prompt=text)
    return [{**w, 'i': w['i'] + begin, 'f': w['f'] + begin} for w in words]


def match(written, heard):
    rt = [(tk, k) for k, w in enumerate(written) for tk in tokens(w)]
    wt = timed_tokens(heard)
    times = {}
    sm = difflib.SequenceMatcher(None, [t for t, _ in rt], [t for t, _, _ in wt], autojunk=False)
    for block in sm.get_matching_blocks():
        for d in range(block.size):
            k = rt[block.a + d][1]
            _, i, f = wt[block.b + d]
            begin, end = times.get(k, (i, f))
            times[k] = (min(begin, i), max(end, f))
    return times


def gaps(n, times):
    k = 0
    while k < n:
        if k in times:
            k += 1
            continue
        a = k
        while k < n and k not in times:
            k += 1
        yield a, k - 1


def bounds(times, a, b, n, duration):
    return (times[a - 1][1] if a > 0 else 0.0), (times[b + 1][0] if b + 1 < n else duration)


def estimate(written, times, a, b, duration):
    n = len(written)
    begin, end = bounds(times, a, b, n, duration)
    span = list(range(a, b + 1))
    if end - begin < MIN_WORD * len(span):
        if a > 0:
            span.insert(0, a - 1)
            begin = times[a - 1][0]
        if b + 1 < n:
            span.append(b + 1)
            end = times[b + 1][1]
    weights = [len(norm(written[k])) or 1 for k in span]
    t = begin
    for k, weight in zip(span, weights):
        dur = (end - begin) * weight / sum(weights)
        times[k] = (t, t + dur)
        t += dur


def align(model, audio, duration, written, heard):
    n = len(written)
    times = match(written, heard)
    origin = {k: 'full' for k in times}
    for a, b in list(gaps(n, times)):
        ctx_a, ctx_b = max(a - 1, 0), min(b + 1, n - 1)
        begin = times[ctx_a][0] if ctx_a < a else 0.0
        end = times[ctx_b][1] if ctx_b > b else duration
        context = written[ctx_a:ctx_b + 1]
        found = retranscribe(model, audio, max(0.0, begin - MARGIN), min(duration, end + MARGIN), ' '.join(context))
        for k, t in match(context, found).items():
            times[k + ctx_a] = t
            if a <= k + ctx_a <= b:
                origin[k + ctx_a] = 'gap'
    for a, b in list(gaps(n, times)):
        estimate(written, times, a, b, duration)
        for k in range(a, b + 1):
            origin[k] = 'estimated'
    order, prev_end = [], 0.0
    for k in range(n):
        i, f = times[k]
        i = max(i, prev_end)
        order.append([i, max(f, i)])
        prev_end = order[-1][1]
    for k in range(n - 1):
        if order[k][1] - order[k][0] < SQUEEZED:
            pa, pb = len(norm(written[k])) or 1, len(norm(written[k + 1])) or 1
            begin, end = order[k][0], order[k + 1][1]
            order[k][1] = order[k + 1][0] = begin + (end - begin) * pa / (pa + pb)
    out = [{'p': w, 'i': round(i, 2), 'f': round(f, 2)} for w, (i, f) in zip(written, order)]
    return out, [origin[k] for k in range(n)]


def turns_from_words(words, script_turns):
    turns, k = [], 0
    for speaker, ws in script_turns:
        turns.append({'speaker': speaker, 'start': words[k]['i'], 'end': words[k + len(ws) - 1]['f'], 'text': ' '.join(ws)})
        k += len(ws)
    return turns


def main():
    ap = argparse.ArgumentParser(description='Per-word timing of a narration with faster-whisper large-v3.')
    ap.add_argument('audio', nargs='?', default='voiceover.mp3')
    ap.add_argument('--script', help='script text: words keep its spelling, and turns.json is written')
    ap.add_argument('--folder', help='where to write (default: the audio folder)')
    ap.add_argument('--model', default=MODEL)
    ap.add_argument('--device', choices=['auto', 'cuda', 'cpu'], default=os.environ.get('WHISPER_DEVICE', 'auto'))
    ap.add_argument('--lang', default='en', help='language of the narration, such as en or pt')
    a = ap.parse_args()
    global LANG
    LANG = a.lang
    if not Path(a.audio).exists():
        sys.exit(f'Error: audio not found "{a.audio}".')
    folder = Path(a.folder or Path(a.audio).parent)
    from faster_whisper import WhisperModel
    import ctranslate2
    device = 'cuda' if a.device == 'auto' and ctranslate2.get_cuda_device_count() else ('cpu' if a.device == 'auto' else a.device)
    try:
        model = WhisperModel(a.model, device=device, compute_type='int8_float16' if device == 'cuda' else 'int8')
        heard, duration = transcribe(model, a.audio)
    except (RuntimeError, OSError) as error:
        if a.device != 'auto' or device != 'cuda':
            raise
        print('CUDA unavailable; using CPU:', error, file=sys.stderr)
        model = WhisperModel(a.model, device='cpu', compute_type='int8')
        heard, duration = transcribe(model, a.audio)
    if not heard:
        sys.exit('Error: no words recognised in the audio.')
    folder.mkdir(parents=True, exist_ok=True)
    turns_js = ''
    if a.script:
        script_turns = split_turns(Path(a.script).read_text(encoding='utf8'))
        written = [w for _, ws in script_turns for w in ws]
        words, origin = align(model, a.audio, duration, written, heard)
        turns = turns_from_words(words, script_turns)
        (folder / 'turns.json').write_text(json.dumps(turns, ensure_ascii=False, indent=2), encoding='utf8')
        by_speaker = {}
        for f in turns:
            by_speaker.setdefault(str(f['speaker']), []).append([f['start'], f['end']])
        turns_js = f'window.TURNS = {json.dumps(by_speaker)};\n'
        for kind in ('gap', 'estimated'):
            found = [f"{w['p']} ({w['i']:.2f}-{w['f']:.2f})" for w, o in zip(words, origin) if o == kind]
            if found:
                print(f'{kind.capitalize()}: ' + ', '.join(found))
        print(f'Full pass: {origin.count("full")}, gap retranscription: {origin.count("gap")}, '
              f'estimated: {origin.count("estimated")} (of {len(written)} in the script)')
        print(f'Turns: {folder / "turns.json"} ({len(turns)} turns)')
    else:
        words = [{**w, 'i': round(w['i'], 2), 'f': round(w['f'], 2)} for w in heard]
    words = [{**w, 'w': w['p']} for w in words]
    if a.script:
        speakers = [speaker for speaker, ws in script_turns for _ in ws]
        words = [{**w, 'speaker': sp} for w, sp in zip(words, speakers)]
    (folder / 'words.json').write_text(json.dumps(words, ensure_ascii=False, indent=1), encoding='utf8')
    data = json.dumps(words, ensure_ascii=False, indent=2)
    (folder / 'words.js').write_text('window.WORDS=' + data + ';\n' + turns_js, encoding='utf8')
    print(f'Words: {folder / "words.js"} ({len(words)} words, up to {words[-1]["f"]:.2f} s)')


if __name__ == '__main__':
    main()
