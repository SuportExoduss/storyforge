"""Confere que as marcações do atuacao.py não mudaram nenhuma palavra e escreve DIRECAO_DE_VOZ.md.

Uso: .venv\\Scripts\\python -I -X utf8 tools\\direcao.py projects\\<serie>\\<episodio>
"""
import importlib.util
import re
import sys
from pathlib import Path

ALLOWED = {'<short pause>', '<sigh>', '<chuckle>', '<laugh>', '<gasp>', '<breath>', '<groan>', '<whispers>'}


def load(folder, name):
    spec = importlib.util.spec_from_file_location(name, folder / f'{name}.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def words(text):
    return re.findall(r'\w+', re.sub(r'<[^>]*>', ' ', text.lower()))


folder = Path(sys.argv[1]).resolve()
script, acting = load(folder, 'script'), load(folder, 'atuacao')
out = [f'# Direção de voz · {script.TITLE}', '',
       'Gerado de `atuacao.py`; editar lá. Na coluna "Como vai para o Gemini", `<short pause>`, `<sigh>` etc. são '
       'comandos de atuação (não são lidos) e MAIÚSCULA é ênfase. Legendas continuam com o texto normal.', '',
       '## Elenco', '', '| Personagem | Voz (reserva) | Timbre no catálogo | Quem é | Como fala |', '|---|---|---|---|---|']
for who, (voice, backup, timbre, bio, manner, _) in acting.ELENCO.items():
    out.append(f'| **{who}** | `{voice[6:]}` (`{backup[6:]}`) | {timbre} | {bio} | {manner} |')
total = 0
for sid, title, _, _, _, falas, _ in script.SCENES:
    moment, lines = acting.ATUACAO[sid]
    assert len(lines) == len(falas), f'{sid}: {len(lines)} direções para {len(falas)} falas'
    out += ['', f'## {sid} · {title}', '', f'_{moment}_', '',
            '| Quem | Como vai para o Gemini | Sentimento | Entonação e ritmo |', '|---|---|---|---|']
    for (who, text, *_), (feeling, delivery, _, said) in zip(falas, lines):
        said = said or text
        assert who in acting.ELENCO, f'{sid}: {who} não está no ELENCO'
        assert words(said) == words(text), f'{sid}: as palavras mudaram em "{said}"'
        assert set(re.findall(r'<[^>]*>', said)) <= ALLOWED, f'{sid}: marcação desconhecida em "{said}"'
        out.append(f'| {who} | {said} | {feeling} | {delivery} |')
        total += 1
(folder / 'DIRECAO_DE_VOZ.md').write_text('\n'.join(out) + '\n', encoding='utf-8')
print(f'ok: {total} falas, {len(acting.ELENCO)} vozes')
if not any(cue[0] == '#pausa' for *_, effects in script.SCENES for cue in effects):
    print('AVISO: falta a pausa do canal (cena com o marcador #pausa; ver a skill criar-video).')
