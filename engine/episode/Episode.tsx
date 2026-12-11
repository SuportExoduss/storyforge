import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {Fragment, type ReactNode} from 'react';
import {AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {V3} from '../environment/props';
import {PALETTE} from '../palette';

// Reproduz um episódio: a linha do tempo vem do áudio (tools/build_audio.py) e cada cena
// é uma função pura que devolve câmera, mundo 3D e sobreposições para o quadro atual.

export type Timeline = {
  title: string;
  fps: number;
  durationInFrames: number;
  scenes: {id: string; from: number; duration: number; lines: {who: string; from: number; duration: number; mouth: number[]}[]; cues: {name: string; at: number}[]}[];
  subtitles: {from: number; to: number; who: string; text: string}[];
};

export type SceneCtx = {
  f: number; // quadro dentro da cena
  dur: number;
  line: (i: number) => number; // quadro em que a fala i começa
  end: (i: number) => number;
  cue: (name: string, n?: number) => number;
  mouth: (who: string) => number;
};

export type Shot = [V3, V3]; // posição da câmera, ponto observado
export type Direction = {bg: string; cam: Shot; world?: ReactNode; hud?: ReactNode};
export type Scenes = Record<string, (s: SceneCtx) => Direction>;

/** Câmera de frente para `look`, a `dist` metros, `height` acima do alvo. */
export const shot = (look: V3, dist: number, height = 0.1): Shot => [[look[0], look[1] + height, look[2] + dist], look];

export const ramp = (f: number, a: number, b: number, from = 0, to = 1) =>
  interpolate(f, [a, Math.max(a + 1, b)], [from, to], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.sin)});

export const pan = (f: number, a: number, b: number, from: Shot, to: Shot): Shot => {
  const p = ramp(f, a, b);
  const mix = (x: V3, y: V3) => x.map((v, i) => v + (y[i] - v) * p) as V3;
  return [mix(from[0], to[0]), mix(from[1], to[1])];
};

/** O que uma cena recebe para desenhar o quadro `f` dela. */
export const contexto = (scene: Timeline['scenes'][number], f: number): SceneCtx => {
  const line = (i: number) => scene.lines[i].from;
  return {
    f,
    dur: scene.duration,
    line,
    end: (i) => line(i) + scene.lines[i].duration,
    cue: (name, n = 0) => scene.cues.filter((c) => c.name === name)[n].at,
    mouth: (who) => {
      const l = scene.lines.find((x) => x.who === who && f >= x.from && f < x.from + x.duration);
      return l ? (l.mouth[f - l.from] ?? 0) : 0;
    },
  };
};

const Rig = ({cam: [position, look]}: {cam: Shot}) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(...position);
  camera.lookAt(...look);
  return null;
};

// speakers: cor do nome na legenda; quem não está no mapa (a narração) aparece sem nome. accent: barra do selo.
export const Episode = ({timeline, scenes, audio, badge, noBadge = [], speakers = {}, accent = PALETTE.tension}: {timeline: Timeline; scenes: Scenes; audio: string; badge: string; noBadge?: string[]; speakers?: Record<string, string>; accent?: string}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const scene = timeline.scenes.find((s) => frame < s.from + s.duration) ?? timeline.scenes[timeline.scenes.length - 1];
  const f = frame - scene.from;
  const d = scenes[scene.id](contexto(scene, f));
  const sub = timeline.subtitles.find((s) => frame >= s.from && frame < s.to + 3);
  const black = 1 - Math.min(1, (f + 1) / 7, (scene.duration - f) / 7);

  return (
    <AbsoluteFill style={{background: d.bg, fontFamily: '"Segoe UI", sans-serif'}}>
      <ThreeCanvas width={width} height={height} flat camera={{fov: 32}}>
        <Rig cam={d.cam} />
        <Fragment key={scene.id}>{d.world}</Fragment>
      </ThreeCanvas>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, transparent 58%, rgba(8,10,16,0.6))'}} />
      {d.hud}
      {noBadge.includes(scene.id) ? null : (
        <div style={{position: 'absolute', left: 44, top: 36, padding: '8px 20px', borderRadius: 8, background: 'rgba(14,17,26,0.72)', color: PALETTE.daylight, fontSize: 26, fontWeight: 700, letterSpacing: 2, borderLeft: `6px solid ${accent}`}}>
          {badge}
        </div>
      )}
      <AbsoluteFill style={{background: '#05060A', opacity: black}} />
      {sub ? (
        <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 54}}>
          <div style={{maxWidth: 1780, textAlign: 'center', fontSize: 44, fontWeight: 600, lineHeight: 1.3, color: PALETTE.daylight, background: 'rgba(10,12,18,0.7)', padding: '8px 28px 12px', borderRadius: 14}}>
            {speakers[sub.who] ? <span style={{color: speakers[sub.who], fontWeight: 800}}>{`${sub.who}: `}</span> : null}
            {sub.text}
          </div>
        </AbsoluteFill>
      ) : null}
      <Audio src={staticFile(audio)} />
    </AbsoluteFill>
  );
};
