---
name: criar-video
description: Processo completo do estúdio StoryForge para criar séries e vídeos narrativos animados do começo ao fim (ideia, tema e direitos, bíblia da série, roteiro, direção de voz, dublagem, animação 2.5D, conferência, render e kit de publicação), com o mesmo estilo para todo o estúdio e identidade própria por série. Use sempre que alguém pedir para criar, continuar, corrigir ou publicar vídeo, episódio, série, roteiro, voz, dublagem, cena, personagem, miniatura ou legenda neste projeto, ou trouxer uma ideia solta, um jogo, anime, filme ou livro para virar vídeo, mesmo sem citar a skill ("faz o vídeo 2", "tive uma ideia maluca", "quero uma série sobre tal jogo", "gera as vozes", "prepara o kit do YouTube").
---

# Criar um vídeo no StoryForge

Várias pessoas criam com este molde, cada uma com a própria Claude. O que faz os vídeos parecerem do mesmo estúdio é este processo; o que faz cada série ser reconhecível é a identidade dela. Responda em pt-BR.

## Antes de começar

1. Descubra qual série e qual episódio. Ideia nova ou série nova → leia `CRIAR-SERIES.md` e faça com a pessoa o `SERIE.md` antes de escrever roteiro.
2. Leia `docs/ART_BIBLE.md`, `docs/LIMITES.md` e o `SERIE.md` e `identidade.ts` da série.
3. Use `projects/exemplo/` como modelo do formato de cada arquivo. É um vídeo completo de 32 segundos.
4. Computador sem o projeto instalado → `COMECAR.md`.

Faça o passo pedido. Antes de um passo extra (instalar algo, mexer no motor, gastar cota, enviar, publicar), pergunte.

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

O formato de `SCENES`, `TAILS` e efeitos está no docstring do exemplo. Comece com `VOZ = 'kokoro'` (voz local, de graça) para acertar texto e tempos.

- Estrutura que funcionou: gancho nos primeiros segundos, cartela da série, cenas curtas, pergunta a quem assiste no fim. 25 cenas e 94 falas deram 8:38.
- Trilhas: `comedia`, `tensao`, `misterio`, `melancolia`, `silencio`. Ambientes: `banco`, `rua`, `delegacia`, `noite`, `casa` ou `None`.
- Efeitos: `heartbeat stab whoosh chime thud pop steps steps_run click car_away keys metal door crank shot glass siren flashes creak sniff bark tear tick snore phone hangup paper knock cards clock`. Falta um? Ele se cria em `sfx()` no `build_audio.py` (arquivo do molde).
- `NARRADOR` não ganha eco de ambiente.
- Opcionais no `script.py`: `PRONUNCIA` (grafia para a voz local), `GANHO` (dB por personagem), `TELEFONE` (quem soa ao telefone), `SAIDA` (nome do MP4), `NOTA` (aviso no topo do roteiro).
- Sem palavrão e sem conteúdo sexual.

### 3. Direção de voz (`atuacao.py`)

Cada fala ganha sentimento, entonação e direção em inglês; as palavras não mudam, só pontuação, marcações (`<sigh>` etc.) e maiúsculas. Copie a estrutura do exemplo e gere a folha para a pessoa ler (o comando também confere as palavras):

```powershell
.venv\Scripts\python -I -X utf8 tools\direcao.py projects\<serie>\<ep>
```

Personagem que volta mantém a mesma voz: copie o `ELENCO` do episódio anterior. Deixe no `ELENCO` só quem fala neste episódio. Não repita a voz de narração de outra série. O catálogo está em `GET https://generativelanguage.googleapis.com/v1beta/voices` (chave no cabeçalho `x-goog-api-key`, nunca na URL).

### 4. Vozes ⏸

**Rascunho:** com `VOZ = 'kokoro'`, vá direto ao `build_audio.py`.

**Final no Gemini:** apague a linha `VOZ`. Cada pessoa usa a própria chave no `.env` da raiz (`GEMINI_API_KEY=...`). Nunca mostre, copie ou envie a chave. A cota é do projeto Gemini e pode ser dividida: diga quantos pedidos vai gastar antes de gerar (10 por dia no nível gratuito, 100 com faturamento no nível 1).

```powershell
.venv\Scripts\python -I -X utf8 tools\dub_gemini.py projects\<serie>\<ep>\script.py --elenco
```

Gera voz principal e reserva em `output\amostra-voz\elenco` (2 pedidos por personagem). Rode quando houver personagem sem voz aprovada; a pessoa ouve e escolhe. Depois, em ordem:

```powershell
.venv\Scripts\python -I -X utf8 tools\dub_gemini.py projects\<serie>\<ep>\script.py
```

```powershell
.venv\Scripts\python -I -X utf8 tools\dub_gemini.py projects\<serie>\<ep>\script.py --conferir
```

```powershell
.venv\Scripts\python -I -X utf8 tools\build_audio.py projects\<serie>\<ep>\script.py
```

```powershell
.venv\Scripts\python -I -X utf8 tools\check_audio.py projects\<serie>\<ep>
```

- O primeiro dubla juntando falas (poupa pedidos). Rode antes do `build_audio.py`, que pediria uma por uma o que faltar.
- `--conferir` transcreve as falas e aponta as que não batem; há alarme falso, então revise só as apontadas.
- Fala ruim: mude a direção ou a marcação dela e rode de novo; só ela é pedida.
- Esperado: perto de -15 LUFS e nenhuma amostra no teto.

### 5. Animação

- `elenco.ts`: personagens da série, montados com `clothes()` e os campos de `Character` (`engine/character/cast.ts`). Confira e mostre a folha:

```powershell
npx remotion still engine/index.ts elenco-<serie> output/elenco.png
```

- `scenes.tsx`: cada cena é uma função pura que devolve `{bg, cam, world, hud}`. Tudo depende só do número do quadro: use `random()` do Remotion, nunca `Math.random` ou relógio, senão o render retomado sai diferente.
- `const Actor = makeActor({NOME_NO_ROTEIRO: CAST.x})` (`engine/episode/Actor.tsx`, junto com `Dog` e `travel`); a boca acompanha a voz sozinha.
- Sobreposições comuns em `engine/episode/hud.tsx` (`NameTag`, `Label`, `Flash`); cenários e objetos em `engine/environment/`. O que for só da série fica na pasta dela.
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

Rode em segundo plano se o vídeo for longo (8:38 levaram 43 min num i5-8365U). Se parar, rode de novo que ele retoma. Mudou uma cena: apague `cache\parts\<SLUG>\<id>.mp4`. Mudou áudio ou tempos: `--force`. Saída: `output\<SLUG>.mp4` (ou o nome em `SAIDA`).

Confira o MP4 (duração igual à da linha do tempo, 1920×1080, 30 fps, H.264 + AAC 48 kHz):

```powershell
node node_modules\@remotion\cli\remotion-cli.js ffprobe output\<SLUG>.mp4
```

Só diga que está pronto o que foi renderizado e olhado, e diga o que não foi conferido (por exemplo, que ninguém ouviu o áudio).

Acelerar, só se a pessoa pedir (1,15x; depois divida por 1,15 os tempos das legendas e dos capítulos):

```powershell
node node_modules\@remotion\cli\remotion-cli.js ffmpeg -itsscale 0.8695652173913043 -i output\<SLUG>.mp4 -i output\<SLUG>.mp4 -map 0:v -map 1:a -r 30 -c:v libx264 -crf 19 -preset medium -pix_fmt yuv420p -af atempo=1.15 -c:a aac -b:a 192k -movflags +faststart output\<SLUG>-1.15x.mp4
```

### 7. Kit de publicação

`publicacao.md` no modelo do exemplo (título e alternativas, descrição com crédito à obra e ao autor quando houver, capítulos, aviso de que as vozes são geradas por computador). Monte `output\kit-<SLUG>\` com ele, o `.srt` e a miniatura, e olhe a miniatura:

```powershell
npx remotion still engine/index.ts <SLUG>-miniatura output/kit-<SLUG>/miniatura.jpg --image-format=jpeg --gl=angle
```

### 8. Assistir e publicar ⏸

Uma pessoa assiste inteiro. Publicar só com OK explícito; se o envio for por API, sempre como privado. Acesso às contas por convite com função, sem dividir senha. Vídeo vertical (Shorts e Reels) ainda não existe no motor: não prometa. Licenças em `docs/LICENCAS.md`.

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

Siga o `COMECAR.md` passo a passo, confirmando antes de cada instalação. A chave do Gemini quem coloca no `.env` é a pessoa. Cache e temporários ficam dentro da pasta do projeto.
