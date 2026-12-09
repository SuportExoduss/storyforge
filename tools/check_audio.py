"""Mede a mixagem final: loudness por cena, picos momentâneos e saltos de volume.

Uso: .venv\\Scripts\\python -I -X utf8 tools\\check_audio.py projects\\<serie>\\<episodio>
"""
import json
import re
import sys
from pathlib import Path

import numpy as np
import pyloudnorm
from scipy.io import wavfile

folder = Path(sys.argv[1]).resolve()
root = Path(__file__).resolve().parent.parent
slug = re.search(r"^SLUG = '([^']+)'", (folder / 'script.py').read_text(encoding='utf-8'), re.M)[1]
rate, data = wavfile.read(root / 'public' / 'audio' / f'{slug}.wav')
x = data.astype(np.float64) / 32768
timeline = json.loads((folder / 'timeline.json').read_text(encoding='utf-8'))
fps = timeline['fps']
meter = pyloudnorm.Meter(rate)
momentary = pyloudnorm.Meter(rate, block_size=0.4)

print('cena      LUFS   máx 0,4 s (em)')
for sc in timeline['scenes']:
    a, b = sc['from'] * rate // fps, (sc['from'] + sc['duration']) * rate // fps
    part = x[a:b]
    hop, win = rate // 10, int(rate * 0.4)
    loud = [(momentary.integrated_loudness(part[i:i + win + 1]), i / rate) for i in range(0, len(part) - win - 1, hop)]
    top, at = max(loud)
    print(f"{sc['id']}  {meter.integrated_loudness(part):6.1f}  {top:6.1f} ({at:4.1f}s)")

print(f'\ntotal {meter.integrated_loudness(x):.1f} LUFS · amostras no teto: {(np.abs(x) > 0.99).sum()} · duração {len(x) / rate:.1f}s')
