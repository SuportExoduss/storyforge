import type {CSSProperties, ReactNode} from 'react';
import {AbsoluteFill} from 'remotion';
import {PALETTE} from '../palette';
import {ramp} from './Episode';

// Sobreposições 2D comuns a todas as séries. O que é de uma série só fica na pasta dela.

export const panel: CSSProperties = {background: 'rgba(14,17,26,0.82)', borderRadius: 16, color: PALETTE.daylight, boxShadow: '0 12px 40px rgba(0,0,0,0.45)'};

export const NameTag = ({f, from, name, note}: {f: number; from: number; name: string; note: string}) => (
  <div style={{...panel, position: 'absolute', right: 110, top: 150, padding: '18px 38px', borderLeft: `10px solid ${PALETTE.warm}`, opacity: ramp(f, from, from + 8), transform: `translateX(${ramp(f, from, from + 12, 80, 0)}px)`}}>
    <div style={{fontSize: 64, fontWeight: 900}}>{name}</div>
    <div style={{fontSize: 32, color: PALETTE.warm}}>{note}</div>
  </div>
);

export const Label = ({f, from, children}: {f: number; from: number; children: ReactNode}) => (
  <AbsoluteFill style={{alignItems: 'center'}}>
    <div style={{...panel, marginTop: 70, padding: '14px 46px', fontSize: 56, fontWeight: 800, opacity: ramp(f, from, from + 8), transform: `scale(${ramp(f, from, from + 10, 0.8, 1)})`}}>{children}</div>
  </AbsoluteFill>
);

export const Flash = ({f, at}: {f: number; at: number[]}) => {
  const opacity = Math.max(0, ...at.map((t) => (f >= t && f < t + 6 ? 0.5 * (1 - (f - t) / 6) : 0)));
  return <AbsoluteFill style={{background: '#FFFFFF', opacity}} />;
};
