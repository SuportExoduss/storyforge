"""Gera as falas do episódio no Chatterbox pt-BR (local), uma a uma, com cache. Rodar de novo só gera o que falta.

Uso:  .venv/Scripts/python -I -X utf8 tools/dub_chatterbox.py refs projects/<serie>/<episodio>/script.py
      .venv-voz/Scripts/python -I -X utf8 -u tools/dub_chatterbox.py falas projects/<serie>/<episodio>/script.py
As referências de timbre são as próprias vozes sintéticas do Kokoro (nenhuma pessoa real).
"""
import importlib.util
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))

import amostra_voz as av  # também fixa HF_HOME e TEMP dentro do D:
import build_audio as ba
import numpy as np
from scipy.io import wavfile


def episode(path):
    spec = importlib.util.spec_from_file_location('episode', path)
    ep = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(ep)
    ba.configure(ep)
    return ep


def refs(ep):
    from kokoro_onnx import Kokoro
    model = Kokoro(str(ROOT / 'assets/voices/kokoro-v1.0.onnx'), str(ROOT / 'assets/voices/voices-v1.0.bin'))
    for who in ep.VOICES:
        ba.chatterbox_ref(who).parent.mkdir(parents=True, exist_ok=True)
        av.save(ba.chatterbox_ref(who), ba.level(ba.synth_line(lambda: model, who, av.REFERENCE, ep.VOICES), -20))
        print(who, flush=True)


def falas(ep):
    import torch
    todo = []
    for sid, *_, lines, _effects in ep.SCENES:
        for i, (who, text, *_gap) in enumerate(lines):
            entry = ep.DIRECAO[sid][i]
            style = entry[0] if isinstance(entry, tuple) else entry
            if not ba.chatterbox_file(who, text, style).exists():
                todo.append((f'{sid} {i + 1}/{len(lines)}', who, text, style))
    print(f'{len(todo)} falas a gerar', flush=True)
    if not todo:
        return
    model = av.load_chatterbox()
    started, left, suspect = time.time(), sum(len(t[2]) for t in todo), []
    done = 0
    for n, (label, who, text, style) in enumerate(todo, 1):
        exaggeration, cfg = ba.chatterbox_params(style)
        expected = len(text) / 13.5 + 0.3
        best = None
        for seed in (1, 2, 3):  # duração muito fora do esperado = fala cortada ou com sobra; tenta outra semente
            torch.manual_seed(seed)
            wav = model.generate(ba.spoken(text), 'pt', audio_prompt_path=str(ba.chatterbox_ref(who)),
                                 exaggeration=exaggeration, cfg_weight=cfg)
            audio = wav.squeeze(0).numpy().astype(np.float64)
            env = ba.envelope(audio, model.sr // 100)
            voiced = np.nonzero(env > env.max() * ba.db(-38))[0]
            ratio = (voiced[-1] - voiced[0]) / 100 / expected
            if best is None or abs(np.log(ratio)) < abs(np.log(best[0])):
                best = (ratio, seed, audio)
            if 0.65 <= ratio <= 1.55:
                break
        ratio, seed, audio = best
        if not 0.65 <= ratio <= 1.55:
            suspect.append(f'{label} {who} (x{ratio:.2f}): {text}')
        out = ba.chatterbox_file(who, text, style)
        out.parent.mkdir(parents=True, exist_ok=True)
        part = out.with_suffix('.part')
        with open(part, 'wb') as f:
            wavfile.write(f, model.sr, (np.clip(audio, -1, 1) * 32767).astype(np.int16))
        part.replace(out)
        done += len(text)
        eta = (time.time() - started) / done * (left - done) / 60
        print(f'{n}/{len(todo)} {label} {who} {len(audio) / model.sr:.1f}s x{ratio:.2f} semente {seed} · faltam ~{eta:.0f} min', flush=True)
    print('duração suspeita:' if suspect else 'todas as durações dentro do esperado', *suspect, sep='\n  ')


if __name__ == '__main__':
    {'refs': refs, 'falas': falas}[sys.argv[1]](episode(sys.argv[2]))
