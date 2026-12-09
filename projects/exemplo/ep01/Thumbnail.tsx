import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill} from 'remotion';
import {CharacterSprite} from '../../../engine/character/CharacterSprite';
import {Kitchen} from '../../../engine/environment/sets';
import {PALETTE} from '../../../engine/palette';
import {CAST} from '../elenco';
import {IDENTIDADE} from '../identidade';
import {Toast} from './Toast';

// Miniatura do YouTube (1280×720).
export const Thumbnail = () => (
  <AbsoluteFill style={{background: '#7FB6E0', fontFamily: '"Segoe UI", sans-serif'}}>
    <ThreeCanvas width={1280} height={720} flat camera={{fov: 32, position: [0, 1.38, 2.7], rotation: [0, 0, 0]}}>
      <Kitchen morning />
      <CharacterSprite x={-0.8} z={0} light="indoor" state={{who: CAST.bia, walk: 0, amp: 0, expression: 'surprised', eyeOpen: 1, breath: 0, mouth: 0.4}} />
    </ThreeCanvas>
    <AbsoluteFill style={{background: 'linear-gradient(90deg, transparent 38%, rgba(8,10,16,0.82) 62%)'}} />
    <div style={{position: 'absolute', right: 90, top: 60, transform: 'rotate(6deg)'}}>
      <Toast size={430} text="NÃO SAIA DE CASA" />
    </div>
    <div style={{position: 'absolute', right: 70, bottom: 50, fontSize: 92, fontWeight: 900, color: PALETTE.warm, textShadow: '0 6px 24px #000'}}>QUEM DISSE?</div>
    <div style={{position: 'absolute', left: 36, bottom: 34, padding: '8px 22px', borderRadius: 10, background: 'rgba(14,17,26,0.85)', color: PALETTE.daylight, fontSize: 38, fontWeight: 900, borderLeft: `10px solid ${IDENTIDADE.destaque}`}}>
      {IDENTIDADE.serie.toUpperCase()} · 1
    </div>
  </AbsoluteFill>
);
