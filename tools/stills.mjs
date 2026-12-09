// Renderiza um quadro de cada momento-chave do episódio, reaproveitando um único bundle e navegador.
// Uso: node tools/stills.mjs <pasta-do-episódio> [ids de cena | id@quadro ...]  → output/stills/<SLUG>
import {bundle} from '@remotion/bundler';
import {openBrowser, renderStill, selectComposition} from '@remotion/renderer';
import {mkdirSync, readFileSync} from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
process.env.TEMP = process.env.TMP = path.join(root, 'cache/tmp');
mkdirSync(process.env.TMP, {recursive: true}); // não existe numa cópia nova do projeto
const [folder, ...only] = process.argv.slice(2);
if (!folder) throw new Error('Uso: node tools/stills.mjs <pasta-do-episódio> [ids de cena]');
const slug = readFileSync(path.resolve(root, folder, 'script.py'), 'utf8').match(/^SLUG = '([^']+)'/m)[1];
const out = `output/stills/${slug}`;
const timeline = JSON.parse(readFileSync(path.resolve(root, folder, 'timeline.json'), 'utf8'));
mkdirSync(path.join(root, out), {recursive: true});

const serveUrl = await bundle({entryPoint: path.join(root, 'engine/index.ts'), publicDir: path.join(root, 'public'), outDir: path.join(root, 'cache/bundle')});
const chromiumOptions = {gl: 'angle'};
const browser = await openBrowser('chrome', {chromiumOptions});
const composition = await selectComposition({serveUrl, id: slug, puppeteerInstance: browser, chromiumOptions});

for (const scene of timeline.scenes) {
  const picked = only.filter((a) => a.startsWith(`${scene.id}@`)).map((a) => Number(a.split('@')[1]));
  if (only.length && !picked.length && !only.includes(scene.id)) continue;
  // meio de cada fala e o fim da cena
  const frames = picked.length ? picked : scene.lines.map((l) => l.from + Math.round(l.duration * 0.6)).concat(scene.duration - 12);
  for (const [i, f] of frames.entries()) {
    await renderStill({serveUrl, composition, frame: scene.from + f, output: path.join(root, out, `${scene.id}-${picked.length ? 'f' + f : String(i).padStart(2, '0')}.jpeg`), imageFormat: 'jpeg', jpegQuality: 80, scale: 0.33, puppeteerInstance: browser, chromiumOptions});
  }
  console.log(scene.id, frames.length);
}
await browser.close({silent: true});
