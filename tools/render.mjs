// Renderiza o episódio em pedaços (uma cena por arquivo), junta, coloca o áudio mixado e confere o MP4.
// Uso: node tools/render.mjs <pasta-do-episódio> [--force]. Pedaços já prontos são reaproveitados (retoma se parar);
// se a linha do tempo mudou desde o último render, são apagados sozinhos.
import {renderMedia} from '@remotion/renderer';
import {existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {abrir, episodio, root} from './remotion.mjs';

const folder = process.argv.slice(2).find((a) => !a.startsWith('--'));
if (!folder) throw new Error('Uso: node tools/render.mjs <pasta-do-episódio> [--force]');
const {slug, saida, raw, timeline} = episodio(folder);
const parts = path.join(root, 'cache/parts', slug);
const stamp = path.join(parts, 'timeline.json');
if (process.argv.includes('--force') || !existsSync(stamp) || readFileSync(stamp, 'utf8') !== raw) rmSync(parts, {recursive: true, force: true});
mkdirSync(parts, {recursive: true});
writeFileSync(stamp, raw);
mkdirSync(path.join(root, 'output'), {recursive: true});

const remotion = await abrir(slug);
const started = Date.now();

const files = [];
for (const scene of timeline.scenes) {
  const file = path.join(parts, `${scene.id}.mp4`);
  files.push(file);
  if (existsSync(file)) continue;
  const partial = path.join(parts, `${scene.id}.part.mp4`);
  await renderMedia({
    ...remotion, codec: 'h264', crf: 19, imageFormat: 'jpeg', jpegQuality: 92, muted: true, pixelFormat: 'yuv420p',
    frameRange: [scene.from, scene.from + scene.duration - 1], outputLocation: partial, onBrowserLog: () => {},
  });
  renameSync(partial, file);
  console.log(`${scene.id} pronto (${scene.duration} quadros) · ${((Date.now() - started) / 60000).toFixed(1)} min`);
}
await remotion.puppeteerInstance.close({silent: true});

const list = path.join(parts, 'list.txt');
writeFileSync(list, files.map((f) => `file '${f.replaceAll('\\', '/')}'`).join('\n'));
const out = path.join(root, 'output', `${saida}.mp4`);
const cli = (args, options) => execFileSync(process.execPath, [path.join(root, 'node_modules/@remotion/cli/remotion-cli.js'), ...args], {cwd: root, ...options});
cli(['ffmpeg', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-i', path.join(root, `public/audio/${slug}.wav`), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', '-shortest', out], {stdio: 'inherit'});

const probe = JSON.parse(cli(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_name,width,height,r_frame_rate:format=duration', '-of', 'json', out], {encoding: 'utf8'}));
const [video, audio] = probe.streams;
const expected = timeline.durationInFrames / timeline.fps;
const found = `${video.codec_name} ${video.width}x${video.height} ${video.r_frame_rate} + ${audio?.codec_name}, ${Number(probe.format.duration).toFixed(1)} s (esperado ${expected.toFixed(1)} s)`;
if (video.width !== 1920 || video.height !== 1080 || !audio || Math.abs(probe.format.duration - expected) > 0.2) throw new Error(`MP4 fora do padrão: ${found}`);
console.log('Vídeo:', out, '·', found);
