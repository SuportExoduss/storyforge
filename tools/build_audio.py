"""Gera voz, efeitos, trilha e mixagem de um episódio, mais linha do tempo, legendas e roteiro.

Uso: .venv\\Scripts\\python -I -X utf8 tools\\build_audio.py projects\\<serie>\\<episodio>\\script.py
Determinístico: todo ruído usa gerador com semente. Efeitos e música são sintetizados aqui (originais).
"""
import base64
import hashlib
import importlib.util
import json
import math
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request
import zlib
from fractions import Fraction
from pathlib import Path

import numpy as np
import pyloudnorm
from scipy import signal
from scipy.io import wavfile
from scipy.ndimage import minimum_filter1d, uniform_filter1d

ROOT = Path(__file__).resolve().parent.parent
SR = 48000
FPS = 30
TARGET_LUFS = -15.0  # confortável; o YouTube normaliza em -14
CEILING_DB = -1.8
RITMO = 1.15  # velocidade de entrega de todo vídeo (falas e pausas); um episódio pode trocar com RITMO no script.py
TTS_POR_DIA = 100  # cota de pedidos de voz do Gemini no nível 1; ajuste se o seu nível for outro
TTS_USO = ROOT / 'cache' / 'tts-gemini-uso.txt'  # uma linha por pedido atendido

# Ajustes de cada episódio, preenchidos por configure() a partir do script.py (todos opcionais):
SAY = {}  # PRONUNCIA: grafia só para o motor de voz local; a legenda usa o texto original
SPEAKER_GAIN = {}  # GANHO: dB por personagem
PHONE = set()  # TELEFONE: quem soa ao telefone


def configure(ep):
    SAY.clear()
    SAY.update(getattr(ep, 'PRONUNCIA', {}))
    SPEAKER_GAIN.clear()
    SPEAKER_GAIN.update(getattr(ep, 'GANHO', {}))
    PHONE.clear()
    PHONE.update(getattr(ep, 'TELEFONE', ()))


def db(x):
    return 10 ** (x / 20)


def rng_for(name):
    return np.random.default_rng(zlib.crc32(name.encode()))


def t(d):
    return np.arange(int(d * SR)) / SR


def noise(d, rng):
    return rng.uniform(-1, 1, int(d * SR))


def butter(x, kind, f, order=2):
    return signal.sosfilt(signal.butter(order, f, kind, fs=SR, output='sos'), x, axis=0)


def peaking(x, f, gain_db, q=1.0):
    a_ = 10 ** (gain_db / 40)
    w = 2 * np.pi * f / SR
    alpha = np.sin(w) / (2 * q)
    b = np.array([1 + alpha * a_, -2 * np.cos(w), 1 - alpha * a_])
    a = np.array([1 + alpha / a_, -2 * np.cos(w), 1 - alpha / a_])
    return signal.lfilter(b / a[0], a / a[0], x, axis=0)


def envelope(x, hop):
    mono = np.abs(x).max(axis=1) if x.ndim == 2 else x
    n = len(mono) // hop + 1
    pad = np.zeros(n * hop)
    pad[:len(mono)] = mono
    return np.sqrt((pad.reshape(n, hop) ** 2).mean(axis=1) + 1e-12)


def follow(levels, hop_ms, attack_ms, release_ms):
    up, down = math.exp(-hop_ms / attack_ms), math.exp(-hop_ms / release_ms)
    out = np.empty_like(levels)
    y = 0.0
    for i, v in enumerate(levels):
        c = up if v > y else down
        y = c * y + (1 - c) * v
        out[i] = y
    return out


def expand(blocks, hop, n):
    return np.interp(np.arange(n), np.arange(len(blocks)) * hop + hop / 2, blocks)


def compress(x, threshold_db, ratio, attack_ms=5, release_ms=90):
    hop = SR // 500
    env = follow(envelope(x, hop), 2, attack_ms, release_ms)
    over = np.maximum(0, 20 * np.log10(env + 1e-9) - threshold_db)
    gain = expand(db(-over * (1 - 1 / ratio)), hop, len(x))
    return x * (gain[:, None] if x.ndim == 2 else gain)


def active_rms(x):
    env = envelope(x, SR // 50)
    loud = env[env > env.max() * db(-30)]
    return float(np.sqrt((loud ** 2).mean()))


def level(x, rms_db):
    return x * (db(rms_db) / (active_rms(x) + 1e-9))


def peak_to(x, peak_db=-6.0):
    return x * (db(peak_db) / (np.abs(x).max() + 1e-9))


def fade(x, fade_in=0.01, fade_out=0.01):
    x = x.copy()
    for seconds, rev in ((fade_in, False), (fade_out, True)):
        n = min(len(x), int(seconds * SR))
        if not n:
            continue
        ramp = np.linspace(0, 1, n)
        if rev:
            ramp = ramp[::-1]
        part = x[-n:] if rev else x[:n]
        part *= ramp[:, None] if x.ndim == 2 else ramp
    return x


def reverb_ir(seconds, seed):
    r = rng_for(seed)
    n = int(seconds * SR)
    ir = r.standard_normal((n, 2)) * np.exp(-np.arange(n) / (n / 6.9))[:, None]
    ir[:int(0.012 * SR)] = 0
    ir = butter(butter(ir, 'lowpass', 5000), 'highpass', 250)
    return ir / np.sqrt((ir ** 2).sum(axis=0))


# ---------------------------------------------------------------- voz

STYLES = {}


def voice_style(model, name):
    """Cada voz é lida do .bin uma vez só; no Windows a leitura repetida já falhou com PermissionError."""
    for attempt in range(5):
        if name in STYLES:
            break
        try:
            STYLES[name] = np.array(model.get_voice_style(name))
        except PermissionError:
            if attempt == 4:
                raise
            time.sleep(2)
    return STYLES[name]


def spoken(text):
    return re.sub(r'\w+', lambda m: SAY.get(m.group(0), m.group(0)), text)


def synth_line(kokoro, who, text, voices):
    mix, pitch, speed = voices[who]
    said = spoken(text)
    key = hashlib.sha1(json.dumps([said, mix, pitch, speed]).encode()).hexdigest()[:16]
    cache = ROOT / 'cache' / 'tts' / f'{key}.npy'
    if cache.exists():
        return np.load(cache)
    style = sum(voice_style(kokoro(), name) * weight for name, weight in mix.items())
    audio, rate = kokoro().create(said, voice=style, speed=speed / pitch, lang='pt-br')
    assert rate == 24000
    frac = Fraction(SR / (rate * pitch)).limit_denominator(200)
    audio = signal.resample_poly(audio.astype(np.float64), frac.numerator, frac.denominator)
    cache.parent.mkdir(parents=True, exist_ok=True)
    np.save(cache, audio)
    return audio


def gemini_body(parts, voice):
    """parts = [(texto, direção)]: cada parte vira um bloco com a própria direção, na mesma voz."""
    return {'model': 'gemini-3.8-flash-tts', 'response_format': {'type': 'audio'},
            'generation_config': {'speech_config': [{'voice': voice}]},
            'input': [{'type': 'user_input', 'content': [
                {'type': 'text', 'text': text, 'annotations': [{'type': 'speech_metadata', 'style': style}]}
                for text, style in parts]}]}


def gemini_file(body, folder='tts-gemini'):
    key = hashlib.sha1(json.dumps(body, sort_keys=True).encode()).hexdigest()[:16]
    return ROOT / 'cache' / folder / f'{key}.wav'


def gemini_post(url, body=None):
    """Chamada à API do Gemini com a chave do .env; repete em erro passageiro, para na cota diária."""
    secret = re.search(r'^GEMINI_API_KEY=\s*["\']?([^\s"\']+)', (ROOT / '.env').read_text(encoding='utf-8-sig'), re.M)[1]
    request = urllib.request.Request('https://generativelanguage.googleapis.com/v1beta/' + url,
                                     None if body is None else json.dumps(body).encode(),
                                     {'x-goog-api-key': secret, 'Content-Type': 'application/json'})
    for attempt in range(6):
        try:
            with urllib.request.urlopen(request, timeout=600) as response:
                return json.load(response)
        except urllib.error.HTTPError as error:
            detail = error.read().decode(errors='replace')
            if error.code not in (429, 500, 503) or 'PerDay' in detail or 'per day' in detail or attempt == 5:
                sys.exit(f'Gemini respondeu {error.code}: {detail[:900]}')
            print(f'  Gemini {error.code}, esperando 45s', flush=True)
            time.sleep(45)


def quota_day():
    return time.strftime('%Y-%m-%d', time.gmtime(time.time() - 8 * 3600))  # a cota vira à meia-noite do Pacífico


def used_today():
    """Pedidos de voz já feitos neste computador no dia da cota."""
    return TTS_USO.read_text().split().count(quota_day()) if TTS_USO.exists() else 0


def gemini_audio(body):
    """Blocos WAV da resposta."""
    reply = gemini_post('interactions', body)
    TTS_USO.parent.mkdir(parents=True, exist_ok=True)
    with TTS_USO.open('a') as log:
        log.write(quota_day() + '\n')
    return [base64.b64decode(c['data']) for s in reply['steps'] if s['type'] == 'model_output'
            for c in s['content'] if c['type'] == 'audio']


def save(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.with_suffix('.part').write_bytes(data)
    path.with_suffix('.part').replace(path)


def gemini_tts(text, voice, style):
    """Uma fala no Gemini TTS (o texto é enviado ao Google). Fica em cache: rodar de novo só pede o que falta."""
    body = gemini_body([(text, style)], voice)
    cache = gemini_file(body)
    if not cache.exists():
        save(cache, gemini_audio(body)[-1])
    rate, audio = wavfile.read(cache)
    return signal.resample_poly(audio.astype(np.float64) / 32768, SR, rate)


def gemini_acting(folder):
    """O atuacao.py do episódio (elenco e direção para o Gemini), ou None."""
    path = Path(folder) / 'atuacao.py'
    if not path.exists():
        return None
    spec = importlib.util.spec_from_file_location('atuacao', path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def gemini_line(acting, sid, i, who, text):
    """(texto marcado, voz, direção) de uma fala."""
    _, _, style, said = acting.ATUACAO[sid][1][i]
    return said or text, acting.GEMINI[who], f'{acting.ESTILO[who]}; {style}'


def chatterbox_ref(who):
    return ROOT / 'cache' / 'chatterbox-ref' / f'{who}.wav'


def chatterbox_params(style):
    """(exaggeration, cfg_weight) a partir da direção escrita para a fala."""
    if re.search(r'shout|yell|frantic|desperat|furious|outraged|panick|excited|enthusias|scold', style):
        return 0.8, 0.3
    if re.search(r'whisper|quiet|soft|tender|hushed|calm|intimate|slow|grave', style):
        return 0.4, 0.45
    return 0.55, 0.4


def chatterbox_file(who, text, style):
    key = hashlib.sha1(json.dumps([who, spoken(text), *chatterbox_params(style)]).encode()).hexdigest()[:16]
    return ROOT / 'cache' / 'tts-chatterbox' / f'{key}.wav'


def chatterbox_line(who, text, style):
    """Fala já gerada por tools/dub_chatterbox.py (o modelo roda no ambiente .venv-voz)."""
    cache = chatterbox_file(who, text, style)
    if not cache.exists():
        sys.exit(f'Falta gerar a fala de {who}: "{text}". Rode tools/dub_chatterbox.py falas.')
    rate, audio = wavfile.read(cache)
    return signal.resample_poly(audio.astype(np.float64) / 32768, SR, rate)


def time_at(audio, text, index):
    """Segundo em que começa o trecho na posição `index` do texto. O começo de cada frase é estimado pela posição e
    preso ao fim da pausa mais próxima; no meio da frase, anda pela proporção do texto a partir desse começo."""
    total = len(audio) / SR
    start = max((m.end() for m in re.finditer(r'[.,:;?!…]+\s+', text[:index])), default=0)
    guess = start / len(text) * total
    env = envelope(audio, SR // 100)
    ends, quiet, silence = [0.0], 0, 0.0
    for i, value in enumerate(env):
        if value < env.max() * db(-30):
            quiet += 1
            continue
        if quiet >= 12:
            ends.append(i / 100)
            silence += quiet / 100
        quiet = 0
    near = min(ends, key=lambda e: abs(e - guess))
    base = near if abs(near - guess) < 0.8 else guess
    return min(total, base + (index - start) / len(text) * (total - silence))


def word_time(audio, text, word):
    return time_at(audio, text, text.index(word))


def voice_chain(x, who, studio=False):
    env = envelope(x, SR // 200)
    idx = np.nonzero(env > env.max() * db(-38))[0]
    x = x[max(0, (idx[0] - 4) * SR // 200):min(len(x), (idx[-1] + 10) * SR // 200)]
    x = butter(x, 'highpass', 80)
    if not studio:  # o Kokoro precisa de correção de timbre; Gemini e Chatterbox já vêm tratados
        x = peaking(x, 280, -2.0)
        x = peaking(x, 3100, 1.8, 0.9)
        sib = signal.sosfiltfilt(signal.butter(2, [5500, 9500], 'bandpass', fs=SR, output='sos'), x)
        x = x - sib + compress(level(sib, -30) if active_rms(sib) > db(-30) else sib, -33, 4, 1, 40)
    x = level(x, -20)
    x = compress(x, -21, 2.5, 6, 100)
    if who in PHONE:  # voz ao telefone
        x = butter(butter(x, 'highpass', 380, 3), 'lowpass', 3300, 3)
    x = butter(x, 'lowpass', 11000)
    return fade(level(x, -20 + SPEAKER_GAIN.get(who, 0)), 0.008, 0.04)


def tempo(x, ritmo):
    """Acelera a fala sem mudar o tom, com o atempo do ffmpeg que vem com o Remotion."""
    if ritmo == 1:
        return x
    ffmpeg = next((ROOT / 'node_modules' / '@remotion').glob('compositor-*/ffmpeg*'))
    folder = ROOT / 'cache' / 'tmp'
    folder.mkdir(parents=True, exist_ok=True)
    source, result = folder / f'ritmo-{os.getpid()}.wav', folder / f'ritmo-{os.getpid()}-ok.wav'
    wavfile.write(source, SR, (np.clip(x, -1, 1) * 32767).astype(np.int16))
    subprocess.run([ffmpeg, '-v', 'error', '-y', '-i', source, '-af', f'atempo={ritmo}', '-c:a', 'pcm_s16le', result], check=True)
    return wavfile.read(result)[1].astype(np.float64) / 32767


def median_f0(clips):
    found = []
    for x in clips:
        y = signal.resample_poly(x, 1, 6)  # 8 kHz
        for i in range(0, len(y) - 320, 160):
            w = y[i:i + 320]
            if np.sqrt((w ** 2).mean()) < db(-32):
                continue
            ac = np.correlate(w, w, 'full')[319:]
            lo, hi = 8000 // 400, 8000 // 65
            lag = lo + int(np.argmax(ac[lo:hi]))
            if ac[lag] > 0.45 * ac[0]:
                found.append(8000 / lag)
    return float(np.median(found)) if found else 0.0


# ---------------------------------------------------------------- efeitos

def place(buf, x, at, gain=1.0):
    i = int(round(at * SR))
    if i < 0:
        x, i = x[-i:], 0
    n = min(len(x), len(buf) - i)
    if n <= 0:
        return
    part = x[:n] * gain
    if buf.ndim == 2 and part.ndim == 1:
        part = np.repeat(part[:, None], 2, axis=1)
    buf[i:i + n] += part


def ping(freqs, decay, d, amps=None):
    x = sum(np.sin(2 * np.pi * f * t(d)) * (amps[i] if amps else 1 / (i + 1)) for i, f in enumerate(freqs))
    return fade(x * np.exp(-t(d) / decay), 0.002, 0.01)


def burst(d, decay, rng, lo=None, hi=None):
    x = noise(d, rng) * np.exp(-t(d) / decay)
    if lo:
        x = butter(x, 'highpass', lo)
    if hi:
        x = butter(x, 'lowpass', hi)
    return fade(x, 0.001, 0.01)


def series(d, items):
    buf = np.zeros(int(d * SR))
    for at, x, gain in items:
        place(buf, x, at, gain)
    return buf


def saw(freq):
    """Dente de serra a partir da frequência instantânea (array)."""
    phase = np.cumsum(freq) / SR
    return 2 * (phase % 1) - 1


def sfx(name):
    r = rng_for(name)
    if name == 'heartbeat':
        beat = ping([52, 78], 0.07, 0.3, [1, 0.5])
        return series(3.6, [(i * 0.86 + o, beat, g) for i in range(4) for o, g in ((0, 1), (0.22, 0.65))])
    if name == 'stab':
        x = sum(saw(np.full(int(0.9 * SR), f)) for f in (146.8, 174.6, 220, 293.7))
        return fade(butter(x, 'lowpass', 1800) * np.exp(-t(0.9) / 0.25), 0.006, 0.1)
    if name == 'whoosh':
        k = t(1.1) / 1.1
        n = noise(1.1, r)
        return (butter(n, 'bandpass', [180, 900]) * (1 - k) + butter(n, 'bandpass', [900, 4200]) * k) * np.sin(np.pi * k) ** 2
    if name == 'chime':
        return series(2.2, [(0, ping([880, 2637], 0.55, 1.8, [1, 0.2]), 1), (0.14, ping([1318.5, 3955], 0.6, 1.8, [1, 0.15]), 0.8),
                            (0.28, ping([1760], 0.7, 1.9), 0.6)])
    if name == 'thud':
        return series(0.6, [(0, ping([75, 48], 0.12, 0.5), 1), (0, burst(0.2, 0.04, r, hi=900), 0.7)])
    if name == 'pop':
        k = t(0.1)
        return fade(np.sin(2 * np.pi * (420 * k + 2600 * k ** 2)) * np.exp(-k / 0.04), 0.002, 0.02)
    if name in ('steps', 'steps_run'):
        n, gap = (6, 0.46) if name == 'steps' else (11, 0.23)
        return series(n * gap + 0.3, [(i * gap, burst(0.16, 0.025, r, hi=1600) + ping([95], 0.03, 0.16) * 0.7,
                                       r.uniform(0.7, 1)) for i in range(n)])
    if name == 'click':
        one = burst(0.06, 0.006, r, lo=2500) + ping([2400, 3900], 0.012, 0.06) * 0.5
        return series(0.4, [(0, one, 0.8), (0.17, one, 1)])
    if name == 'car_away':
        d = 3.0
        k = t(d) / d
        freq = 55 + 90 * np.minimum(1, k * 2.2)
        x = butter(saw(freq) + saw(freq * 1.51) * 0.5, 'lowpass', 700) + butter(noise(d, r), 'lowpass', 400) * 0.6
        return fade(x * (1 - k) ** 1.3, 0.08, 0.3)
    if name == 'keys':
        return series(1.0, [(r.uniform(0, 0.75), ping([r.uniform(3200, 5200), r.uniform(5600, 7800)], 0.03, 0.15), r.uniform(0.3, 1))
                            for _ in range(22)])
    if name == 'metal':
        hit = ping([1150, 2730, 4120], 0.09, 0.5) + burst(0.5, 0.01, r, lo=1500) * 0.8
        return series(1.0, [(0, hit, 1), (0.19, hit, 0.45), (0.31, hit, 0.2)])
    if name == 'door':
        return series(0.6, [(0, burst(0.25, 0.05, r, hi=700) + ping([105], 0.07, 0.25), 1), (0.05, burst(0.05, 0.008, r, lo=1800), 0.4)])
    if name == 'crank':
        d = 1.7
        chug = 0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 7.5 * t(d)))
        x = butter(saw(80 + 12 * np.sin(2 * np.pi * 7.5 * t(d))), 'lowpass', 1100) * (0.25 + chug) + butter(noise(d, r), 'bandpass', [300, 1500]) * chug * 0.5
        x[int(1.35 * SR):] *= np.exp(-t(d)[:len(x) - int(1.35 * SR)] / 0.09)
        return fade(x, 0.03, 0.05)
    if name == 'shot':
        dry = series(1.2, [(0, burst(0.5, 0.055, r, hi=5200), 1), (0, ping([62, 44], 0.14, 0.6), 1.3)])
        wet = signal.fftconvolve(dry, reverb_ir(0.8, 'shot')[:, 0])[:len(dry)]
        return np.tanh((dry + wet * 0.5) * 1.2)
    if name == 'glass':
        items = [(0, burst(0.2, 0.04, r, lo=2000), 1.0)]
        items += [(r.uniform(0.01, 0.9) ** 1.6, ping([r.uniform(2400, 8500)], r.uniform(0.02, 0.1), 0.35), r.uniform(0.15, 0.6)) for _ in range(70)]
        return series(1.4, items)
    if name == 'siren':
        d = 4.5
        freq = 700 + 190 * np.sin(2 * np.pi * 0.7 * t(d))
        x = np.sin(2 * np.pi * np.cumsum(freq) / SR)
        return fade(butter(x + 0.3 * np.sign(x), 'lowpass', 1500), 1.2, 1.6)
    if name == 'flashes':
        shutter = series(0.3, [(0, burst(0.04, 0.006, r, lo=1500), 1), (0.07, burst(0.04, 0.008, r, lo=900), 0.8),
                               (0.02, ping([5200], 0.08, 0.25), 0.12)])
        return series(2.6, [(at, shutter, r.uniform(0.5, 1)) for at in (0.0, 0.34, 0.9, 1.15, 1.9)])
    if name == 'creak':
        d = 0.8
        freq = 330 + 120 * np.sin(2 * np.pi * 1.4 * t(d)) + 40 * np.sin(2 * np.pi * 23 * t(d))
        return fade(butter(saw(freq), 'bandpass', [500, 2600]) * np.sin(np.pi * t(d) / d), 0.02, 0.05)
    if name == 'sniff':
        s = butter(noise(0.13, r), 'bandpass', [700, 3000]) * np.sin(np.pi * t(0.13) / 0.13) ** 2
        return series(0.8, [(0, s, 0.8), (0.19, s, 1), (0.42, s, 0.6)])
    if name == 'bark':
        d = 0.22
        woof = butter(saw(230 - 380 * t(d)) + noise(d, r) * 0.35, 'bandpass', [260, 1100]) * np.sin(np.pi * t(d) / d) ** 1.5
        return series(0.9, [(0, woof, 1), (0.36, woof, 0.7)])
    if name == 'tear':
        d = 0.8
        grain = uniform_filter1d((r.uniform(0, 1, int(d * SR)) > 0.995).astype(float) * 40, 90)
        return fade(butter(noise(d, r), 'highpass', 1800) * (0.15 + grain) * np.sin(np.pi * t(d) / d), 0.02, 0.05)
    if name == 'tick':
        one = ping([1900, 3100], 0.012, 0.08) + burst(0.08, 0.004, r, lo=3000) * 0.5
        return series(0.7, [(0, one, 1), (0.5, one, 0.6)])
    if name == 'snore':
        d = 2.6
        k = t(d)
        env = np.where(k < 1.2, np.sin(np.pi * k / 1.2), 0.45 * np.sin(np.pi * np.clip((k - 1.4) / 1.1, 0, 1)))
        return butter(noise(d, r), 'bandpass', [80, 420]) * env * (0.55 + 0.45 * np.sin(2 * np.pi * 27 * k))
    if name == 'phone':
        ring = ping([1380, 1760, 2480], 3.0, 0.55) * (0.55 + 0.45 * np.sign(np.sin(2 * np.pi * 21 * t(0.55))))
        return series(1.5, [(0, fade(ring, 0.01, 0.12), 1), (0.8, fade(ring, 0.01, 0.12), 1)])
    if name == 'hangup':
        return series(0.4, [(0, burst(0.05, 0.008, r, lo=600), 1), (0.09, ping([180], 0.04, 0.2) + burst(0.2, 0.02, r, hi=2000), 1)])
    if name == 'paper':
        d = 0.7
        wob = np.abs(butter(noise(d, r), 'lowpass', 22)) * 12
        return fade(butter(noise(d, r), 'bandpass', [1400, 7000]) * wob * np.sin(np.pi * t(d) / d), 0.02, 0.05)
    if name == 'knock':
        one = ping([175, 390], 0.04, 0.18) + burst(0.18, 0.012, r, hi=2200) * 0.6
        return series(0.9, [(0, one, 1), (0.22, one, 0.9), (0.44, one, 1)])
    if name == 'cards':
        one = burst(0.05, 0.007, r, lo=1200, hi=7000)
        return series(1.0, [(i * 0.033 + r.uniform(0, 0.008), one, r.uniform(0.4, 0.9)) for i in range(24)])
    if name == 'clock':
        bell = ping([392, 784, 1048, 1568], 0.7, 2.0, [1, 0.5, 0.3, 0.15])
        return series(4.2, [(0, bell, 1), (1.1, bell, 0.9), (2.2, bell, 0.8)])
    # --- enchente (O Térreo Já Não Existe)
    if name == 'buzina':  # buzina presa, falhando
        d = 2.4
        x = np.tanh(3 * (np.sin(2 * np.pi * 415 * t(d)) + np.sin(2 * np.pi * 498 * t(d))))
        gate = np.clip(np.sin(2 * np.pi * 1.7 * t(d)) * 4 + 3, 0, 1)
        return fade(butter(x, 'bandpass', [300, 2600]) * uniform_filter1d(gate, 300), 0.01, 0.15)
    if name == 'raspao':  # metal raspando no concreto
        d = 1.6
        freq = 520 + 260 * np.sin(2 * np.pi * 0.9 * t(d)) + 90 * np.sin(2 * np.pi * 31 * t(d))
        x = butter(saw(freq), 'bandpass', [700, 3200]) * 0.6 + butter(noise(d, r), 'bandpass', [1200, 5000]) * 0.5
        return fade(x * np.sin(np.pi * t(d) / d), 0.03, 0.1)
    if name == 'agua':  # água batendo e escorrendo
        d = 2.6
        slosh = butter(noise(d, r), 'bandpass', [150, 1300]) * (0.4 + 0.6 * np.sin(np.pi * t(d) / d) ** 2) * (0.6 + 0.4 * np.sin(2 * np.pi * 1.3 * t(d)))
        items = [(0, slosh, 1)] + [(r.uniform(0.1, 2.2), ping([r.uniform(500, 1100)], 0.03, 0.12), r.uniform(0.1, 0.35)) for _ in range(9)]
        return series(d, items)
    if name == 'puxao':  # sucção, o mergulho e o silêncio
        d = 1.5
        k = t(d)
        suck = butter(noise(d, r), 'lowpass', 900) * np.clip(k / 0.8, 0, 1) ** 2 * (k < 0.85)
        gulp = np.sin(2 * np.pi * np.cumsum(140 - 90 * t(0.4) / 0.4) / SR) * np.exp(-t(0.4) / 0.1)
        return series(d, [(0, suck, 0.8), (0.82, gulp, 1.2), (0.82, burst(0.3, 0.05, r, hi=600), 0.9)])
    if name == 'andante':  # assinatura: borracha molhada que range
        d = 2.2
        freq = 58 + 14 * np.sin(2 * np.pi * 0.6 * t(d))
        groan = butter(saw(freq) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t(d))), 'bandpass', [90, 700]) * np.sin(np.pi * t(d) / d)
        wet = [(r.uniform(0.1, 1.9), burst(0.05, 0.008, r, lo=900, hi=4000), r.uniform(0.2, 0.5)) for _ in range(7)]
        return series(d, [(0, fade(groan, 0.2, 0.3), 1)] + wet)
    if name == 'rosnado':
        d = 1.6
        x = butter(saw(105 + 12 * np.sin(2 * np.pi * 2 * t(d))) + noise(d, r) * 0.3, 'bandpass', [140, 950])
        return fade(x * (0.55 + 0.45 * np.sin(2 * np.pi * 29 * t(d))) * np.sin(np.pi * t(d) / d) ** 0.7, 0.05, 0.1)
    if name == 'lanterna_afunda':  # tchibum, bolhas subindo
        def bubble(f0):
            return np.sin(2 * np.pi * np.cumsum(f0 + 2500 * t(0.05)) / SR) * np.exp(-t(0.05) / 0.015)
        items = [(0, burst(0.3, 0.06, r, hi=1200), 1), (0, ping([90], 0.08, 0.3), 0.8)]
        items += [(0.15 + i * 0.13 + r.uniform(0, 0.08), bubble(r.uniform(500, 1200)), 0.4 * 0.86 ** i) for i in range(14)]
        return series(2.3, items)
    if name == 'batida_porta':  # punhos no portão de metal da garagem
        hit = ping([82, 210, 560], 0.16, 0.7, [1, 0.5, 0.25]) + burst(0.7, 0.02, r, hi=1500) * 0.7
        return series(2.2, [(at, hit, g) for at, g in ((0, 1), (0.38, 0.9), (0.74, 1), (1.4, 0.7))])
    if name == 'goteira':
        def drop(f0):
            return np.sin(2 * np.pi * np.cumsum(f0 + 1600 * t(0.07)) / SR) * np.exp(-t(0.07) / 0.02)
        return series(3.2, [(i * 0.72 + r.uniform(0, 0.15), drop(r.uniform(700, 1000)), r.uniform(0.6, 1)) for i in range(4)])
    if name == 'pano':  # lençol sendo sacudido ou rasgado em tiras
        d = 0.9
        wob = np.abs(butter(noise(d, r), 'lowpass', 14)) * 10
        return fade(butter(noise(d, r), 'bandpass', [350, 3200]) * wob * np.sin(np.pi * t(d) / d), 0.02, 0.06)
    if name == 'motor_barco':  # motor de popa que chega e para
        d = 4.0
        k = t(d) / d
        x = butter(saw(48 + 6 * np.sin(2 * np.pi * 0.4 * t(d))) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 24 * t(d)))), 'lowpass', 900)
        return fade((x + butter(noise(d, r), 'bandpass', [400, 2000]) * 0.25) * np.minimum(1, k * 3) * np.minimum(1, (1 - k) * 4), 0.1, 0.3)
    if name == 'radio':  # rádio da equipe: chiado picotado e bipe
        d = 1.3
        n = int(d * SR)
        chop = uniform_filter1d((r.uniform(0, 1, n // 600 + 1) > 0.35).repeat(600)[:n].astype(float), 120)
        hiss = butter(noise(d, r), 'bandpass', [900, 3200]) * chop
        return series(d, [(0, hiss, 0.7), (0, burst(0.08, 0.02, r, lo=1500), 1), (1.05, ping([1400], 0.06, 0.2), 0.5)])
    raise ValueError(f'efeito desconhecido: {name}')


# ---------------------------------------------------------------- música e ambiente

def note(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def pad(midis, d, attack=0.9):
    out = np.zeros((int(d * SR), 2))
    for ch, detune in enumerate((0.997, 1.003)):
        for m in midis:
            f = note(m) * detune
            out[:, ch] += np.sin(2 * np.pi * f * t(d)) + 0.28 * np.sin(2 * np.pi * 2 * f * t(d)) + 0.08 * np.sin(2 * np.pi * 3 * f * t(d))
    return fade(out, min(attack, d / 3), min(1.2, d / 3))


def pluck(midi, decay=0.16):
    f = note(midi)
    return ping([f, 2 * f, 3 * f], decay, decay * 4, [1, 0.35, 0.12])


def music(style, d, seed):
    r = rng_for(style + seed)
    buf = np.zeros((int(d * SR), 2))
    if style == 'comedia':
        beat = 60 / 104
        chords = [(36, [60, 64, 67]), (41, [60, 65, 69]), (43, [59, 62, 67]), (36, [60, 64, 67])]
        for i in range(int(d / beat) + 1):
            bass, chord = chords[(i // 4) % 4]
            if i % 2 == 0:
                place(buf, pluck(bass + (7 if i % 4 == 2 else 0) + 12, 0.2), i * beat, 0.9)
            else:
                for m in chord:
                    place(buf, pluck(m, 0.09), i * beat, 0.28)
            place(buf, burst(0.05, 0.012, r, lo=6000), i * beat + beat / 2, 0.08)
            if i % 8 == 6:
                place(buf, pluck(chord[2] + 12, 0.12), i * beat + beat / 2, 0.35)
    elif style == 'tensao':
        buf += pad([38, 45], d, 1.5) * 0.7
        buf += pad([62, 63], d, 3.0) * 0.07 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.17 * t(d)))[:, None]
        for i in range(int(d / 0.75)):
            place(buf, ping([55, 110], 0.09, 0.3), i * 0.75, 1.1 if i % 4 == 0 else 0.6)
    elif style == 'misterio':
        buf += pad([45, 52, 57], d, 2.0) * 0.28
        motif = [69, 72, 76, 71, 69, 72, 77, 76]
        for i in range(int(d / 0.62)):
            m = motif[i % len(motif)] + (12 if (i // 16) % 2 else 0)
            for at, g in ((0, 0.5), (0.31, 0.16)):  # eco
                place(buf, ping([note(m), note(m) * 3.01], 0.5, 1.4, [1, 0.08]), i * 0.62 + at, g)
    elif style == 'melancolia':
        chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
        step = 3.4
        for i in range(int(d / step) + 1):
            chord = chords[i % 4]
            place(buf, pad(chord, step + 0.9), i * step, 0.3)
            for j, m in enumerate((chord[2] + 12, chord[1] + 12, chord[0] + 12)):
                place(buf, ping([note(m), note(m) * 2, note(m) * 3], 0.7, 1.8, [1, 0.2, 0.06]), i * step + 0.4 + j * 0.9, 0.34)
    elif style == 'silencio':
        buf += pad([33, 40], d, 2.0) * 0.5
    else:
        raise ValueError(style)
    return buf


def ambience(kind, d):
    r = rng_for('amb' + kind)
    out = np.zeros((int(d * SR), 2))
    for ch in range(2):
        out[:, ch] = butter(noise(d, r), 'lowpass', 350) * 0.5  # tom de sala
    if kind == 'banco':  # ar-condicionado quebrado
        out += (np.sin(2 * np.pi * 100 * t(d)) * 0.07 + np.sin(2 * np.pi * 200 * t(d)) * 0.03)[:, None]
        at = 0.4
        while at < d - 0.4:
            for k in range(int(r.integers(3, 8))):
                place(out, ping([r.uniform(600, 900)], 0.015, 0.06), at + k * 0.045, 0.18)
            at += r.uniform(0.9, 2.6)
    elif kind == 'rua':
        out *= (1 + 0.6 * np.sin(2 * np.pi * 0.09 * t(d)))[:, None]
        at = 0.8
        while at < d - 0.6:
            k = t(0.09)
            chirp = np.sin(2 * np.pi * (r.uniform(2600, 3400) * k + 9000 * k ** 2)) * np.sin(np.pi * k / 0.09)
            for n in range(int(r.integers(1, 4))):
                place(out, chirp, at + n * 0.13, 0.05)
            at += r.uniform(1.4, 4.0)
    elif kind == 'delegacia':
        for ch in range(2):
            out[:, ch] += butter(noise(d, r), 'bandpass', [200, 1400]) * (0.12 + 0.08 * np.sin(2 * np.pi * 11 * t(d)))
            out[:, ch] += butter(noise(d, r), 'bandpass', [300, 900]) * np.abs(butter(noise(d, r), 'lowpass', 3)) * 4
    elif kind == 'noite':
        gate = (np.sin(2 * np.pi * 17 * t(d)) > 0.3) * (np.sin(2 * np.pi * 1.25 * t(d)) > 0.2)
        cricket = uniform_filter1d(gate.astype(float), 200) * np.sin(2 * np.pi * 4400 * t(d)) * 0.05
        for ch in range(2):
            out[:, ch] += butter(noise(d, r), 'bandpass', [220, 700]) * (0.25 + 0.2 * np.sin(2 * np.pi * 0.13 * t(d) + ch))
            out[:, ch] += np.roll(cricket, ch * 400)
    elif kind == 'casa':  # geladeira
        out += (np.sin(2 * np.pi * 60 * t(d)) * 0.05 + np.sin(2 * np.pi * 120 * t(d)) * 0.045)[:, None]
    elif kind == 'enchente':  # água correndo na rua, sem trégua
        for ch in range(2):
            out[:, ch] += butter(noise(d, r), 'bandpass', [180, 1600]) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.11 * t(d) + ch * 2))
    elif kind == 'calor':  # zunido de calor (cigarras) sobre a água parada
        buzz = butter(noise(d, r), 'bandpass', [4800, 6800]) * (0.5 + 0.5 * np.sin(2 * np.pi * 42 * t(d))) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.07 * t(d)))
        for ch in range(2):
            out[:, ch] += np.roll(buzz, ch * 700) * 0.35 + butter(noise(d, r), 'bandpass', [150, 600]) * 0.25
    elif kind == 'abrigo':  # sala fechada, água lá fora e pingos
        for ch in range(2):
            out[:, ch] = out[:, ch] * 0.6 + butter(noise(d, r), 'lowpass', 220) * 0.5
        at = 0.6
        while at < d - 0.3:
            place(out, ping([r.uniform(800, 1100)], 0.02, 0.1), at, 0.12)
            at += r.uniform(1.2, 3.5)
    return fade(out, min(0.5, d / 3), min(0.6, d / 3))


# ---------------------------------------------------------------- linha do tempo

def chunks(text, limit=64):
    words, out, cur = text.split(), [], ''
    for w in words:
        if cur and len(cur) + len(w) + 1 > limit:
            out.append(cur)
            cur = w
        else:
            cur = f'{cur} {w}'.strip()
        if len(cur) > limit * 0.55 and cur[-1] in '.!?:':
            out.append(cur)
            cur = ''
    if cur:
        out.append(cur)
    return out


def srt_time(s):
    ms = int(round(s * 1000))
    return f'{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}'


def snap(s):
    return round(s * FPS) / FPS


def build(script_path):
    spec = importlib.util.spec_from_file_location('episode', script_path)
    ep = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(ep)
    configure(ep)
    folder = Path(script_path).resolve().parent

    model = []

    def kokoro():
        if not model:
            from kokoro_onnx import Kokoro
            voices = ROOT / 'assets' / 'voices'
            model.append(Kokoro(str(voices / 'kokoro-v1.0.onnx'), str(voices / 'voices-v1.0.bin')))
        return model[0]

    # 1. vozes e tempos
    scenes, clock, by_speaker = [], 0.0, {}
    local = getattr(ep, 'VOZ', None) == 'chatterbox'
    acting = None if getattr(ep, 'VOZ', None) in ('chatterbox', 'kokoro') else gemini_acting(folder)
    ritmo = getattr(ep, 'RITMO', RITMO)
    if acting:  # voz do Gemini só entra pelo dub_gemini.py (junta falas, confere e conta a cota)
        missing = [f'{sid}.{i + 1}' for sid, *_, falas, _ in ep.SCENES for i, (who, text, *_) in enumerate(falas)
                   for said, voice, style in [gemini_line(acting, sid, i, who, text)]
                   if not gemini_file(gemini_body([(said, style)], voice)).exists()]
        if missing:
            sys.exit(f'Faltam {len(missing)} falas ({", ".join(missing[:8])}). Rode antes: tools/dub_gemini.py {script_path}')
    for sid, title, track, amb, visual, falas, effects in ep.SCENES:
        assert not acting or len(acting.ATUACAO[sid][1]) == len(falas), f'{sid}: direção e falas em quantidade diferente'
        assert not local or len(ep.DIRECAO[sid]) == len(falas), f'{sid}: direção e falas em quantidade diferente'
        start, cursor, lines = clock, clock, []
        for i, fala in enumerate(falas):
            who, text = fala[0], fala[1]
            gap = fala[2] if len(fala) > 2 else (0.45 if i == 0 else 0.28)
            if local:
                entry = ep.DIRECAO[sid][i]
                style = entry[0] if isinstance(entry, tuple) else entry
                audio = voice_chain(chatterbox_line(who, text, style), who, studio=True)
            elif acting:
                audio = voice_chain(gemini_tts(*gemini_line(acting, sid, i, who, text)), who, studio=True)
                print(f'  {sid} {i + 1}/{len(falas)} {who}', flush=True)
            else:
                audio = voice_chain(synth_line(kokoro, who, text, ep.VOICES), who)
            audio = tempo(audio, ritmo)
            by_speaker.setdefault(who, []).append(audio)
            at = cursor + gap / ritmo
            cursor = at + len(audio) / SR
            lines.append({'who': who, 'text': text, 'start': at, 'end': cursor, 'audio': audio})
        end = snap(cursor + ep.TAILS.get(sid, 0.7) / ritmo)
        cues = []
        for name, anchor, offset, gain in effects:
            base = start if anchor == 'start' else end if anchor == 'end' else lines[anchor]['start']
            if isinstance(offset, (str, tuple)):  # preso a uma palavra ou ao fim da fala
                word, extra = offset if isinstance(offset, tuple) else (offset, 0.0)
                ln = lines[anchor]
                offset = extra / ritmo + (ln['end'] - ln['start'] if word == '$' else word_time(ln['audio'], ln['text'], word))
            else:
                offset /= ritmo
            cues.append({'name': name, 'at': max(0.0, base + offset), 'gain': gain})
        scenes.append({'id': sid, 'title': title, 'music': track, 'amb': amb, 'visual': visual,
                       'start': start, 'end': end, 'lines': lines, 'cues': cues})
        clock = end
        print(f'{sid} {end - start:6.1f}s  {title}', flush=True)

    total = clock
    n = int(round(total * SR))

    # 2. barramentos
    voice = np.zeros((n, 2))
    bed = np.zeros((n, 2))
    air = np.zeros((n, 2))
    fx = np.zeros((n, 2))
    rooms = {'banco': (0.9, -17), 'delegacia': (0.55, -19), 'casa': (0.35, -22), 'rua': (0.25, -25)}
    irs = {k: reverb_ir(v[0], k) for k, v in rooms.items()}
    for sc in scenes:
        for ln in sc['lines']:
            clip = ln['audio']
            place(voice, clip, ln['start'])
            if sc['amb'] in rooms and ln['who'] != 'NARRADOR':
                wet = np.stack([signal.fftconvolve(clip, irs[sc['amb']][:, ch]) for ch in range(2)], axis=1)
                place(voice, wet, ln['start'], db(rooms[sc['amb']][1]))
        d = sc['end'] - sc['start']
        if sc['music']:
            place(bed, level(music(sc['music'], d + 0.8, sc['id']), -29 if sc['music'] != 'silencio' else -33), sc['start'] - 0.3)
        if sc['amb']:
            place(air, level(ambience(sc['amb'], d + 0.5), -41), sc['start'] - 0.2)
        for cue in sc['cues']:
            if not cue['name'].startswith('#'):
                place(fx, peak_to(sfx(cue['name']), -7), cue['at'], db(cue['gain']))

    # 3. mixagem: trilha e ambiente abaixam sob a fala
    hop = SR // 100
    talking = (envelope(voice, hop) > db(-42)).astype(float)
    duck = expand(follow(talking, 10, 70, 420), hop, n)[:, None]
    mix = voice + bed * (1 - duck * (1 - db(-9))) + air * (1 - duck * (1 - db(-4))) + fx * (1 - duck * (1 - db(-3)))

    # 4. master: limpa subgraves, cola, loudness alvo e teto
    mix = butter(mix, 'highpass', 32)
    mix = peaking(mix, 3500, -1.0, 0.7)  # menos aspereza em fone
    mix = compress(mix, -17, 2.0, 12, 220)
    meter = pyloudnorm.Meter(SR)
    for _ in range(2):
        mix *= db(TARGET_LUFS - meter.integrated_loudness(mix))
        ceiling = db(CEILING_DB)
        need = np.minimum(1.0, ceiling / (np.abs(mix).max(axis=1) + 1e-12))
        look = int(0.005 * SR)
        gain = uniform_filter1d(minimum_filter1d(need, look * 2 + 1), look)
        mix *= gain[:, None]
    mix = fade(mix, 0.05, 1.5)
    true_peak = 20 * np.log10(np.abs(signal.resample_poly(mix, 4, 1, axis=0)).max())
    if true_peak > -1.0:
        mix *= db(-1.0 - true_peak)
        true_peak = -1.0
    loudness = meter.integrated_loudness(mix)

    audio_dir = ROOT / 'public' / 'audio'
    audio_dir.mkdir(parents=True, exist_ok=True)
    wavfile.write(audio_dir / f'{ep.SLUG}.wav', SR, (np.clip(mix, -1, 1) * 32767).astype(np.int16))

    # 5. linha do tempo para o vídeo, legendas e roteiro
    out_scenes, subs = [], []
    for sc in scenes:
        f0 = round(sc['start'] * FPS)
        lines = []
        for ln in sc['lines']:
            frames = int(math.ceil((ln['end'] - ln['start']) * FPS))
            env = envelope(ln['audio'], SR // FPS)[:frames]
            ref = np.percentile(env, 90)
            mouth = [round(float(v), 2) for v in np.clip((env / ref - 0.12) / 0.88, 0, 1)]
            lines.append({'who': ln['who'], 'from': round(ln['start'] * FPS) - f0, 'duration': frames, 'mouth': mouth})
            parts, marks, seen = chunks(ln['text']), [ln['start']], 0
            for i, p in enumerate(parts):
                seen = ln['text'].index(p, seen)
                if i:  # cada pedaço da legenda entra quando a voz chega nele
                    marks.append(max(marks[-1] + 0.5, ln['start'] + time_at(ln['audio'], ln['text'], seen)))
                seen += len(p)
            marks.append(max(ln['end'], marks[-1] + 0.3))
            for p, a, b in zip(parts, marks, marks[1:]):
                subs.append({'from': round(a * FPS), 'to': round(b * FPS), 'who': ln['who'], 'text': p})
        cues = [{'name': c['name'], 'at': round(c['at'] * FPS) - f0} for c in sc['cues']]
        out_scenes.append({'id': sc['id'], 'from': f0, 'duration': round(sc['end'] * FPS) - f0, 'lines': lines, 'cues': cues})

    timeline = {'title': ep.TITLE, 'fps': FPS, 'durationInFrames': round(total * FPS), 'scenes': out_scenes, 'subtitles': subs}
    (folder / 'timeline.json').write_text(json.dumps(timeline, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    (folder / f'{ep.SLUG}.srt').write_text(''.join(
        f"{i}\n{srt_time(s['from'] / FPS)} --> {srt_time(s['to'] / FPS)}\n{s['text']}\n\n" for i, s in enumerate(subs, 1)), encoding='utf-8')

    clock_text = lambda s: f'{int(s) // 60}:{int(s) % 60:02}'
    md = [f'# {ep.TITLE}', '',
          'Gerado por `tools/build_audio.py` a partir de `script.py` (edite lá). ' + getattr(ep, 'NOTA', 'Texto e falas próprios.'),
          '', f'Duração: {clock_text(total)} · {len(scenes)} cenas', '']
    for sc in scenes:
        md += [f"## {sc['id']} · {clock_text(sc['start'])}–{clock_text(sc['end'])} · {sc['title']}",
               f"- **Imagem:** {sc['visual']}",
               f"- **Som:** trilha `{sc['music']}`" + (f", ambiente `{sc['amb']}`" if sc['amb'] else '') +
               (f", efeitos {', '.join('`' + c['name'] + '`' for c in sc['cues'] if c['name'][0] != '#')}" if sc['cues'] else ''), '']
        md += [f"**{ln['who']}:** {ln['text']}  " for ln in sc['lines']] + ['']
    (folder / 'ROTEIRO.md').write_text('\n'.join(md), encoding='utf-8')

    print(f'\nDuração {clock_text(total)} ({timeline["durationInFrames"]} quadros)')
    print(f'Loudness {loudness:.1f} LUFS · pico real {true_peak:.1f} dBTP')
    quiet = duck[:, 0] > 0.9  # trechos com fala
    print(f'Voz sobre trilha+efeitos (antes do master): {20 * np.log10(active_rms(voice[quiet]) / (active_rms((bed * db(-9) + air * db(-4) + fx * db(-3))[quiet]) + 1e-9)):.1f} dB')
    for who, clips in by_speaker.items():
        print(f'  {who:11} F0 mediana {median_f0(clips):5.0f} Hz · {len(clips)} falas')


if __name__ == '__main__':
    build(sys.argv[1])
