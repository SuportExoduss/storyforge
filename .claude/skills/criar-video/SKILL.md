---
name: criar-video
description: Processo completo do estúdio StoryForge para criar séries e vídeos narrativos animados do começo ao fim (ideia, tema e direitos, bíblia da série, roteiro, direção de voz, dublagem, animação 2.5D, conferência, render e kit de publicação), com o mesmo estilo para todo o estúdio e identidade própria por série. Use sempre que alguém pedir para criar, continuar, corrigir ou publicar vídeo, episódio, série, roteiro, voz, dublagem, cena, personagem, miniatura, legenda ou postagem neste projeto (publicar no YouTube, Facebook ou Instagram, conectar as redes, legendas e engajamento), ou trouxer uma ideia solta, um jogo, anime, filme ou livro para virar vídeo, mesmo sem citar a skill ("faz o vídeo 2", "tive uma ideia maluca", "quero uma série sobre tal jogo", "gera as vozes", "prepara o kit do YouTube", "posta nas redes", "sobe o episódio no Instagram").
---

# Criar um vídeo no StoryForge

Várias pessoas criam com este molde, cada uma com a própria Claude. O que faz os vídeos parecerem do mesmo estúdio é este processo; o que faz cada série ser reconhecível é a identidade dela. Responda em pt-BR.

## Antes de começar

1. Descubra qual série e qual episódio. Ideia nova ou série nova → leia `CRIAR-SERIES.md` e faça com a pessoa o `SERIE.md` antes de escrever roteiro.
2. Leia `docs/ART_BIBLE.md`, `docs/LIMITES.md` e o `SERIE.md` e `identidade.ts` da série.
3. Use `projects/exemplo/` como modelo do formato de cada arquivo. É um vídeo completo de 32 segundos.
4. Computador sem o projeto instalado → `COMECAR.md`.

Faça o passo pedido. Antes de um passo extra (instalar algo, mexer no motor, gastar cota, enviar, publicar), pergunte.

## Padrão de produção (toda série)

Cada coisa é feita **uma vez, já no formato final**:

- **Velocidade 1,15x nasce no áudio** (`build_audio.py`). Nunca acelere um MP4 pronto nem crie arquivo "1.15x".
- **Voz final direto no Gemini.** Sem rascunho com outra voz e sem áudio provisório para trocar depois; a animação só começa com o áudio montado.
- **Resolva antes do que custa caro:** texto e pausas antes da voz, quadros antes do render.
- **Reaproveite** cenários, personagens e cartões que a série já tem.
- **Pausa do canal em todo vídeo** (passo 2).
- **Um render por vez** no computador; conversas paralelas dividem processador e cota de voz. Trabalho longo (voz, render): notebook na tomada e sem suspender.
- **Uma conversa por episódio:** conversa longa gasta muito. O que precisa durar vai para os arquivos da série e para `docs/PROGRESS.md` (uma linha por marco); o que foi e o que não foi conferido, para `docs/TEST_REPORT.md`.
- **Até o fim:** se a pessoa mandar seguir até terminar, os ⏸ de roteiro e voz não param o trabalho. Publicar, apagar, gastar além do combinado e enviar ao GitHub sempre perguntam.

## Igual no estúdio × de cada série

| Igual para todos | De cada série |
|---|---|
| Traço, paleta e cenários (`ART_BIBLE.md`; só muda com aprovação) | Nome, selo e cor de destaque (`identidade.ts`) |
| Motor e ordem dos passos | Elenco (`elenco.ts`) e cor do nome na legenda |
| Som final perto de -15 LUFS; efeitos e trilhas sintetizados aqui | Voz de quem narra e das personagens (`atuacao.py`) |
| Regras de texto e direitos; conferências | Abertura, fechamento e miniatura |

## Pastas e nomes

```
projects/<serie>/SERIE.md · identidade.ts · elenco.ts
projects/<serie>/<ep>/   script.py · atuacao.py · scenes.tsx · Video.tsx · Thumbnail.tsx
                         episodio.ts · publicacao.md · componentes só deste episódio
                         gerados, não editar: timeline.json · <SLUG>.srt · ROTEIRO.md · DIRECAO_DE_VOZ.md
```

- Pastas de série e `SLUG`: só letras, números e hífen. `SLUG` (no `script.py`) é `<serie>-<NN>` e único: nomeia o áudio, a composição e os pedaços de render.
- O motor acha sozinho `episodio.ts` e `elenco.ts`. Não edite `engine/Root.tsx` para criar vídeo.
- Ids de cena: `E02-S01`, `E02-S02`...
- Nome do episódio (posição + título): `TITLE` = `<Série> · Episódio N: <título>` e `SAIDA` = `Episodio NN - <Série> - <título>` (sem acento no arquivo). O MP4 é `<SAIDA>.mp4`. Nunca "Episódio N de M": o total da série ainda não é fixo.

## Os passos

⏸ = pare e espere a pessoa decidir.

### 1. Ideia, tema e direitos ⏸

Siga `CRIAR-SERIES.md`: de onde parte a ideia, se o motor consegue mostrar e o que pode usar.

Para obra de terceiros (jogo, anime, filme, livro, música):
- comentário, análise, teoria, paródia ou resumo de um trecho, com palavras próprias; adaptar ou recontar a obra inteira exige autorização;
- sem imagens, músicas, vozes, logotipos, diálogos ou textos copiados;
- não invente fatos: o que não foi conferido fica "pendente";
- não abra arquivo com proteção (DRM) nem salve texto da obra no projeto.

Anote a situação dos direitos no `SERIE.md` e no `publicacao.md`.

### 2. Roteiro ⏸ (`script.py`)

O formato de `SCENES`, `TAILS` e efeitos está no docstring do exemplo. O texto aprovado vai direto para a voz: mudar depois gasta pedido.

- Estrutura que funcionou: gancho nos primeiros segundos, cartela da série, cenas curtas, pergunta a quem assiste no fim. 116 falas deram perto de 12 min.
- Retenção e clareza: quem fala, quem entrou, onde e quando sempre claros (carimbo de lugar e dia a cada salto); um plano novo por frase; nada que confunda. Método em `docs/NARRATIVA.md` (se houver) e `docs/REDES.md`.
- Narrador em "você", no presente: quem assiste é o protagonista, e as falas dele saem na legenda como VOCÊ. Série que quiser outra voz registra no `SERIE.md`.
- Curiosidade em cartão "NA VIDA REAL": fato conferido, com a fonte no `publicacao.md`, informação bastante para prender e respiro de 1,2 s na saída.
- Violência e abuso ficam fora de quadro, sem sangue. Tema sensível leva aviso e telefone de ajuda na descrição (Disque 100, 180, SAMU 192).
- O 3º valor de uma fala é a pausa **antes** dela. O respiro depois de uma curiosidade vai na fala seguinte (ou em `TAILS`, se ela fecha a cena): confira antes de dublar.
- Os tempos do `script.py` são os de uma leitura normal; o motor entrega tudo 1,15x mais rápido (`RITMO` no `script.py` muda um episódio).
- Trilhas: `comedia`, `tensao`, `misterio`, `melancolia`, `silencio`. Ambientes: `banco`, `rua`, `delegacia`, `noite`, `casa`, `enchente`, `calor`, `abrigo` ou `None`.
- Efeitos: `heartbeat stab whoosh chime thud pop steps steps_run click car_away keys metal door crank shot glass siren flashes creak sniff bark tear tick snore phone hangup paper knock cards clock buzina raspao agua puxao andante rosnado lanterna_afunda batida_porta goteira pano motor_barco radio`. Falta um? Ele se cria em `sfx()` no `build_audio.py` (arquivo do molde).
- `NARRADOR` não ganha eco de ambiente.
- Opcionais no `script.py`: `PRONUNCIA` (grafia para a voz local), `GANHO` (dB por personagem), `TELEFONE` (quem soa ao telefone), `SAIDA` (nome do MP4), `NOTA` (aviso no topo do roteiro).
- Sem palavrão e sem conteúdo sexual.

#### Pausa do canal (obrigatória em todo vídeo)

Uma vez por vídeo, o vídeo "pausa" e o narrador pede, com gentileza, inscrição, like e uma palavra no comentário.

- **Onde:** perto da metade, logo depois de uma história fechada e antes de abrir a próxima. Nunca no meio de suspense, entre pergunta e resposta, nos primeiros 2 minutos ou colada no final.
- **Palavra:** uma por vídeo, ligada ao episódio (ex.: SORVETE). Vai na fala, na tela, na descrição e no comentário fixado.
- **Texto-base** (ajuste ao tom da série; a frase dos canais grandes só enquanto for verdade):
  1. "Pausa rapidinha, e prometo ser breve. Se você está gostando, se inscreve no canal e deixa o seu like, pra gente continuar essas aventuras."
  2. "Tem canal grande postando os nossos vídeos. Com essa ajuda aqui, a nossa equipe inteira fica muito feliz."
  3. "E pra gente saber que você está acompanhando, comenta aí a palavra: <PALAVRA>."
  4. "Pronto. Soltando o play."
- **Cena** no `script.py`, entre as duas histórias, com id da anterior + `P` (`E04-S16P`), título `Pausa do canal`, trilha `silencio`, ambiente `None`, 1,2 s antes da 1ª fala e estes marcadores:
  `[('#pausa', 'start', 0.0, 0), ('click', 'start', 0.2, -6), ('#comente', 2, 0.0, 0), ('#play', 3, 0.0, 0), ('click', 3, ('$', 0.1), -6)]`
- **Tela:** pronta no motor; no vídeo do episódio, `scenes={comPausa(timeline, SCENES, '<PALAVRA>', IDENTIDADE.destaque)}` (`engine/episode/pausa.tsx`) e o id da pausa em `noBadge`. A cena anterior aparece congelada atrás.
- O `direcao.py` avisa se o roteiro estiver sem a pausa.

### 3. Direção de voz (`atuacao.py`)

Cada fala ganha sentimento, entonação e direção em inglês; as palavras não mudam, só pontuação, marcações (`<sigh>` etc.) e maiúsculas. Copie a estrutura do exemplo e gere a folha para a pessoa ler (o comando também confere as palavras):

```powershell
.venv\Scripts\python -I -X utf8 tools\direcao.py projects\<serie>\<ep>
```

Personagem que volta mantém a mesma voz: copie o `ELENCO` do episódio anterior. Deixe no `ELENCO` só quem fala neste episódio. Não repita a voz de narração de outra série. O catálogo está em `GET https://generativelanguage.googleapis.com/v1beta/voices` (chave no cabeçalho `x-goog-api-key`, nunca na URL).

### 4. Vozes ⏸

Direto no Gemini: o `script.py` não leva linha `VOZ` (`'kokoro'` fica para o exemplo e para quem não tem chave). Cada pessoa usa a própria chave no `.env` da raiz (`GEMINI_API_KEY=...`). Nunca mostre, copie ou envie a chave. A cota é do projeto Gemini e pode ser dividida (10 pedidos por dia no nível gratuito, 100 com faturamento no nível 1; ajuste `TTS_POR_DIA` no `build_audio.py`).

```powershell
.venv\Scripts\python -I -X utf8 tools\dub_gemini.py projects\<serie>\<ep>\script.py --elenco
```

Gera voz principal e reserva em `output\amostra-voz\elenco` (2 pedidos por personagem). Rode quando houver personagem sem voz aprovada; a pessoa ouve e escolhe. Depois, em ordem:

```powershell
.venv\Scripts\python -I -X utf8 tools\dub_gemini.py projects\<serie>\<ep>\script.py --plano
```

Diz quantos pedidos vai gastar e quantos já foram usados hoje. Avise a pessoa e grave:

```powershell
.venv\Scripts\python -I -X utf8 tools\dub_gemini.py projects\<serie>\<ep>\script.py
```

```powershell
.venv\Scripts\python -I -X utf8 tools\build_audio.py projects\<serie>\<ep>\script.py
```

```powershell
.venv\Scripts\python -I -X utf8 tools\check_audio.py projects\<serie>\<ep>
```

- O `dub_gemini.py` junta falas (poupa pedidos) e já confere o que gravou; cada fala apontada foi ouvida separada, então leia e corrija só ela.
- Se não couber na cota do dia, nada é pedido: espere virar (05:00 de Brasília). O `build_audio.py` para se faltar fala.
- Fala ruim: mude a direção ou a marcação dela e rode de novo; só ela é pedida. Reconferir à mão: `--conferir E02-S05.3`.
- Esperado: perto de -15 LUFS e nenhuma amostra no teto.

### 5. Animação

- `elenco.ts`: personagens da série, montados com `clothes()` e os campos de `Character` (`engine/character/cast.ts`). Confira e mostre a folha:

```powershell
npx remotion still engine/index.ts elenco-<serie> output/elenco.png
```

- `scenes.tsx`: cada cena é uma função pura que devolve `{bg, cam, world, hud}`. Tudo depende só do número do quadro: use `random()` do Remotion, nunca `Math.random` ou relógio, senão o render retomado sai diferente.
- `const Actor = makeActor({NOME_NO_ROTEIRO: CAST.x})` (`engine/episode/Actor.tsx`, junto com `Dog` e `travel`); a boca acompanha a voz sozinha.
- Sobreposições comuns em `engine/episode/hud.tsx` (`NameTag`, `Label`, `Flash`); cenários e objetos em `engine/environment/`. O que for só da série fica na pasta dela.
- Antes de desenhar, veja o que os episódios anteriores já têm (`sets.tsx`, `cartoes.tsx`, `hud.tsx`, `Actor.tsx`) e **importe**; não copie. O que servir a vários vai para `projects/<serie>/`.
- `Video.tsx` e `Thumbnail.tsx`: copie do exemplo e troque `audio="audio/<SLUG>.wav"`, selo e miniatura.
- `episodio.ts`: `export const episode: Episode_ = {id: SLUG, video, timeline, thumb}`. Crie só depois do `build_audio.py`, que gera o `timeline.json`.

```powershell
npm run validate
```

```powershell
npm test
```

### 6. Conferência e render

```powershell
node tools\stills.mjs projects\<serie>\<ep>
```

Olhe quadros de todas as cenas (`.\tools\sheet.ps1 -Dir output\stills\<SLUG> -Out "$PWD\cache\folha.jpeg"` junta numa imagem): enquadramento, personagem cortado, texto estourando, legenda sobre rosto. Os quadros são do meio de cada fala; o que aparece em outro instante, peça com `<cena>@<quadro>`. Corrija antes de renderizar.

```powershell
node tools\render.mjs projects\<serie>\<ep>
```

Rode em segundo plano se o vídeo for longo (cerca de 5 min de render por minuto de vídeo num i5-8365U). Se parar, rode de novo que ele retoma. Mudou áudio ou tempos: os pedaços velhos são apagados sozinhos. Mudou só o desenho de uma cena: apague `cache\parts\<SLUG>\<id>.mp4`. No fim ele confere o MP4 (1920×1080, áudio, duração da linha do tempo) e falha se não bater. Saída: `output\<SAIDA>.mp4`.

Só diga que está pronto o que foi renderizado e olhado, e diga o que não foi conferido (por exemplo, que ninguém ouviu o áudio).

Episódio feito antes de 2026-12-10 tem a linha do tempo em 1x: para renderizar de novo, rode o `build_audio.py` (sai em 1,15x, sem gastar cota) e olhe os quadros.

### 7. Entrega e kit de publicação

`publicacao.md` no modelo do exemplo (título e alternativas; descrição com crédito à obra e ao autor quando houver, a não ser que o `SERIE.md` registre outra decisão, que não afasta o direito autoral; pedido de inscrição com a palavra do vídeo; aviso de que as vozes são geradas por computador; `## Comentário para fixar` com a palavra e a pergunta) e as seções `## Legenda Instagram`, `## Legenda Facebook` e `## Tags`, cada legenda levando às outras duas redes (modelo e regras em `docs/REDES.md`). Cada capítulo é uma linha `{E02-S05} Nome`: o horário sai sozinho (primeiro em 0:00, cada um com 10 s ou mais). Depois, um comando:

```powershell
node tools\entregar.mjs projects\<serie>\<ep> "<pasta do canal>"
```

Ele move o MP4 para `<canal>\SERIES\<SÉRIE>\EPISODIOS PRONTOS\Episodio NN - <título>\`, monta ali o `Kit de publicacao` (publicação, `legendas-pt-BR.srt`, `miniatura.jpg`) e copia roteiro e direção para `<canal>\ROTEIROS E IDEALIZAÇÃO DE CADA SERIE\`. Olhe a miniatura.

### 8. Assistir e publicar ⏸

Uma pessoa assiste inteiro. `node tools\publicar.mjs enviar "<pasta do episódio pronto>"` sobe no YouTube como privado. Só com OK explícito: `publicar` (YouTube público, página do Facebook e Reel no Instagram). Conexão das contas, legendas e método de engajamento em `docs/REDES.md`. Acesso às contas por convite com função, sem dividir senha. Vídeo vertical (Shorts e Reels) ainda não existe no motor: não prometa. Licenças em `docs/LICENCAS.md`.

## Repositórios: molde público, séries privadas

- `origin` = repositório **privado** da pessoa, com as séries dela. É para onde vai o trabalho do dia a dia.
- `molde` = `SuportExoduss/storyforge`, **público**. Dele vêm as atualizações: `git pull molde main`.
- Nunca envie ao molde série, chave, dado pessoal ou material de terceiros.
- Antes de qualquer envio, confira `git remote -v`: o destino de uma série nunca é o molde.

**Mandar uma melhoria do motor para o molde** (só quando a pessoa pedir): faça um commit só com os arquivos do molde (`engine/`, `tools/`, `docs/`, skill, tutoriais) e depois:

```powershell
git fetch molde
```

```powershell
git worktree add cache\molde-pr -b melhoria molde/main
```

```powershell
git -C cache\molde-pr cherry-pick <commit>
```

Confira o que vai (`git -C cache\molde-pr show --stat`): nenhum arquivo de série. Mostre à pessoa e, com o OK, envie pelo endereço completo e abra o pull request:

```powershell
git -C cache\molde-pr push https://github.com/SuportExoduss/storyforge.git melhoria
```

```powershell
gh pr create --repo SuportExoduss/storyforge --head melhoria --base main --fill
```

```powershell
git worktree remove cache\molde-pr
```

Sem convite para o molde, faça o mesmo a partir de um fork (`gh repo fork SuportExoduss/storyforge`).

## Primeira vez neste computador

Siga o `COMECAR.md` passo a passo, confirmando antes de cada instalação. A chave do Gemini e as chaves das redes (`docs/REDES.md`, seção 1) quem coloca no `.env` é a pessoa; nunca peça nem mostre no chat. Cache e temporários ficam dentro da pasta do projeto.
