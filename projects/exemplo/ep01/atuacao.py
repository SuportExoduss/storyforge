"""Direção das vozes no Gemini: elenco e o jeito de dizer cada fala. É o que vai para o Gemini.
Gerar a folha para ler e aprovar: .venv\\Scripts\\python -I -X utf8 tools\\direcao.py projects\\exemplo\\ep01

ELENCO: quem -> (voz, reserva, como a voz é descrita no catálogo, quem é, como fala, direção fixa em inglês)
ATUACAO: cena -> (momento, [(sentimento, entonação, direção da fala em inglês, texto marcado ou None)])
  Marcações: <short pause>, <sigh>, <chuckle>, <laugh>, <gasp>, <breath>, <groan>, <whispers>; MAIÚSCULA = ênfase.
  Só mudam pontuação, marcações e maiúsculas: as palavras são sempre as do script.py.
"""

ELENCO = {
    'NARRADOR': ('pt-br-storyteller-5', 'pt-br-tutor-2', 'ouvir com --elenco',
                 'Conta a história para quem assiste.', 'Como um causo, com um sorriso. Nunca como locutor.',
                 'a playful storyteller talking to a friend'),
    'BIA': ('pt-br-training-2', 'pt-br-podcaster-4', 'ouvir com --elenco',
            'Dona da torradeira, prática e curiosa.', 'Rápida, direta, vai ficando empolgada.',
            'a quick, curious young woman'),
    'TECO': ('pt-br-training-9', 'pt-br-advisor-2', 'ouvir com --elenco',
             'Divide a casa com a Bia; faz o mínimo possível.', 'Preguiçoso e debochado, até se assustar.',
             'a lazy, sarcastic young man'),
}

GEMINI = {who: voice for who, (voice, *_) in ELENCO.items()}
ESTILO = {who: style for who, (*_, style) in ELENCO.items()}

ATUACAO = {
    'S01': ('Abrir com curiosidade e virar para o absurdo.', [
        ('graça contida', 'calmo, pausa antes da segunda frase', 'amused, a short pause before the second sentence',
         'A Bia só queria duas torradas. <short pause> A torradeira queria conversar.'),
        ('espanto', 'chama baixo e depois afirma devagar', 'stunned, calling someone, then slow and careful',
         'Teco, vem cá. <short pause> A minha torrada está ESCRITA.'),
    ]),
    'S02': ('Cartela.', [
        ('anúncio divertido', 'claro, sem pressa', 'cheerful title announcement', None),
    ]),
    'S03': ('Teco não leva a sério.', [
        ('preguiça', 'arrastado', 'sleepy and skeptical', None),
        ('urgência', 'lê o recado palavra por palavra', 'urgent, then reading a warning word by word', None),
        ('alívio debochado', 'baixo, satisfeito', 'smug and relieved', '<chuckle> Perfeito. Eu nem ia.'),
    ]),
    'S04': ('O recado fica pessoal.', [
        ('suspense cômico', 'baixo, pausa antes do nome', 'suspenseful, pausing before the name',
         'Aí pulou a segunda. E nela estava escrito: <short pause> principalmente o Teco.'),
        ('pânico', 'alto e agudo', 'panicking, loud', 'Por que principalmente EU?!'),
    ]),
    'S05': ('Falar com quem assiste.', [
        ('convite', 'direto e leve', 'warm, inviting the viewer to answer', None),
    ]),
}
