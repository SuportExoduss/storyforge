// Renderiza o episódio em pedaços (uma cena por arquivo), junta e coloca o áudio mixado.
// Uso: node tools/render.mjs <pasta-do-episódio> [--force]. Pedaços já prontos são reaproveitados (retoma se parar).
import {bundle} from '@remotion/bundler';
import {openBrowser, renderMedia, selectComposition} from '@remotion/renderer';
import {existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
process.env.TEMP = process.env.TMP = path.join(root, 'cache/tmp');
mkdirSync(process.env.TMP, {recursive: true}); // não existe numa cópia nova do projeto
const folder = process.argv.slice(2).find((a) => !a.startsWith('--'));
if (!folder) throw new Error('Uso: node tools/render.mjs <pasta-do-episódio> [--force]');
const script = readFileSync(path.resolve(root, folder, 'script.py'), 'utf8');
const pick = (name) => script.match(new RegExp(`^${name} = '([^']+)'`, 'm'))?.[1];
const slug = pick('SLUG'); // também é o id da composição no Root.tsx
const timeline = JSON.parse(readFileSync(path.resolve(root, folder, 'timeline.json'), 'utf8'));
const parts = path.join(root, 'cache/parts', slug);
if (process.argv.includes('--force')) rmSync(parts, {recursive: true, force: true});
mkdirSync(parts, {recursive: true});
mkdirSync(path.join(root, 'output'), {recursive: true});

const serveUrl = await bundle({entryPoint: path.join(root, 'engine/index.ts'), publicDir: path.join(root, 'public'), outDir: path.join(root, 'cache/bundle')});
const chromiumOptions = {gl: 'angle'};
const browser = await openBrowser('chrome', {chromiumOptions});
const composition = await selectComposition({serveUrl, id: slug, puppeteerInstance: browser, chromiumOptions});
const started = Date.now();

const files = [];
for (const scene of timeline.scenes) {
  const file = path.join(parts, `${scene.id}.mp4`);
  files.push(file);
  if (existsSync(file)) continue;
  const partial = path.join(parts, `${scene.id}.part.mp4`);
  await renderMedia({
    serveUrl, composition, codec: 'h264', crf: 19, imageFormat: 'jpeg', jpegQuality: 92, muted: true, pixelFormat: 'yuv420p',
    frameRange: [scene.from, scene.from + scene.duration - 1], outputLocation: partial, puppeteerInstance: browser, chromiumOptions,
    onBrowserLog: () => {},
  });
  renameSync(partial, file);
  console.log(`${scene.id} pronto (${scene.duration} quadros) · ${((Date.now() - started) / 60000).toFixed(1)} min`);
}
await browser.close({silent: true});

const list = path.join(parts, 'list.txt');
writeFileSync(list, files.map((f) => `file '${f.replaceAll('\\', '/')}'`).join('\n'));
const out = path.join(root, `output/${pick('SAIDA') ?? slug}.mp4`);
const ffmpeg = (args) => execFileSync(process.execPath, [path.join(root, 'node_modules/@remotion/cli/remotion-cli.js'), 'ffmpeg', ...args], {cwd: root, stdio: 'inherit'});
ffmpeg(['-y', '-f', 'concat', '-safe', '0', '-i', list, '-i', path.join(root, `public/audio/${slug}.wav`), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', '-shortest', out]);
console.log('Vídeo:', out);
