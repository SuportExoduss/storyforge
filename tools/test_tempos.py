"""Confere o ajuste de tempo por palavra: .venv/Scripts/python -X utf8 tools/test_tempos.py"""
import numpy as np

import build_audio as ba

tone = np.sin(2 * np.pi * 200 * np.arange(ba.SR) / ba.SR)
audio = np.concatenate([tone, np.zeros(ba.SR // 2), tone])  # frase de 1 s, pausa de 0,5 s, frase de 1 s
text = 'Primeira frase. Segunda frase aqui.'
assert abs(ba.word_time(audio, text, 'Segunda') - 1.5) < 0.05, 'começo de frase deve cair no fim da pausa'
assert 2.2 < ba.word_time(audio, text, 'aqui') <= 2.5, 'meio de frase parte do começo dela'
assert abs(len(ba.tempo(audio, 1.15)) / len(audio) - 1 / 1.15) < 0.02, 'a fala sai 1,15x mais rápida'
print('ok')
