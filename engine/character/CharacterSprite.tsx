import {useEffect, useMemo} from 'react';
import {CanvasTexture, SRGBColorSpace} from 'three';
import {radialTexture} from '../environment/textures';
import {drawCharacter, type CharacterState, type Ctx} from './drawCharacter';
import {drawDog, type DogState} from './drawDog';

const PPM = 900 / 1.95;
export const PX_TO_M = 1 / PPM;

export type Light = 'night' | 'indoor' | 'day';

// Luz pintada sobre o desenho: [sombra à esquerda, meio, reflexo à direita].
const LIGHTS: Record<Light, [string, string, string]> = {
  night: ['rgba(20,24,44,0.5)', 'rgba(20,24,44,0.1)', 'rgba(240,176,90,0.34)'],
  indoor: ['rgba(30,26,48,0.28)', 'rgba(30,26,48,0.02)', 'rgba(255,214,150,0.18)'],
  day: ['rgba(40,52,80,0.2)', 'rgba(40,52,80,0)', 'rgba(255,240,200,0.14)'],
};

type Placement = {x: number; y?: number; z: number; flip?: boolean; scale?: number; light?: Light; shadow?: boolean};
type SheetProps = Placement & {w: number; h: number; feet: number; shadowW: number; draw: (ctx: Ctx) => void};

/** Desenho 2D num plano da cena 3D: ganha oclusão, neblina e câmera de graça. */
const Sheet = ({x, y = 0, z, flip, scale = 1, light = 'night', shadow = true, w, h, feet, shadowW, draw}: SheetProps) => {
  const {canvas, texture, blob} = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    return {canvas, texture, blob: radialTexture()};
  }, [w, h]);
  useEffect(() => () => {
    texture.dispose();
    blob.dispose();
  }, [texture, blob]);

  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.setTransform(flip ? -1 : 1, 0, 0, 1, w / 2, feet);
  ctx.save();
  draw(ctx);
  ctx.restore();

  ctx.setTransform(1, 0, 0, 1, w / 2, feet);
  ctx.globalCompositeOperation = 'source-atop';
  const gradient = ctx.createLinearGradient(-130, 0, 140, 0);
  LIGHTS[light].forEach((color, i) => gradient.addColorStop([0, 0.65, 1][i], color));
  ctx.fillStyle = gradient;
  ctx.fillRect(-w / 2, -feet, w, h);
  ctx.globalCompositeOperation = 'source-over';
  texture.needsUpdate = true;

  return (
    <group position={[x, y, z]} scale={scale}>
      {shadow ? (
        <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[shadowW, 0.42]} />
          <meshBasicMaterial map={blob} color="#000000" transparent opacity={0.7} depthWrite={false} />
        </mesh>
      ) : null}
      <mesh position={[0, (feet - h / 2) * PX_TO_M, 0]}>
        <planeGeometry args={[w * PX_TO_M, h * PX_TO_M]} />
        <meshBasicMaterial map={texture} transparent alphaTest={0.05} />
      </mesh>
    </group>
  );
};

export const CharacterSprite = ({state, ...place}: Placement & {state: CharacterState}) => {
  const lying = state.pose === 'prone';
  return (
    <Sheet
      key={lying ? 'prone' : 'up'}
      {...place}
      w={lying ? 960 : 640}
      h={lying ? 420 : 900}
      feet={lying ? 390 : 870}
      shadowW={lying ? 2.1 : 0.95}
      draw={(ctx) => drawCharacter(ctx, state)}
    />
  );
};

export const DogSprite = ({state, ...place}: Placement & {state: DogState}) => (
  <Sheet {...place} w={600} h={420} feet={400} shadowW={1.15} draw={(ctx) => drawDog(ctx, state)} />
);
