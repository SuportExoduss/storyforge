import {PALETTE} from '../palette';

export type Clothes = {top: string; topFar: string; pants: string; pantsFar: string; shoe: string; longSleeve: boolean; tie?: boolean};

export type Character = {
  name: string;
  clothes: Clothes;
  hair: string;
  hairPath: string; // em coordenadas da cabeça; '' = sem cabelo visível
  hairBack?: string; // mechas atrás da cabeça
  skin?: string;
  skinFar?: string;
  scale?: number; // altura relativa ao padrão (1)
  brow?: string; // padrão: cor do cabelo
  mustache?: string;
  lashes?: boolean;
  tattoo?: boolean;
  acne?: boolean;
  stubble?: boolean;
  mask?: boolean; // meia no rosto
  cap?: string;
  helmet?: string;
  headlamp?: boolean; // faixa na testa com lanterna acesa
  glasses?: string; // cor da armação, com cordão
  shawl?: string; // xale sobre os ombros
  vest?: string; // colete aberto sobre a roupa, com faixa refletiva
  belly?: boolean;
};

export const clothes = (top: string, topFar: string, pants: string, pantsFar: string, extra: Partial<Clothes> = {}): Clothes => ({
  top, topFar, pants, pantsFar, shoe: '#3A302B', longSleeve: false, ...extra,
});

export const SUIT = clothes('#3A4256', '#2A3040', '#31384A', '#252B39', {shoe: '#17171A', longSleeve: true, tie: true});

// Cabelos prontos para montar elencos; o elenco de cada série fica em projects/<serie>/elenco.ts.
export const MESSY = 'M-114 14C-146 -74 -108 -140 -42 -144L-34 -168L-10 -146L18 -174L30 -146L68 -160L66 -134C110 -120 134 -76 122 -28L100 -76L88 -62L62 -100L42 -74L14 -104C-24 -76 -60 -60 -70 -16L-82 36L-96 18L-104 52Z';
export const SHORT = 'M-112 -6C-134 -100 -76 -140 6 -140C82 -140 126 -98 120 -42C92 -78 52 -92 4 -90C-46 -88 -76 -58 -82 6L-102 12Z';

/** Personagem neutro das cenas de teste. Não use num vídeo: cada série cria o próprio elenco. */
export const MODELO: Character = {name: 'Modelo', hair: '#2E2420', hairPath: SHORT, clothes: clothes('#6E7F73', '#556258', '#5A5F6B', '#444852')};
