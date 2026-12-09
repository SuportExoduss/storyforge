import {Episode, type Timeline} from '../../../engine/episode/Episode';
import {IDENTIDADE} from '../identidade';
import {SCENES} from './scenes';
import timeline from './timeline.json';

export const TIMELINE = timeline as Timeline;

export const Video = () => (
  <Episode timeline={TIMELINE} scenes={SCENES} audio="audio/exemplo-01.wav" badge={`${IDENTIDADE.serie.toUpperCase()} · 1`} speakers={IDENTIDADE.falas} accent={IDENTIDADE.destaque} noBadge={['S02']} />
);
