import {SHORT, clothes, type Character} from '../../engine/character/cast';

// Elenco da série de exemplo. Conferir com a folha: npx remotion still engine/index.ts elenco-exemplo output/elenco.png
export const CAST = {
  bia: {
    name: 'Bia', hair: '#2B1B17', lashes: true, scale: 0.95, skin: '#C68E67', skinFar: '#A67552',
    hairPath: 'M-116 10C-166 -40 -140 -132 -72 -138C-52 -184 42 -188 66 -148C132 -152 164 -68 124 -18C104 -76 60 -96 6 -92C-48 -90 -80 -56 -86 8Z',
    clothes: clothes('#D9604F', '#B34B3D', '#3E4C63', '#303B4E'),
  },
  teco: {
    name: 'Teco', hair: '#8A4B2A', hairPath: SHORT, stubble: true, scale: 1.04,
    clothes: clothes('#4F7C8A', '#3C616C', '#7A6E5E', '#5F5548', {longSleeve: true}),
  },
} satisfies Record<string, Character>;
