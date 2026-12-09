import {AbsoluteFill} from 'remotion';
import {makeActor, travel} from '../../../engine/episode/Actor';
import {pan, ramp, shot, type Scenes} from '../../../engine/episode/Episode';
import {Label, NameTag} from '../../../engine/episode/hud';
import {Box, type V3} from '../../../engine/environment/props';
import {Kitchen, KitchenTable} from '../../../engine/environment/sets';
import {PALETTE} from '../../../engine/palette';
import {CAST} from '../elenco';
import {Toast} from './Toast';

// Direção das cenas. Cada cena é uma função pura do quadro; os tempos vêm das falas e dos efeitos.

const Actor = makeActor({BIA: CAST.bia, TECO: CAST.teco});
const MORNING = 'linear-gradient(#7FB6E0, #CBE4F0 55%, #E8E4D4)';
const WIDE = shot([0.1, 1.15, 0], 4.2, 0.2);
const TOASTER: V3 = [0.4, 0.78, 0.5];

/** Torradeira na mesa; `up` (0 a 1) é o quanto a torrada saltou. */
const Toaster = ({up}: {up: number}) => (
  <group position={TOASTER}>
    <Box at={[0, 0.11 + up * 0.2, 0]} size={[0.22, 0.2, 0.05]} color="#D39A52" />
    <Box at={[0, 0.11, 0]} size={[0.36, 0.22, 0.22]} color="#C9CFD8" />
    <Box at={[0.19, 0.12, 0]} size={[0.02, 0.05, 0.06]} color="#2A2622" />
  </group>
);

const Room = ({up, children}: {up: number; children?: React.ReactNode}) => (
  <>
    <Kitchen morning />
    {children}
    <KitchenTable at={[0.05, 0, 0.45]} />
    <Toaster up={up} />
  </>
);

export const SCENES: Scenes = {
  S01: (s) => {
    const up = ramp(s.f, s.cue('pop'), s.cue('pop') + 5);
    return {
      bg: MORNING,
      cam: pan(s.f, 0, s.dur, WIDE, shot([-0.2, 1.25, 0], 3.2, 0.15)),
      world: (
        <Room up={up}>
          <Actor s={s} who="BIA" x={-0.55} mood={up > 0 ? 'surprised' : 'neutral'} />
        </Room>
      ),
      hud: <NameTag f={s.f} from={8} name="Bia" note="só queria café da manhã" />,
    };
  },

  S02: (s) => ({
    bg: '#0C0F16',
    cam: WIDE,
    hud: (
      <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 40%, #3A2E22, #0C0F16 75%)', alignItems: 'center', justifyContent: 'center'}}>
        <div style={{transform: `translateY(${ramp(s.f, s.cue('pop'), s.cue('pop') + 14, 260, 0)}px) rotate(${ramp(s.f, 0, 40, -30, -6)}deg)`}}>
          <Toast size={330} />
        </div>
        <div style={{marginTop: 46, fontSize: 104, fontWeight: 900, letterSpacing: 4, color: PALETTE.daylight, opacity: ramp(s.f, 12, 30)}}>TORRADA DO FUTURO</div>
        <div style={{fontSize: 44, fontWeight: 600, letterSpacing: 8, color: PALETTE.warm, opacity: ramp(s.f, 28, 46)}}>EPISÓDIO 1 · NÃO SAIA DE CASA</div>
      </AbsoluteFill>
    ),
  }),

  S03: (s) => {
    const walk = travel(s.f, 0, s.line(0) - 4, 3.2, 1.15);
    const read = s.f >= s.line(1) + 20 && s.f < s.line(2);
    return {
      bg: MORNING,
      cam: WIDE,
      world: (
        <Room up={1}>
          <Actor s={s} who="BIA" x={-0.55} mood={s.f >= s.line(2) ? 'angry' : 'surprised'} />
          <Actor s={s} who="TECO" x={walk.x} flip walk={walk.walk} amp={walk.amp} mood={s.f >= s.line(2) ? 'happy' : 'tired'} />
        </Room>
      ),
      hud: read ? (
        <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
          <div style={{transform: `scale(${ramp(s.f, s.line(1) + 20, s.line(1) + 30, 0.6, 1)})`}}>
            <Toast size={520} text="NÃO SAIA DE CASA" />
          </div>
        </AbsoluteFill>
      ) : (
        <NameTag f={s.f} from={s.line(0)} name="Teco" note="não ia sair mesmo" />
      ),
    };
  },

  S04: (s) => {
    const pop = s.cue('pop');
    const scared = s.f >= s.line(1) - 6;
    return {
      bg: MORNING,
      cam: scared ? shot([1.1, 1.45, 0], 2.4, 0.1) : pan(s.f, 0, s.line(1), WIDE, shot([0.35, 1.15, 0.2], 3.1, 0.25)),
      world: (
        <Room up={ramp(s.f, pop, pop + 5)}>
          <Actor s={s} who="BIA" x={-0.55} mood="fear" />
          <Actor s={s} who="TECO" x={1.15} flip mood={scared ? 'fear' : 'thoughtful'} />
        </Room>
      ),
      hud: !scared && s.f >= s.cue('stab') ? (
        <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
          <Toast size={520} text="PRINCIPALMENTE O TECO" />
        </AbsoluteFill>
      ) : null,
    };
  },

  S05: (s) => ({
    bg: MORNING,
    cam: pan(s.f, 0, s.dur, WIDE, shot([0.3, 1.1, 0], 3.4, 0.2)),
    world: (
      <Room up={0}>
        <Actor s={s} who="BIA" x={-0.55} mood="thoughtful" />
        <Actor s={s} who="TECO" x={1.15} flip mood="fear" />
      </Room>
    ),
    hud: <Label f={s.f} from={s.line(0) + 24}>O QUE VOCÊ PERGUNTARIA?</Label>,
  }),
};
