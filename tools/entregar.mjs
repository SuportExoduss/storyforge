// Entrega um episódio renderizado na pasta do canal: MP4, kit (publicação, legendas, miniatura) e roteiros.
// Uso: node tools/entregar.mjs <pasta-do-episódio> "<pasta do canal>"
// No publicacao.md cada capítulo é uma linha "{E02-S05} Nome": o horário sai da linha do tempo.
import {renderStill} from '@remotion/renderer';
import {copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {abrir, episodio, root} from './remotion.mjs';

const [folder, canal] = process.argv.slice(2);
if (!folder || !canal) throw new Error('Uso: node tools/entregar.mjs <pasta-do-episódio> "<pasta do canal>"');
const {dir, slug, saida, timeline} = episodio(folder);
const match = saida.match(/^(Episodio \d+) - (.+?) - (.+)$/);
if (!match) throw new Error(`SAIDA fora do padrão "Episodio NN - <Série> - <título>": ${saida}`);
const [, numero, serie, titulo] = match;
const pasta = serie.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();

const times = [];
const publicacao = readFileSync(path.join(dir, 'publicacao.md'), 'utf8').replace(/\{(E\d+-S\d+)\}/g, (_, id) => {
  const scene = timeline.scenes.find((s) => s.id === id);
  if (!scene) throw new Error(`Capítulo de cena que não existe: ${id}`);
  const s = Math.floor(scene.from / timeline.fps);
  times.push(s);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
});
if (!times.length) throw new Error('publicacao.md sem capítulos no formato "{E02-S05} Nome".');
if (times[0] !== 0 || times.some((s, i) => i && s - times[i - 1] < 10)) throw new Error('Capítulos: o primeiro em 0:00 e cada um com 10 s ou mais (regra do YouTube).');
const video = path.join(root, 'output', `${saida}.mp4`);
if (!existsSync(video)) throw new Error(`Renderize antes: falta ${video}`);

const destino = path.join(canal, 'SERIES', pasta, 'EPISODIOS PRONTOS', `${numero} - ${titulo}`);
const kit = path.join(destino, 'Kit de publicacao');
const roteiros = path.join(canal, 'ROTEIROS E IDEALIZAÇÃO DE CADA SERIE', pasta, numero);
mkdirSync(kit, {recursive: true});
mkdirSync(roteiros, {recursive: true});

const remotion = await abrir(slug, `${slug}-miniatura`);
await renderStill({...remotion, output: path.join(kit, 'miniatura.jpg'), imageFormat: 'jpeg'});
await remotion.puppeteerInstance.close({silent: true});

writeFileSync(path.join(kit, 'publicacao.md'), publicacao);
copyFileSync(path.join(dir, `${slug}.srt`), path.join(kit, 'legendas-pt-BR.srt'));
copyFileSync(path.join(dir, 'ROTEIRO.md'), path.join(roteiros, 'Roteiro.md'));
const direcao = path.join(dir, 'DIRECAO_DE_VOZ.md');
if (existsSync(direcao)) copyFileSync(direcao, path.join(roteiros, 'Direcao de voz.md'));
copyFileSync(video, path.join(destino, `${saida}.mp4`));
rmSync(video);
console.log('Entregue:', destino);
