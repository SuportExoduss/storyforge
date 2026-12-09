import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {CharacterSprite, PX_TO_M} from '../character/CharacterSprite';
import {blink, walkDistance} from '../character/pose';
import {Street} from '../environment/Street';
import {PALETTE} from '../palette';

const CYCLE_SECONDS = 1.3; // caminhada lenta

const Camera = () => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const camera = useThree((s) => s.camera);
  const z = interpolate(frame, [0, durationInFrames - 1], [7.4, 6.6], {easing: Easing.inOut(Easing.sin)});
  camera.position.set(0.15, 1.45, z);
  camera.lookAt(0.15, 1.15, 0);
  return null;
};

export const TestScene = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const walk = frame / fps / CYCLE_SECONDS;
  const x = -2.25 + (walkDistance(walk) - walkDistance(0)) * PX_TO_M;

  return (
    <AbsoluteFill style={{background: `linear-gradient(${PALETTE.night}, ${PALETTE.shadow} 45%, #3D4A5E)`}}>
      <ThreeCanvas width={width} height={height} flat camera={{fov: 32}}>
        <Camera />
        <Street />
        <CharacterSprite
          x={x}
          z={0.2}
          state={{walk, amp: 1, expression: 'thoughtful', eyeOpen: blink(frame), breath: Math.sin((frame / fps) * Math.PI * 0.6)}}
        />
      </ThreeCanvas>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(8,10,16,0.72))'}} />
      <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 62}}>
        <div style={{font: '600 42px "Segoe UI", sans-serif', color: PALETTE.daylight, textShadow: '0 2px 10px #000, 0 0 3px #000'}}>
          Às vezes, uma pequena decisão pode mudar o rumo de uma vida.
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
