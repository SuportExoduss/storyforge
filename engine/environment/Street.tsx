import {useMemo} from 'react';
import {random, useCurrentFrame} from 'remotion';
import {AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide} from 'three';
import {PALETTE} from '../palette';
import {Box, Car, polygon} from './props';
import {radialTexture} from './textures';

export const House = ({x, w, h, wall, lit, z = -8.6}: {x: number; w: number; h: number; wall: string; lit: boolean[]; z?: number}) => {
  const roof = useMemo(() => polygon([[-w / 2 - 0.22, 0], [0, 1.15], [w / 2 + 0.22, 0]]), [w]);
  return (
    <group position={[x, -0.15, z]}>
      <Box at={[0, h / 2, 0]} size={[w, h, 2]} color={wall} />
      <mesh position={[0, h, -1.1]}>
        <extrudeGeometry args={[roof, {depth: 2.3, bevelEnabled: false}]} />
        <meshStandardMaterial color="#2C2A33" roughness={1} />
      </mesh>
      {[-w / 4, w / 4].map((wx, i) => (
        <group key={wx} position={[wx, h * 0.62, 1.02]}>
          <Box at={[0, 0, 0]} size={[0.74, 0.86, 0.04]} color="#1B1E25" />
          <Box at={[0, 0, 0.03]} size={[0.62, 0.74, 0.02]} color={lit[i] ? PALETTE.warm : '#222B38'} glow />
          <Box at={[0, 0, 0.05]} size={[0.04, 0.74, 0.02]} color="#1B1E25" />
          <Box at={[0, 0, 0.05]} size={[0.62, 0.04, 0.02]} color="#1B1E25" />
        </group>
      ))}
      <Box at={[0, 0.6, 1.02]} size={[0.66, 1.2, 0.05]} color="#4A342C" />
    </group>
  );
};

export const Tree = ({at, size = 1}: {at: [number, number, number]; size?: number}) => (
  <group position={at} scale={size}>
    <mesh position={[0, 0.6, 0]}>
      <cylinderGeometry args={[0.1, 0.16, 1.3, 6]} />
      <meshStandardMaterial color="#3B2E27" />
    </mesh>
    {[[0, 1.7, 0, 0.75], [0.42, 1.4, 0.15, 0.48], [-0.45, 1.45, 0.05, 0.52]].map(([x, y, z, r]) => (
      <mesh key={x} position={[x, y, z]}>
        <icosahedronGeometry args={[r, 0]} />
        <meshStandardMaterial color={PALETTE.hope} flatShading roughness={1} />
      </mesh>
    ))}
  </group>
);

const Lamp = ({x, z, glow}: {x: number; z: number; glow: ReturnType<typeof radialTexture>}) => (
  <group position={[x, 0, z]}>
    <mesh position={[0, 1.55, 0]}>
      <cylinderGeometry args={[0.045, 0.07, 3.1, 8]} />
      <meshStandardMaterial color="#20242C" />
    </mesh>
    <Box at={[-0.2, 3.08, 0]} size={[0.5, 0.07, 0.07]} color="#20242C" />
    <Box at={[-0.42, 3.0, 0]} size={[0.24, 0.1, 0.18]} color="#FFE2A8" glow />
    <pointLight position={[-0.42, 2.85, 0.35]} color={PALETTE.warm} intensity={11} distance={9} decay={1.5} />
    <sprite position={[-0.42, 2.98, 0.12]} scale={[1.3, 1.3, 1]}>
      <spriteMaterial map={glow} color={PALETTE.warm} blending={AdditiveBlending} depthWrite={false} opacity={0.75} />
    </sprite>
    <mesh position={[-0.42, 1.48, 0]}>
      <coneGeometry args={[1.15, 2.96, 24, 1, true]} />
      <meshBasicMaterial color={PALETTE.warm} transparent opacity={0.03} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
    </mesh>
    <mesh position={[-0.42, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[2.8, 1.8]} />
      <meshBasicMaterial map={glow} color={PALETTE.warm} transparent opacity={0.4} blending={AdditiveBlending} depthWrite={false} />
    </mesh>
  </group>
);

const DROPS = 900;

export const Rain = () => {
  const frame = useCurrentFrame();
  const geometry = useMemo(() => new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(DROPS * 6), 3)), []);
  const position = geometry.getAttribute('position') as BufferAttribute;
  for (let i = 0; i < DROPS; i++) {
    const x = random(`x${i}`) * 16 - 8;
    const z = random(`z${i}`) * 12 - 8;
    const y = (((random(`y${i}`) * 6 - frame * 0.24) % 6) + 6) % 6;
    position.setXYZ(i * 2, x, y, z);
    position.setXYZ(i * 2 + 1, x - 0.015, y + 0.17, z);
  }
  position.needsUpdate = true;
  return (
    <lineSegments geometry={geometry} frustumCulled={false}>
      <lineBasicMaterial color="#AFC3DC" transparent opacity={0.3} depthWrite={false} />
    </lineSegments>
  );
};

/** ENV-009: rua residencial à noite. A calçada (y = 0) é o plano dos personagens. */
export const Street = () => {
  const glow = useMemo(radialTexture, []);
  return (
    <>
      <fog attach="fog" args={['#222A37', 10, 32]} />
      <ambientLight color="#8FA3C4" intensity={1.25} />
      <directionalLight color="#9DB6E0" intensity={0.9} position={[-5, 7, 6]} />

      <Box at={[0, -0.1, 1.6]} size={[40, 0.2, 5.2]} color="#646A74" />
      {Array.from({length: 21}, (_, i) => (
        <Box key={i} at={[i * 1.3 - 13, 0.001, 1.6]} size={[0.015, 0.002, 5.2]} color="#464C56" />
      ))}
      <Box at={[0, -0.09, -1.06]} size={[40, 0.19, 0.12]} color={PALETTE.concrete} />
      <Box at={[0, -0.25, -4.2]} size={[40, 0.2, 6.2]} color="#252A33" />
      {Array.from({length: 11}, (_, i) => (
        <Box key={i} at={[i * 2.4 - 12, -0.145, -4.4]} size={[1.1, 0.01, 0.1]} color="#A8A491" />
      ))}
      <Box at={[0, -0.1, -8.4]} size={[40, 0.2, 2.4]} color="#3C424C" />

      <House x={-7.4} w={3.1} h={2.5} wall="#4A5568" lit={[false, true]} />
      <House x={-3.6} w={3.4} h={3.05} wall={PALETTE.city} lit={[true, false]} />
      <House x={0.4} w={3.0} h={2.35} wall="#6B5F58" lit={[false, false]} />
      <House x={4.3} w={3.5} h={3.2} wall="#46566A" lit={[true, true]} />
      <House x={8.4} w={3.0} h={2.6} wall="#565064" lit={[false, true]} />
      <Tree at={[-1.65, -0.15, -7.5]} />
      <Tree at={[2.35, -0.15, -7.4]} size={0.85} />
      <Tree at={[-5.4, -0.15, -7.3]} size={0.9} />

      <Car at={[1.5, -0.15, -2.5]} color="#C0933F" sign />
      <Lamp x={3.35} z={-0.75} glow={glow} />
      <Lamp x={-4.6} z={-0.75} glow={glow} />
      <Rain />
    </>
  );
};
