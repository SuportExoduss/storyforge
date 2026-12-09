import {Fragment, type ComponentType} from 'react';
import {Composition, Still} from 'remotion';
import type {Character} from './character/cast';
import type {Timeline} from './episode/Episode';
import {CastSheet, CharacterSheet, VariantSheet} from './scenes/CharacterSheet';
import {TestScene} from './scenes/TestScene';

// Ninguém edita este arquivo para criar vídeo: o webpack acha sozinho
//   projects/<serie>/<episodio>/episodio.ts  (export const episode: Episode_)
//   projects/<serie>/elenco.ts               (export const CAST)
// `id` = SLUG do script.py. Nomes de série e de SLUG: só letras, números e hífen.
export type Episode_ = {id: string; video: ComponentType; timeline: Timeline; thumb: ComponentType};

type Context = {keys: () => string[]; (key: string): Record<string, unknown>};
declare const require: {context: (dir: string, deep: boolean, filter: RegExp) => Context};

const episodes = require.context('../projects', true, /^\.\/[^/]+\/[^/]+\/episodio\.ts$/);
const casts = require.context('../projects', true, /^\.\/[^/]+\/elenco\.ts$/);

export const Root = () => (
  <>
    {episodes.keys().map((key) => {
      const {id, video, timeline, thumb} = episodes(key).episode as Episode_;
      return (
        <Fragment key={id}>
          <Composition id={id} component={video} width={1920} height={1080} fps={timeline.fps} durationInFrames={timeline.durationInFrames} />
          <Still id={`${id}-miniatura`} component={thumb} width={1280} height={720} />
        </Fragment>
      );
    })}
    {casts.keys().map((key) => (
      <Still key={key} id={`elenco-${key.split('/')[1]}`} component={CastSheet} width={1920} height={1080} defaultProps={{cast: casts(key).CAST as Record<string, Character>}} />
    ))}
    <Composition id="TestScene" component={TestScene} width={1920} height={1080} fps={30} durationInFrames={90} />
    <Still id="CharacterSheet" component={CharacterSheet} width={1920} height={1080} />
    <Still id="VariantSheet" component={VariantSheet} width={1920} height={1080} />
  </>
);
