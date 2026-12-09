// Identidade da série: só o que muda de uma série para outra. O resto é igual no estúdio
// (ver .claude/skills/criar-video/SKILL.md). As vozes ficam no atuacao.py de cada episódio.
// Abertura: cartela com o nome da série e uma torrada saltando.
// Fechamento: pergunta direta a quem assiste.
// Miniatura: personagem assustado à esquerda, a torrada escrita à direita.
export const IDENTIDADE = {
  serie: 'Torrada do Futuro',
  destaque: '#E8A33D', // barra do selo da série
  falas: { // cor do nome na legenda; quem narra fica de fora
    BIA: '#7FD1C4', TECO: '#D9A8EC',
  } as Record<string, string>,
};
