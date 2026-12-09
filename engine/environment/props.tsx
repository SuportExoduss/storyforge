import {useEffect, useMemo} from 'react';
import {random} from 'remotion';
import {CanvasTexture, Shape, SRGBColorSpace} from 'three';
import {PALETTE} from '../palette';
import {radialTexture} from './textures';

export type V3 = [number, number, number];

export const polygon = (points: [number, number][]) => {
  const s = new Shape();
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  return s;
};

export const Box = ({at, size, color, glow, rot}: {at: V3; size: V3; color: string; glow?: boolean; rot?: V3}) => (
  <mesh position={at} rotation={rot}>
    <boxGeometry args={size} />
    {glow ? <meshBasicMaterial color={color} /> : <meshStandardMaterial color={color} roughness={0.9} />}
  </mesh>
);

export const Cyl = ({at, r, h, color, r2, rot, glow}: {at: V3; r: number; h: number; color: string; r2?: number; rot?: V3; glow?: boolean}) => (
  <mesh position={at} rotation={rot}>
    <cylinderGeometry args={[r, r2 ?? r, h, 18]} />
    {glow ? <meshBasicMaterial color={color} /> : <meshStandardMaterial color={color} roughness={0.8} />}
  </mesh>
);

export const Ball = ({at, r, color, glow}: {at: V3; r: number; color: string; glow?: boolean}) => (
  <mesh position={at}>
    <icosahedronGeometry args={[r, glow ? 2 : 0]} />
    {glow ? <meshBasicMaterial color={color} fog={false} /> : <meshStandardMaterial color={color} flatShading roughness={1} />}
  </mesh>
);

/** Plano com um desenho 2D qualquer (placa, quadro, tela). */
export const Painted = ({at, size, draw, px = 200, rot}: {at: V3; size: [number, number]; draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; px?: number; rot?: V3}) => {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(size[0] * px);
    canvas.height = Math.round(size[1] * px);
    draw(canvas.getContext('2d')!, canvas.width, canvas.height);
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={at} rotation={rot}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={texture} transparent />
    </mesh>
  );
};

export const Sign = ({at, size, text, bg, color}: {at: V3; size: [number, number]; text: string; bg: string; color: string}) => (
  <Painted
    at={at}
    size={size}
    draw={(ctx, w, h) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = color;
      ctx.font = `700 ${h * 0.62}px "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, w / 2, h * 0.54, w * 0.92);
    }}
  />
);

export const Blob = ({at, size, color = '#000000', opacity = 0.7}: {at: V3; size: [number, number]; color?: string; opacity?: number}) => {
  const map = useMemo(radialTexture, []);
  return (
    <mesh position={at} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={map} color={color} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
};

const SEDAN = {
  body: [[-2.1, 0.34], [-2.1, 0.92], [-1.45, 1.04], [-0.95, 1.07], [-0.48, 1.58], [0.9, 1.58], [1.5, 1.08], [2.05, 0.96], [2.14, 0.7], [2.14, 0.34]],
  back: [[-0.8, 1.1], [-0.4, 1.49], [0.16, 1.49], [0.16, 1.1]],
  front: [[0.28, 1.1], [0.28, 1.49], [0.84, 1.49], [1.3, 1.1]],
} as const;

// Sedã antigo: mais quadrado, capô e porta-malas retos.
const CLASSIC = {
  body: [[-2.2, 0.34], [-2.2, 1.04], [-1.2, 1.08], [-0.95, 1.1], [-0.72, 1.66], [0.82, 1.66], [1.16, 1.1], [2.18, 1.03], [2.22, 0.34]],
  back: [[-0.76, 1.15], [-0.6, 1.56], [0.02, 1.56], [0.02, 1.15]],
  front: [[0.14, 1.15], [0.14, 1.56], [0.74, 1.56], [0.98, 1.15]],
} as const;

export type CarProps = {
  at: V3;
  color: string;
  classic?: boolean;
  sign?: boolean;
  broken?: boolean;
  ticket?: boolean;
  rust?: boolean;
  flip?: boolean;
};

export const Car = ({at, color, classic, sign, broken, ticket, rust, flip}: CarProps) => {
  const shapes = useMemo(() => {
    const src = classic ? CLASSIC : SEDAN;
    const make = (p: readonly (readonly [number, number])[]) => polygon(p as [number, number][]);
    return {body: make(src.body), back: make(src.back), front: make(src.front)};
  }, [classic]);
  return (
    <group position={at} scale={[flip ? -1 : 1, 1, 1]}>
      <Blob at={[0, 0.005, 0]} size={[5.4, 2.8]} opacity={0.75} />
      <mesh position={[0, 0, -0.8]}>
        <extrudeGeometry args={[shapes.body, {depth: 1.6, bevelThickness: 0.07, bevelSize: 0.06, bevelSegments: 2}]} />
        <meshStandardMaterial color={color} roughness={rust ? 0.85 : 0.45} metalness={0.15} />
      </mesh>
      {[shapes.back, shapes.front].map((s, i) => (
        <mesh key={i} position={[0, 0, -0.9]}>
          <extrudeGeometry args={[s, {depth: 1.8, bevelEnabled: false}]} />
          <meshStandardMaterial color={broken && i === 1 ? '#0A0C10' : '#202B3A'} roughness={broken && i === 1 ? 1 : 0.2} metalness={0.3} />
        </mesh>
      ))}
      {broken
        ? Array.from({length: 7}, (_, i) => (
            <mesh key={i} position={[0.2 + i * 0.1, 1.17 + (i % 2) * 0.02, 0.91]} rotation={[0, 0, (random(`shard${i}`) - 0.5) * 0.5]}>
              <coneGeometry args={[0.035, 0.07 + random(`h${i}`) * 0.1, 3]} />
              <meshBasicMaterial color="#BFD8E8" />
            </mesh>
          ))
        : null}
      {[-1.32, 1.36].map((x) => (
        <group key={x} position={[x, 0.36, 0]}>
          <mesh position={[0, 0, 0.875]}>
            <circleGeometry args={[0.46, 20, 0, Math.PI]} />
            <meshBasicMaterial color="#15130F" />
          </mesh>
          <group position={[0, 0, 0.86]} rotation={[Math.PI / 2, 0, 0]}>
            <Cyl at={[0, 0, 0]} r={0.37} h={0.18} color="#14151A" />
            <Cyl at={[0, 0.1, 0]} r={0.17} h={0.02} color="#8C929C" />
          </group>
        </group>
      ))}
      {rust
        ? [[-1.75, 0.72, 0.2], [0.55, 0.5, 0.15], [1.82, 0.66, 0.12], [-0.4, 0.88, 0.09]].map(([x, y, r]) => (
            <mesh key={x} position={[x, y, 0.875]} scale={[1.5, 1, 1]}>
              <circleGeometry args={[r * 0.7, 7]} />
              <meshStandardMaterial color="#8A5230" />
            </mesh>
          ))
        : null}
      {ticket ? <Box at={[1.05, 1.2, 0.93]} size={[0.2, 0.26, 0.01]} color="#F2D54E" rot={[0, 0, -0.5]} glow /> : null}
      {sign ? <Box at={[0.2, 1.71, 0]} size={[0.4, 0.14, 0.26]} color="#E8C877" glow /> : null}
      <Box at={[2.2, 0.76, 0.5]} size={[0.06, 0.14, 0.34]} color={PALETTE.daylight} glow />
      <Box at={[-2.18, 0.76, 0.5]} size={[0.06, 0.16, 0.3]} color={PALETTE.tension} glow />
      <Box at={[0, 0.72, 0.88]} size={[3.9, 0.07, 0.02]} color={classic ? '#C9CDD4' : '#2A2622'} />
    </group>
  );
};

export const ParkingMeter = ({at}: {at: V3}) => (
  <group position={at}>
    <Cyl at={[0, 0.5, 0]} r={0.04} h={1.0} color="#4A4F59" />
    <Box at={[0, 1.13, 0]} size={[0.24, 0.32, 0.16]} color="#6E7581" />
    <Box at={[0, 1.18, 0.09]} size={[0.16, 0.12, 0.01]} color={PALETTE.daylight} glow />
    <Box at={[0.02, 1.18, 0.1]} size={[0.015, 0.09, 0.01]} color={PALETTE.tension} glow rot={[0, 0, -0.9]} />
  </group>
);

export const Mailbox = ({at, open = 0}: {at: V3; open?: number}) => (
  <group position={at}>
    <Box at={[0, 0.45, 0]} size={[0.09, 0.9, 0.09]} color="#5A4436" />
    <Box at={[0, 1.02, 0]} size={[0.5, 0.26, 0.3]} color="#8A3A33" />
    <Cyl at={[0, 1.15, 0]} r={0.15} h={0.5} color="#8A3A33" rot={[0, 0, Math.PI / 2]} />
    <group position={[0.26, 0.92, 0]} rotation={[0, 0, -open * 1.7]}>
      <Box at={[0, 0.13, 0]} size={[0.03, 0.3, 0.3]} color="#A84C42" />
    </group>
  </group>
);

export const Plant = ({at, s = 1}: {at: V3; s?: number}) => (
  <group position={at} scale={s}>
    <Cyl at={[0, 0.2, 0]} r={0.22} r2={0.15} h={0.4} color="#9A5B3C" />
    <Ball at={[0, 0.68, 0]} r={0.34} color={PALETTE.hope} />
    <Ball at={[0.16, 0.92, 0.05]} r={0.22} color="#678263" />
  </group>
);
