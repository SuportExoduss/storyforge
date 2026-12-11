// Renderiza um quadro de cada momento-chave do episódio, reaproveitando um único bundle e navegador.
// Uso: node tools/stills.mjs <pasta-do-episódio> [ids de cena | id@quadro ...]  → output/stills/<SLUG>
import {renderStill} from '@remotion/renderer';
import {mkdirSync} from 'node:fs';
import path from 'node:path';
import {abrir, episodio, root} from './remotion.mjs';

const [folder, ...only] = process.argv.slice(2);
if (!folder) throw new Error('Uso: node tools/stills.mjs <pasta-do-episódio> [ids de cena]');
const {slug, timeline} = episodio(folder);
const out = path.join(root, 'output/stills', slug);
mkdirSync(out, {recursive: true});
const remotion = await abrir(slug);

for (const scene of timeline.scenes) {
  const picked = only.filter((a) => a.startsWith(`${scene.id}@`)).map((a) => Number(a.split('@')[1]));
  if (only.length && !picked.length && !only.includes(scene.id)) continue;
  // meio de cada fala e o fim da cena
  const frames = picked.length ? picked : scene.lines.map((l) => l.from + Math.round(l.duration * 0.6)).concat(scene.duration - 12);
  for (const [i, f] of frames.entries()) {
    await renderStill({...remotion, frame: scene.from + f, output: path.join(out, `${scene.id}-${picked.length ? 'f' + f : String(i).padStart(2, '0')}.jpeg`), imageFormat: 'jpeg', jpegQuality: 80, scale: 0.33});
  }
  console.log(scene.id, frames.length);
}
await remotion.puppeteerInstance.close({silent: true});
