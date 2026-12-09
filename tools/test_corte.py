"""Confere o recorte dos lotes: .venv/Scripts/python -X utf8 tools/test_corte.py"""
import numpy as np

from dub_gemini import cut

rate = 24000
tone = lambda s: np.sin(2 * np.pi * 200 * np.arange(int(rate * s)) / rate)
quiet = lambda s: np.zeros(int(rate * s))
# fala 1 (2 s, com pausa interna de 0,9 s), pausa de corte, fala 2 (1 s), pausa de corte, fala 3 (3 s)
audio = np.concatenate([tone(1), quiet(0.9), tone(1), quiet(1.4), tone(1), quiet(1.3), tone(3)])
spans, gaps = cut(audio, rate, ['a' * 45, 'b' * 15, 'c' * 45])
want = [(0, 2.9), (4.3, 5.3), (6.6, 9.6)]
assert all(abs(a - x) < 0.05 and abs(b - y) < 0.05 for (a, b), (x, y) in zip(spans, want)), spans
print('ok')
