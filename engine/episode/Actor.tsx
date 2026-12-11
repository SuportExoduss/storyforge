import {useCurrentFrame} from 'remotion';
import type {Character} from '../character/cast';
import {CharacterSprite, DogSprite, PX_TO_M, type Light} from '../character/CharacterSprite';
import type {CharacterState, PoseName, Prop} from '../character/drawCharacter';
import type {DogState} from '../character/drawDog';
import type {Expression} from '../character/expressions';
import {blink} from '../character/pose';
import {ramp, type SceneCtx} from './Episode';

type Props<W extends string> = {
  s: SceneCtx;
  who: W;
  x: number;
  y?: number;
  z?: number;
  flip?: boolean;
  scale?: number;
  light?: Light;
  pose?: PoseName;
  mood?: Expression;
  prop?: Prop;
  walk?: number;
  amp?: number;
  aim?: number;
  eyes?: number;
  blanket?: string;
  shadow?: boolean;
};

/** `Actor` de um elenco: a chave é o nome da fala no roteiro. */
export const makeActor = <W extends string>(cast: Record<W, Character>) => ({s, who, x, y, z = 0, flip, scale, light = 'indoor', pose, mood = 'neutral', prop, walk = 0, amp = 0, aim, eyes, blanket, shadow}: Props<W>) => {
  const frame = useCurrentFrame();
  const seed = who.length * 17 + who.charCodeAt(0);
  const state: CharacterState = {
    who: cast[who], walk, amp, expression: mood, pose, prop, aim, blanket,
    eyeOpen: eyes ?? blink(frame + seed),
    breath: Math.sin(frame * 0.063 + seed),
    mouth: s.mouth(who),
  };
  return <CharacterSprite x={x} y={y} z={z} flip={flip} scale={scale} light={light} shadow={shadow} state={state} />;
};

export const Dog = ({pose, x, y, z, flip, light = 'night', walk, eyes, coat}: {pose: DogState['pose']; x: number; y?: number; z: number; flip?: boolean; light?: Light; walk?: number; eyes?: number; coat?: DogState['coat']}) => {
  const frame = useCurrentFrame();
  return (
    <DogSprite x={x} y={y} z={z} flip={flip} light={light} state={{pose, walk, eyeOpen: eyes ?? blink(frame + 31), breath: Math.sin(frame * 0.09), wag: pose === 'lie' ? 0 : frame * 0.25, coat}} />
  );
};

/** Deslocamento entre dois quadros com o ciclo de passos proporcional à distância. */
export const travel = (f: number, a: number, b: number, from: number, to: number, amp = 1) => {
  const x = ramp(f, a, b, from, to);
  const stride = 4 * 300 * Math.sin(0.4 * amp) * PX_TO_M;
  const moving = f > a && f < b;
  return {x, walk: Math.abs(x - from) / stride + 0.25, amp: moving ? amp : 0, moving};
};
