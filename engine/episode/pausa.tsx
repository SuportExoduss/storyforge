import {AbsoluteFill, Freeze} from 'remotion';
import {PALETTE} from '../palette';
import {contexto, ramp, type Scenes, type Timeline} from './Episode';
import {panel} from './hud';

// Pausa do canal, obrigatória em todo vídeo (ver a skill criar-video): a cena anterior congela atrás do
// pedido de inscrição e da palavra para comentar. No script.py, a cena da pausa leva os marcadores
// '#pausa', '#comente' (fala da palavra) e '#play' (fala que retoma).

const Tela = ({f, comente, play, palavra, accent}: {f: number; comente: number; play: number; palavra: string; accent: string}) => (
  <AbsoluteFill style={{background: 'rgba(8,10,16,0.62)', alignItems: 'center', justifyContent: 'center', paddingBottom: 150, color: PALETTE.daylight, opacity: ramp(f, 0, 10)}}>
    <div style={{display: 'flex', gap: 34, height: 150, marginBottom: 40}}>
      {f >= play ? (
        <div style={{width: 0, height: 0, borderTop: '75px solid transparent', borderBottom: '75px solid transparent', borderLeft: `120px solid ${PALETTE.daylight}`}} />
      ) : (
        [0, 1].map((n) => <div key={n} style={{width: 46, borderRadius: 10, background: PALETTE.daylight}} />)
      )}
    </div>
    <div style={{...panel, padding: '22px 56px', fontSize: 58, fontWeight: 900}}>INSCREVA-SE NO CANAL E DEIXE O LIKE</div>
    <div style={{...panel, marginTop: 32, padding: '18px 56px', fontSize: 52, fontWeight: 800, borderBottom: `10px solid ${accent}`, opacity: ramp(f, comente, comente + 8), transform: `scale(${ramp(f, comente, comente + 10, 0.8, 1)})`}}>
      COMENTE: <span style={{color: PALETTE.warm}}>{palavra}</span>
    </div>
  </AbsoluteFill>
);

/** As cenas do episódio mais a da pausa: `comPausa(timeline, SCENES, 'SORVETE', IDENTIDADE.destaque)`. */
export const comPausa = (timeline: Timeline, scenes: Scenes, palavra: string, accent: string): Scenes => {
  const i = timeline.scenes.findIndex((s) => s.cues.some((c) => c.name === '#pausa'));
  if (i < 1) return scenes; // linha do tempo sem pausa
  const antes = timeline.scenes[i - 1];
  const parado = antes.duration - 12;
  return {
    ...scenes,
    [timeline.scenes[i].id]: (s) => {
      const d = scenes[antes.id]({...contexto(antes, parado), mouth: () => 0});
      return {
        bg: d.bg,
        cam: d.cam,
        world: <Freeze frame={antes.from + parado}>{d.world}</Freeze>,
        hud: <Tela f={s.f} comente={s.cue('#comente')} play={s.cue('#play')} palavra={palavra} accent={accent} />,
      };
    },
  };
};
