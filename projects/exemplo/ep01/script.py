"""Torrada do Futuro, vídeo 1: o vídeo de exemplo do molde. História inventada. Fonte única do episódio.

tools/build_audio.py lê este arquivo e gera voz, efeitos, mixagem, linha do tempo, legendas e o roteiro.

Cena: (id, título, trilha, ambiente sonoro, visual, falas, efeitos)
Fala: (quem, texto) ou (quem, texto, pausa_antes_em_segundos)
Efeito: (nome, âncora, deslocamento, ganho_dB) - âncora = índice da fala, 'start' ou 'end'
  deslocamento = segundos, 'palavra' da fala, ('palavra', ajuste_s) ou ('$', ajuste_s) = fim da fala
  nome começando com '#' = só um marcador de tempo para a imagem, sem som
"""

TITLE = 'Torrada do Futuro #1: Não saia de casa'
SLUG = 'exemplo-01'  # único no estúdio: nome do áudio, das legendas e da composição

# VOZ = 'kokoro' usa a voz local e de graça, boa para rascunho. Apague a linha para dublar com o Gemini (atuacao.py).
VOZ = 'kokoro'
VOICES = {  # só do Kokoro: (mistura de vozes, tom, velocidade)
    'NARRADOR': ({'pm_alex': 1.0}, 0.97, 1.02),
    'BIA': ({'pf_dora': 1.0}, 1.04, 1.06),
    'TECO': ({'pm_santa': 0.5, 'am_puck': 0.5}, 1.06, 1.04),
}

# Opcionais: PRONUNCIA (grafia para a voz local), GANHO (dB por personagem), TELEFONE (quem soa ao telefone).
PRONUNCIA = {'Teco': 'Téco'}

TAILS = {'S02': 1.2, 'S04': 1.0, 'S05': 1.8}  # silêncio depois da última fala; o padrão é 0.7

SCENES = [
    ('S01', 'Gancho na cozinha', 'misterio', 'casa',
     'Cozinha de manhã. Bia olha para a torradeira; a torrada salta.',
     [('NARRADOR', 'A Bia só queria duas torradas. A torradeira queria conversar.', 0.6),
      ('BIA', 'Teco, vem cá. A minha torrada está escrita.', 0.9)],
     [('pop', 1, -0.5, -4), ('chime', 1, 'escrita', -10)]),

    ('S02', 'Abertura da série', 'comedia', None,
     'Cartela com o nome da série e a torrada saltando.',
     [('NARRADOR', 'Torrada do Futuro. Episódio um.', 0.4)],
     [('whoosh', 'start', 0.1, -6), ('pop', 'start', 0.45, -6)]),

    ('S03', 'O aviso', 'comedia', 'casa',
     'Teco chega andando. Bia mostra o aviso na torrada.',
     [('TECO', 'Escrita como?', 1.2),
      ('BIA', 'Escrita! Olha: não saia de casa hoje.'),
      ('TECO', 'Perfeito. Eu nem ia.', 0.5)],
     [('steps', 'start', 0.1, -9)]),

    ('S04', 'A segunda torrada', 'tensao', 'casa',
     'Close na torradeira. A segunda torrada salta com outro recado.',
     [('NARRADOR', 'Aí pulou a segunda. E nela estava escrito: principalmente o Teco.', 0.7),
      ('TECO', 'Por que principalmente eu?!', 0.6)],
     [('pop', 0, -0.1, -4), ('stab', 0, 'principalmente', -9)]),

    ('S05', 'Pergunta', 'misterio', 'casa',
     'Os dois olham a torradeira. Pergunta na tela.',
     [('NARRADOR', 'E você? O que perguntaria para uma torradeira que sabe o futuro?', 0.5)],
     [('whoosh', 'start', 0.1, -9)]),
]
