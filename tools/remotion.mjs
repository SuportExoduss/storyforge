// Bundle e navegador usados por stills, render e entrega.
// Um bundle por episódio (duas conversas não se atropelam) e sem o public/: o vídeo é renderizado mudo
// e o áudio entra depois pelo ffmpeg, então não há por que copiar os WAV de todos os episódios.
// ponytail: se um dia houver imagem ou fonte em public/, copiar para a pasta vazia tudo menos audio/.
import {bundle} from '@remotion/bundler';
import {openBrowser, selectComposition} from '@remotion/renderer';
import {mkdirSync, readFileSync} from 'node:fs';
import path from 'node:path';

export const root = path.resolve(import.meta.dirname, '..');
process.env.TEMP = process.env.TMP = path.join(root, 'cache/tmp');
mkdirSync(process.env.TMP, {recursive: true}); // não existe numa cópia nova do projeto

export function episodio(folder) {
  const dir = path.resolve(root, folder);
  const script = readFileSync(path.join(dir, 'script.py'), 'utf8');
  const pick = (name) => script.match(new RegExp(`^${name} = '([^']+)'`, 'm'))?.[1];
  const slug = pick('SLUG'); // também é o id da composição no Root.tsx
  const raw = readFileSync(path.join(dir, 'timeline.json'), 'utf8');
  return {dir, slug, saida: pick('SAIDA') ?? slug, raw, timeline: JSON.parse(raw)};
}

export async function abrir(slug, id = slug) {
  const publicDir = path.join(root, 'cache/sem-publico');
  mkdirSync(publicDir, {recursive: true});
  const serveUrl = await bundle({entryPoint: path.join(root, 'engine/index.ts'), publicDir, outDir: path.join(root, 'cache/bundles', slug)});
  const chromiumOptions = {gl: 'angle'};
  const puppeteerInstance = await openBrowser('chrome', {chromiumOptions});
  const composition = await selectComposition({serveUrl, id, puppeteerInstance, chromiumOptions});
  return {serveUrl, composition, puppeteerInstance, chromiumOptions};
}
