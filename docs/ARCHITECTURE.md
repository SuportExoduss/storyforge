# Arquitetura

```
engine/                do molde: vale para todas as séries
  index.ts, Root.tsx   acha sozinho os episodio.ts e elenco.ts de projects/
  palette.ts           cores oficiais
  character/           pose · expressions · cast (tipos) · drawCharacter · drawDog · CharacterSprite
  environment/         Street · sets (cenários) · props (objetos) · textures
  episode/             Episode (toca a linha do tempo) · Actor (elenco em cena) · hud (sobreposições comuns)
  scenes/              TestScene · folhas de personagem
projects/<serie>/      de cada série
  SERIE.md · identidade.ts · elenco.ts
  <ep>/                script.py · atuacao.py · scenes.tsx · Video.tsx · Thumbnail.tsx · episodio.ts
                       gerados: timeline.json · <SLUG>.srt · ROTEIRO.md · DIRECAO_DE_VOZ.md
tools/                 build_audio · direcao · dub_gemini · dub_chatterbox · check_audio · stills · render · sheet · testes
tests/
.claude/skills/criar-video/   o processo, para as Claudes
```

Fluxo do episódio: `script.py` → `build_audio.py` (voz, efeitos, mixagem, tempos, boca por quadro) → `timeline.json` + `public/audio/<SLUG>.wav` → `Episode.tsx` desenha cada quadro → `render.mjs` renderiza cena por cena (retoma se parar), junta e coloca o áudio.

Quadro: número → cena → função pura que devolve câmera, mundo 3D e sobreposições. Personagens são canvas 2D como textura num plano da cena Three.js. Nenhum LLM na renderização.

Voz, em ordem de preferência: `VOZ = 'chatterbox'` (local, gerar antes com `dub_chatterbox.py` num ambiente `.venv-voz`); `VOZ = 'kokoro'` (local, de graça); sem `VOZ`, Gemini se houver `atuacao.py`, senão Kokoro.
