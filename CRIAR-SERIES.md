# Criar uma série

De onde tirar a ideia, o que o motor consegue mostrar e o que juntar antes de produzir. Serve para você e para a sua Claude.

## 1. De onde partir

Todas as formas abaixo usam o mesmo processo (skill `criar-video`). O que muda é o cuidado com direitos.

| Ponto de partida | Exemplo de pedido | Cuidado |
|---|---|---|
| Ideia mirabolante | "Uma torradeira que imprime recados do futuro" | Nenhum de direitos. É o caminho mais livre. |
| "E se..." | "E se a sua geladeira fizesse terapia?" | O mesmo. |
| Inspirada num gênero ou clima | "Um mistério no estilo de detetive antigo" | Use o gênero, não os personagens, nomes ou desenhos de alguém. |
| A partir de um jogo | "A teoria sobre o vilão de tal jogo", "como seria o NPC de folga" | Teoria, análise, curiosidade ou paródia. Veja as regras da desenvolvedora para vídeos de fãs. |
| A partir de um anime | "Resumo comentado do começo da saga", "paródia do torneio" | Comente com as suas palavras. Sem cenas, músicas, vozes ou desenhos originais. |
| A partir de um filme ou série | "Por que o final divide opiniões" | O mesmo. |
| A partir de um livro | "Resumo comentado dos três primeiros capítulos" | Trecho, nunca o livro inteiro. Sem copiar texto nem diálogos. |
| Domínio público ou lenda | "O Saci hoje em dia", um conto antigo | A obra antiga é livre; tradução e adaptação recentes não. |

### Partindo de uma ideia mirabolante

Peça à Claude para transformar a frase solta em: quem quer o quê, o que atrapalha, a regra estranha deste mundo, três episódios possíveis e a pergunta que prende quem assiste. Se não saírem três episódios, ainda não é série.

### Partindo de uma obra dos outros

Diga à Claude qual é a obra e **qual trecho ou assunto**. O que entra no vídeo precisa ser seu: a explicação, a piada, a opinião, a teoria. A Claude não deve inventar fatos sobre a obra: o que não for conferido fica "pendente".

## 2. Direitos, em resumo (Brasil)

Isto é um guia, não é parecer jurídico. Com dinheiro envolvido ou dúvida séria, fale com um advogado.

Pela [Lei 9.610/98](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm):

- **Ideias não são protegidas** (art. 8º). A forma como alguém as escreveu, desenhou ou gravou é.
- **Adaptar, transformar ou reproduzir uma obra, mesmo em parte, depende de autorização** (art. 29). Isso inclui "episódio novo" com personagens oficiais.
- **Citar trechos** para estudo ou crítica é permitido, na medida justa e com autor e origem (art. 46).
- **Paródia e paráfrase são livres** se não forem reprodução da obra nem a desprestigiarem (art. 47).
- A proteção patrimonial dura **70 anos** após a morte do autor, contados do 1º de janeiro seguinte (art. 41).

Marcas, logotipos e música têm regras próprias: não use sem licença.

### Regras do YouTube que mudam o que vale a pena fazer

- Conteúdo repetitivo, feito em massa ou reaproveitado sem transformação [não é monetizado](https://support.google.com/youtube/answer/1311392). Cada vídeo precisa de história e ponto de vista próprios.
- A [declaração de conteúdo alterado ou sintético](https://support.google.com/youtube/answer/14328491) vale para o que parece real. Animação claramente irreal não precisa; nada de fazer pessoa real "dizer" algo.
- No estúdio, a descrição sempre avisa que as vozes são geradas por computador.

## 3. O que o motor já mostra

Confira a ideia contra isto **antes** do roteiro.

| Tem | Detalhe |
|---|---|
| Pessoas | Mesmo corpo; mudam altura, pele, cabelo, roupa, boné, bigode e barriga |
| Um cachorro | Deitado, sentado, andando |
| Expressões | neutro, feliz, triste, raiva, medo, surpresa, cansado, pensativo |
| Poses | parado, sentado, deitado, mirando, mãos ao alto, empurrando, correndo, ao telefone, segurando, busto |
| Objetos na mão | arma, sacola, carta, telefone, papel, chaves, microfone, caneca, cobertor |
| Cenários | rua com chuva, banco (dentro e fora), delegacia, frente de casa, sala, cozinha, mesa de jogo, três casas, vizinhança |
| Objetos | carros, parquímetro, caixa de correio, placas, plantas, blocos e cilindros para montar o resto |
| Som | cinco trilhas, cinco ambientes e uns trinta efeitos, todos sintetizados aqui |

**Ainda não tem:** monstros, robôs, animais além do cachorro, personagens de frente ou de costas, luta coreografada, vídeo vertical (Shorts e Reels). Quase tudo pode ser desenhado em código, mas é trabalho a mais: peça à Claude uma estimativa e um quadro de teste antes de escrever uma série que dependa disso.

## 4. O que juntar para uma série completa

Faça nesta ordem. Cada item termina com algo que você aprova.

1. **Bíblia da série** (`projects/<serie>/SERIE.md`): copie a de [`projects/exemplo`](projects/exemplo/SERIE.md) e preencha.
2. **Direitos**: de onde vem cada coisa e o que pode usar.
3. **Identidade** (`identidade.ts`): nome (procure se já existe canal igual), cor, abertura, fechamento e jeito da miniatura.
4. **Elenco** (`elenco.ts`): desenhe e aprove a folha de personagens.
5. **Vozes**: ouça a principal e a reserva de cada um e escolha. A voz fica a mesma nos próximos episódios.
6. **Cenários**: o que já existe e o que precisa ser criado.
7. **Temporada**: lista de episódios, cada um com gancho e final. Detalhe um de cada vez.
8. **Piloto**: produza um episódio curto (1 a 2 minutos), publique como privado, assista e ajuste antes dos longos.

## 5. Quanto custa um episódio

Medidas do primeiro vídeo do estúdio: 25 cenas, 94 falas, **8:38**.

- **Render:** 43 minutos num notebook com i5 de 8ª geração (cerca de 5 minutos por minuto de vídeo).
- **Voz:** o Gemini dá 10 pedidos de voz por dia no nível gratuito e 100 com faturamento no primeiro nível. `dub_gemini.py` junta as falas de cada personagem para gastar poucos; testar vozes gasta 2 por personagem.
- **Rascunho de graça:** com `VOZ = 'kokoro'` a voz é local e sem limite. Acerte texto e tempos assim e só depois duble no Gemini.
- **Seu tempo:** aprovar roteiro, ouvir as vozes e assistir ao vídeo inteiro. Não pule.
