import assert from 'node:assert/strict';
import {test} from 'node:test';
import {textos} from '../tools/publicar.mjs';

const md = `# Publicação
## Título
**Recomendado:** Série · Episódio 1: Teste

Alternativas:
- outra
## Descrição
Texto do YouTube.
Instagram: https://instagram.com/x
## Legenda Instagram
Episódio completo no YouTube e no Facebook: link na bio. #animacao #suspense
## Legenda Facebook
Também no YouTube e no Instagram.
## Tags
animação, suspense
## Miniatura
x`;

test('lê os textos de cada rede do publicacao.md', () => {
  const t = textos(md);
  assert.equal(t.titulo, 'Série · Episódio 1: Teste');
  assert.match(t.youtube, /^Texto do YouTube\.\nInstagram/);
  assert.match(t.instagram, /link na bio/);
  assert.deepEqual(t.tags, ['animação', 'suspense']);
});

test('barra legenda que falta e hashtag demais', () => {
  assert.throws(() => textos(md.replace(/## Legenda Facebook[^#]+/, '')), /facebook/);
  assert.throws(() => textos(md.replace('#suspense', '#a #b #c #d #e #f')), /hashtags/);
});
