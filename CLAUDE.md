# StoryForge Studio

Motor de vídeos narrativos 2.5D (Remotion + Three.js, personagens 2D). Responder em pt-BR.

Para criar, continuar, corrigir ou publicar vídeo ou série, usar a skill `criar-video`. Computador novo: `COMECAR.md`.

## Regras permanentes
- Hardware de referência: i5-8365U, 32 GB, UHD 620; sem CUDA. Serviço pago só o combinado: API do Gemini para as vozes.
- Nada de cache ou temporário fora da pasta do projeto.
- Determinismo: a animação depende só do número do quadro (`random()` do Remotion, nunca `Math.random` ou relógio).
- Estilo: seguir `docs/ART_BIBLE.md`; não mudar sem aprovação.
- Obra de terceiros: sem adaptação integral nem reprodução de texto, imagem ou som sem autorização; fato não conferido fica "pendente". Ver `CRIAR-SERIES.md`.
- O molde (`SuportExoduss/storyforge`) é público; série mora em repositório privado. Nunca enviar ao molde série, chave ou dado pessoal.
- Antes de um passo extra (instalar, gastar cota, mexer no motor, enviar, publicar), perguntar.
- Pasta nova só quando houver o primeiro arquivo. Dependência nova só quando for usada.
- Mudou o motor = `npm run validate`, `npm test`, quadro renderizado e olhado, e os vídeos antigos continuam iguais.
- Se existir `docs/PROGRESS.md`, mantenha-o em dia.
