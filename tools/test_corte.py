"""Confere o recorte dos lotes: .venv/Scripts/python -X utf8 tools/test_corte.py"""
import json
import tempfile
from pathlib import Path

import numpy as np
from scipy.io import wavfile

from dub_gemini import cut, stamps

rate = 24000
tone = lambda s: np.sin(2 * np.pi * 200 * np.arange(int(rate * s)) / rate)
quiet = lambda s: np.zeros(int(rate * s))
# fala 1 (2 s, com pausa interna de 0,9 s), pausa de corte, fala 2 (1 s), pausa de corte, fala 3 (3 s)
audio = np.concatenate([tone(1), quiet(0.9), tone(1), quiet(1.4), tone(1), quiet(1.3), tone(3)])
spans, gaps = cut(audio, rate, ['a' * 45, 'b' * 15, 'c' * 45])
want = [(0, 2.9), (4.3, 5.3), (6.6, 9.6)]
assert all(abs(a - x) < 0.05 and abs(b - y) < 0.05 for (a, b), (x, y) in zip(spans, want)), spans

# instantes em formato de relógio (1:12 escrito como 112) voltam para segundos; já em segundos, ficam
with tempfile.TemporaryDirectory(dir=Path(__file__).resolve().parents[1] / 'cache') as pasta:
    raw = Path(pasta) / 'bruto.wav'
    wavfile.write(raw, 100, np.zeros(100 * 80, np.int16))  # 80 s
    for b in (112.0, 72.0):
        raw.with_suffix('.json').write_text(json.dumps([{'n': 1, 'inicio': 0, 'fim': 70}, {'n': 2, 'inicio': b, 'fim': b + 5}]))
        assert stamps(raw, ['x', 'y']) == [71.0], stamps(raw, ['x', 'y'])
print('ok')
