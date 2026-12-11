import {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill} from 'remotion';
import type {Character} from '../character/cast';
import {drawCharacter, type Look} from '../character/drawCharacter';
import {EXPRESSIONS, type Expression} from '../character/expressions';
import {PALETTE} from '../palette';

const Pose = ({expression, walk = 0, amp = 0, w, h, originY, scale = 1, look, who}: {expression: Expression; walk?: number; amp?: number; w: number; h: number; originY: number; scale?: number; look?: Look; who?: Character}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext('2d')!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.setTransform(scale, 0, 0, scale, w / 2, originY);
    drawCharacter(ctx, {who, walk, amp, expression, eyeOpen: 1, breath: 0, ...look});
  });
  return <canvas ref={ref} width={w} height={h} />;
};

const text = {font: '600 30px "Segoe UI", sans-serif', color: PALETTE.outline, textAlign: 'center'} as const;

const VARIANTS: {label: string; expression: Expression; look: Look}[] = [
  {label: 'Normal', expression: 'neutral', look: {}},
  {label: 'Olho roxo', expression: 'tired', look: {blackEye: true}},
  {label: 'Olho roxo + curativo', expression: 'sad', look: {blackEye: true, bandage: true}},
  {label: 'Paletó', expression: 'happy', look: {outfit: 'suit'}},
];

export const VariantSheet = () => (
  <AbsoluteFill style={{background: PALETTE.paper, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly'}}>
    {VARIANTS.map((v) => (
      <div key={v.label}>
        <Pose expression={v.expression} look={v.look} w={420} h={880} originY={858} />
        <div style={text}>{v.label}</div>
      </div>
    ))}
  </AbsoluteFill>
);

/** Folha do elenco de uma série (Still `elenco-<serie>`), para aprovar os desenhos. */
export const CastSheet = ({cast}: {cast: Record<string, Character>}) => (
  <AbsoluteFill style={{background: PALETTE.paper, display: 'grid', gridTemplateColumns: 'repeat(5, 384px)', alignContent: 'center', justifyContent: 'center', zoom: Math.min(1, 2 / Math.ceil(Object.keys(cast).length / 5))}}>
    {Object.entries(cast).map(([id, character]) => (
      <div key={id} style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
        <Pose who={character} expression="neutral" w={384} h={490} originY={478} scale={0.54} />
        <div style={text}>{`${id} · ${character.name}`}</div>
      </div>
    ))}
  </AbsoluteFill>
);

export const CharacterSheet = () => (
  <AbsoluteFill style={{background: PALETTE.paper, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly'}}>
    {[{label: 'parado', amp: 0, walk: 0}, {label: 'caminhando', amp: 1, walk: 0.35}].map((p) => (
      <div key={p.label}>
        <Pose expression="neutral" amp={p.amp} walk={p.walk} w={380} h={880} originY={858} />
        <div style={text}>{p.label}</div>
      </div>
    ))}
    <div style={{display: 'grid', gridTemplateColumns: 'repeat(4, 250px)', gap: 24}}>
      {(Object.keys(EXPRESSIONS) as Expression[]).map((key) => (
        <div key={key}>
          <div style={{background: PALETTE.daylight, borderRadius: 18, width: 250, height: 340, overflow: 'hidden'}}>
            <Pose expression={key} w={250} h={340} originY={700} scale={0.8} />
          </div>
          <div style={text}>{EXPRESSIONS[key].label}</div>
        </div>
      ))}
    </div>
  </AbsoluteFill>
);
