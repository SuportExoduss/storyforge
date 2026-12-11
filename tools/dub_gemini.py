"""Dubla no Gemini juntando as falas de cada personagem num pedido só (poupa a cota de pedidos) e recorta.

Uso: .venv\\Scripts\\python -I -X utf8 tools\\dub_gemini.py projects\\<serie>\\<episodio>\\script.py [PERSONAGEM ...]
Grava o que falta e já confere: o Gemini transcreve cada fala nova e aponta as que não batem com o roteiro.
Com --plano, só diz quantos pedidos vai gastar e quantos já foram usados hoje.
Com --elenco, gera a voz principal e a reserva de cada personagem em output/amostra-voz/elenco.
Com --conferir, confere de novo todas as falas (ou só as personagens ou falas citadas).
Grava uma fala por arquivo no mesmo cache que o build_audio.py lê; o áudio bruto de cada pedido
fica em cache/tts-gemini-lote, então refazer o corte não gasta cota.
"""
import base64
import difflib
import importlib.util
import io
import json
import re
import sys
import unicodedata
from pathlib import Path

import numpy as np
from scipy.io import wavfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_audio as ba

LIMIT = 1300  # caracteres por pedido (~1,5 min de fala): lote grande demais arrisca vir truncado
PAUSE = ' <long pause>'


def silences(x, rate, floor_db=-38, shortest=0.2):
    """[(início, fim)] em segundos dos trechos calados no meio do áudio, e o trecho com som."""
    hop = rate // 100
    env = np.sqrt(np.add.reduceat(x ** 2, np.arange(0, len(x), hop)) / hop)
    loud = np.nonzero(env > env.max() * ba.db(floor_db))[0]
    found = [((a + 1) / 100, b / 100) for a, b in zip(loud, loud[1:]) if (b - a - 1) / 100 >= shortest]
    return found, (loud[0] / 100, (loud[-1] + 1) / 100)


def stamps(raw, texts, model='gemini-3.5-flash'):
    """[instante de cada divisão], pedido ao Gemini e guardado ao lado do áudio bruto."""
    store = raw.with_suffix('.json')
    if not store.exists():
        script = [f'{n}. ' + re.sub(r'<[^>]*>', '', t).strip() for n, t in enumerate(texts, 1)]
        prompt = (f'O áudio lê, em ordem, as {len(texts)} falas numeradas abaixo, separadas por pausas. Para cada número, '
                  'informe o instante em que a fala começa e o instante em que termina, em segundos com uma casa decimal.')
        reply = ask(model, [{'text': chr(10).join([prompt, *script])}, audio_part(raw)],
                    {'n': 'INTEGER', 'inicio': 'NUMBER', 'fim': 'NUMBER'}, len(texts))
        ba.save(store, json.dumps(reply).encode())
    times = {t['n']: t for t in json.loads(store.read_text(encoding='utf-8'))}
    rate, data = wavfile.read(raw)
    clock = max(t['fim'] for t in times.values()) > len(data) / rate + 2  # às vezes 1:10,3 vem como 110.3

    def sec(t):
        return t // 100 * 60 + t % 100 if clock else t

    return [(sec(times[n]['fim']) + sec(times[n + 1]['inicio'])) / 2 for n in range(1, len(texts))]


def audio_part(path):
    return {'inline_data': {'mime_type': 'audio/wav', 'data': base64.b64encode(path.read_bytes()).decode()}}


def ask(model, parts, fields, count):
    """Pergunta a um modelo de texto do Gemini; resposta = lista JSON de exatamente `count` itens."""
    reply = ba.gemini_post(f'models/{model}:generateContent', {'contents': [{'parts': parts}], 'generationConfig': {
        'responseMimeType': 'application/json',
        'responseSchema': {'type': 'ARRAY', 'minItems': count, 'maxItems': count, 'items': {
            'type': 'OBJECT', 'required': list(fields), 'properties': {k: {'type': v} for k, v in fields.items()}}}}})
    return json.loads(''.join(p.get('text', '') for p in reply['candidates'][0]['content']['parts']))


def cut(x, rate, texts, guesses=None):
    """Divide em len(texts) falas, sempre num silêncio.

    Com `guesses` (instante estimado de cada divisão), fica o silêncio longo mais perto de cada um;
    sem eles, os silêncios longos que melhor batem com o tamanho de cada texto.
    """
    gaps, (first, last) = silences(x, rate)
    n = len(texts)
    if n == 1:
        return [(first, last)], []
    assert len(gaps) >= n - 1, f'só {len(gaps)} silêncios para {n} falas'
    if guesses is not None:
        chosen = []
        for guess in guesses:
            chosen.append(max(range(chosen[-1] + 1 if chosen else 0, len(gaps)),
                              key=lambda j: gaps[j][1] - gaps[j][0] - ((sum(gaps[j]) / 2 - guess) / 0.8) ** 2))
        return spans_of(gaps, chosen, first, last)
    chars = np.array([len(re.sub(r'<[^>]*>', '', t)) + 8 for t in texts], float)
    longest = sum(sorted((b - a for a, b in gaps), reverse=True)[:n - 1])
    want = chars / chars.sum() * (last - first - longest)

    def cost(i, a, b):  # fala i ocupando de a até b
        return ((b - a - want[i]) / (0.25 * want[i] + 0.8)) ** 2

    # programação dinâmica: best[j] = (custo, cortes) com a última divisão no silêncio j
    best = {j: (cost(0, first, g[0]) - 2 * min(g[1] - g[0], 2.5), [j]) for j, g in enumerate(gaps)}
    for i in range(1, n - 1):
        best = {j: min((best[k][0] + cost(i, gaps[k][1], g[0]) - 2 * min(g[1] - g[0], 2.5), best[k][1] + [j])
                       for k in best if k < j)
                for j, g in enumerate(gaps) if any(k < j for k in best)}
    _, chosen = min((c + cost(n - 1, gaps[j][1], last), path) for j, (c, path) in best.items())
    return spans_of(gaps, chosen, first, last)


def spans_of(gaps, chosen, first, last):
    edges = [first] + [v for j in chosen for v in gaps[j]] + [last]
    return list(zip(edges[::2], edges[1::2])), [gaps[j][1] - gaps[j][0] for j in chosen]


def episode_lines(script):
    """O atuacao.py e [(nome, quem, texto marcado, direção, arquivo)] de todas as falas."""
    spec = importlib.util.spec_from_file_location('episode', script)
    ep = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(ep)
    acting = ba.gemini_acting(Path(script).resolve().parent)
    lines = []
    for sid, _, _, _, _, falas, _ in ep.SCENES:
        for i, (who, text, *_) in enumerate(falas):
            said, voice, style = ba.gemini_line(acting, sid, i, who, text)
            file = ba.gemini_file(ba.gemini_body([(said, style)], voice))
            lines.append((f'{sid}.{i + 1}', who, said, style, file))
    return acting, lines


def audition(script):
    """Teste de elenco: a voz principal e a reserva de cada personagem dizendo a fala mais longa dele."""
    acting, lines = episode_lines(script)
    for who, (voice, backup, *_) in acting.ELENCO.items():
        said, style = max(((l[2], l[3]) for l in lines if l[1] == who), key=lambda pair: len(pair[0]))
        for number, name in enumerate((voice, backup), 1):
            file = ba.gemini_file(ba.gemini_body([(said, style)], name))
            if not file.exists():
                ba.save(file, ba.gemini_audio(ba.gemini_body([(said, style)], name))[-1])
            ba.save(ba.ROOT / 'output' / 'amostra-voz' / 'elenco' / f'{who}-{number}.wav', file.read_bytes())
            print(f'{who} {number}: {name}', flush=True)


def words(text):
    plain = unicodedata.normalize('NFD', re.sub(r'<[^>]*>', ' ', text.lower()))
    return re.findall(r'[a-z0-9]+', ''.join(c for c in plain if not unicodedata.combining(c)))


def transcribe(group, model):
    """{número: o que se ouve} de cada fala do grupo."""
    parts = [{'text': f'Há {len(group)} áudios. Transcreva em português exatamente o que se ouve em cada um, sem corrigir '
                      'nem completar. Devolva um item por áudio, com o número dele em n; nunca divida nem junte áudios.'}]
    for n, line in enumerate(group, 1):
        parts += [{'text': f'Áudio {n}:'}, audio_part(line[-1])]
    return {item['n']: item['texto'] for item in ask(model, parts, {'n': 'INTEGER', 'texto': 'STRING'}, len(group))}


def score(said, got):
    """Semelhança de 0 a 1; 0 também quando a primeira ou a última palavra não bate (corte errado)."""
    a, b = words(said), words(got)
    return difflib.SequenceMatcher(None, a, b).ratio() if a[:1] == b[:1] and a[-1:] == b[-1:] else 0.0


def check(script, only=(), model='gemini-3.5-flash', size=6):
    """Transcreve cada fala recortada e mostra as que não batem com o roteiro. `only` = personagens ou falas."""
    lines = [line for line in episode_lines(script)[1]
             if line[-1].exists() and (not only or line[0] in only or line[1] in only)]
    bad = 0
    for start in range(0, len(lines), size):
        group = lines[start:start + size]
        heard = transcribe(group, model)
        for n, line in enumerate(group, 1):
            name, who, said = line[:3]
            if score(said, heard.get(n, '')) >= 0.9:
                continue
            got = next(iter(transcribe([line], model).values()), '')  # em grupo, palavras passam de um áudio a outro
            if score(said, got) < 0.9:
                bad += 1
                print(f'{name} {who}', f'  roteiro: {said}', f'  ouvido:  {got}', sep='\n', flush=True)
        print(f'conferidas {start + len(group)}/{len(lines)}', flush=True)
    print(f'{bad} fala(s) para revisar')


def write(files, data, rate, spans):
    for file, (a, b) in zip(files, spans):
        out = io.BytesIO()
        wavfile.write(out, rate, data[max(0, int((a - 0.06) * rate)):int((b + 0.12) * rate)])
        ba.save(file, out.getvalue())


def main(script, only, plan=False):
    ep, lines = episode_lines(script)
    missing = {}
    for name, who, said, style, file in lines:
        if not file.exists():
            missing.setdefault(who, []).append((name, said, style, file))

    batches = []
    for who, lines in missing.items():
        if only and who not in only:
            continue
        size = LIMIT + 1
        for line in lines:
            if size + len(line[1]) > LIMIT:
                batches.append((who, []))
                size = 0
            batches[-1][1].append(line)
            size += len(line[1])
    jobs = []
    for who, lines in batches:
        parts = [(said + (PAUSE if k < len(lines) - 1 else ''), style) for k, (_, said, style, _) in enumerate(lines)]
        body = ba.gemini_body(parts, ep.GEMINI[who])
        jobs.append((who, lines, body, ba.gemini_file(body, 'tts-gemini-lote')))
    need, used = sum(not raw.exists() for *_, raw in jobs), ba.used_today()
    print(f'{sum(len(b) for _, b in batches)} falas · {need} pedidos de voz · usados hoje: {used} de {ba.TTS_POR_DIA}', flush=True)
    if plan:
        return
    if used + need > ba.TTS_POR_DIA:
        sys.exit('Não cabe na cota de hoje: nada foi pedido. Rode depois das 05:00 (horário de Brasília).')

    for number, (who, lines, body, raw) in enumerate(jobs, 1):
        if not raw.exists():
            blocks = ba.gemini_audio(body)
            audio = [wavfile.read(io.BytesIO(b)) for b in blocks]
            rate = audio[0][0]
            out = io.BytesIO()
            wavfile.write(out, rate, np.concatenate([np.concatenate([a, np.zeros(rate, a.dtype)]) for _, a in audio])
                          if len(audio) > 1 else audio[0][1])
            ba.save(raw, out.getvalue())
        rate, data = wavfile.read(raw)
        texts = [said for _, said, _, _ in lines]
        try:
            guesses = stamps(raw, texts) if len(lines) > 1 else None
        except SystemExit as error:
            print(f'  sem instantes, corte pelo tamanho do texto ({str(error)[:80]})', flush=True)
            guesses = None
        spans, gaps = cut(data.astype(np.float64) / 32768, rate, texts, guesses)
        print(f'pedido {number}/{len(batches)} {who}: {len(data) / rate:.0f} s, {len(lines)} falas, '
              f'menor pausa de corte {min(gaps, default=0):.2f} s', flush=True)
        write([file for *_, file in lines], data, rate, spans)
        for (name, said, _, _), (a, b) in zip(lines, spans):
            print(f'  {name:12} {b - a:5.1f} s  {len(re.sub(r"<[^>]*>", "", said)) / (b - a):4.1f} car/s  {said[:60]}', flush=True)
    new = {name for _, lines in batches for name, *_ in lines}
    if new:
        check(script, new)


if __name__ == '__main__':
    flags = {a for a in sys.argv[2:] if a.startswith('--')}
    only = set(sys.argv[2:]) - flags
    if '--elenco' in flags:
        audition(sys.argv[1])
    elif '--conferir' in flags:
        check(sys.argv[1], only)
    else:
        main(sys.argv[1], only, '--plano' in flags)
