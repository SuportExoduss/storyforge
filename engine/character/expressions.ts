// browTilt > 0 baixa a ponta interna (raiva); < 0 levanta (tristeza).
export const EXPRESSIONS = {
  neutral: {label: 'Neutro', browY: 0, browTilt: 0, eye: 1, smile: 0, open: 0},
  happy: {label: 'Feliz', browY: -6, browTilt: 0, eye: 0.85, smile: 1, open: 0.45},
  sad: {label: 'Triste', browY: 2, browTilt: -0.4, eye: 0.75, smile: -0.8, open: 0},
  angry: {label: 'Raiva', browY: 10, browTilt: 0.45, eye: 0.7, smile: -0.6, open: 0},
  fear: {label: 'Medo', browY: -14, browTilt: -0.4, eye: 1.2, smile: -0.5, open: 0.4},
  surprised: {label: 'Surpresa', browY: -18, browTilt: 0, eye: 1.3, smile: 0, open: 1},
  tired: {label: 'Cansado', browY: 6, browTilt: -0.12, eye: 0.42, smile: -0.2, open: 0},
  thoughtful: {label: 'Pensativo', browY: -2, browTilt: -0.18, eye: 0.72, smile: -0.2, open: 0},
};

export type Expression = keyof typeof EXPRESSIONS;
