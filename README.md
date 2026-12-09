# StoryForge

Molde para criar séries de vídeos narrativos animados em 2.5D por código, com uma Claude fazendo junto: roteiro, vozes, animação, render e kit de publicação.

- **Começar do zero:** [`COMECAR.md`](COMECAR.md)
- **Inventar uma série** (ideia original, jogo, anime, filme, livro): [`CRIAR-SERIES.md`](CRIAR-SERIES.md)
- **O processo que a Claude segue:** [`.claude/skills/criar-video/SKILL.md`](.claude/skills/criar-video/SKILL.md)
- **Exemplo completo:** [`projects/exemplo`](projects/exemplo/SERIE.md), 32 segundos

Este repositório é o molde. Cada série mora num repositório privado, criado a partir dele.

```
npm run validate            # tipos
npm test                    # esqueleto/caminhada
npm run dev                 # prévia interativa
npm run stills -- projects/exemplo/ep01
npm run render:episode -- projects/exemplo/ep01
```

Mais: [arquitetura](docs/ARCHITECTURE.md) · [estilo visual](docs/ART_BIBLE.md) · [limites](docs/LIMITES.md) · [licenças](docs/LICENCAS.md).
