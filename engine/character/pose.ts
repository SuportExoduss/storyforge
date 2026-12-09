// Matemática pura do esqueleto: sem DOM, testável com `npm test`.
// Unidades em px do personagem; origem no chão; y cresce para baixo; +x é a frente.
export type Pt = {x: number; y: number};

export const THIGH = 150; // coxa e canela têm o mesmo tamanho
export const ANKLE = 24;
const LEG = THIGH * 2;
const SWING = 0.4;
const LIFT = 46;

export const step = (from: Pt, angle: number, len: number): Pt => ({
  x: from.x + Math.sin(angle) * len,
  y: from.y + Math.cos(angle) * len,
});

// Cinemática inversa de dois segmentos iguais, joelho sempre dobrado para a frente.
const knee = (hip: Pt, ankle: Pt): Pt => {
  const dx = ankle.x - hip.x;
  const dy = ankle.y - hip.y;
  const d = Math.hypot(dx, dy);
  const o = Math.sqrt(Math.max(0, THIGH ** 2 - (d / 2) ** 2));
  return {x: hip.x + dx / 2 + (dy / d) * o, y: hip.y + dy / 2 - (dx / d) * o};
};

// Meio passo atual (n) e posição dentro dele (u em [0, 0.5)).
export const halfStep = (t: number) => {
  const n = Math.floor(2 * t - 0.5);
  return {n, u: t - 0.25 - n / 2};
};

/** t em ciclos de caminhada; amp = 0 é parado. */
export const walkPose = (t: number, amp = 1) => {
  const {n, u} = halfStep(t);
  const a = SWING * amp * Math.cos(2 * Math.PI * u);
  const x = LEG * Math.sin(a);
  const hip = {x: 0, y: -ANKLE - LEG * Math.cos(a)};
  const stance = {x, y: -ANKLE};
  const swing = {x: -x, y: -ANKLE - LIFT * amp * Math.sin(2 * Math.PI * u)};
  const [near, far] = n % 2 === 0 ? [stance, swing] : [swing, stance];
  return {
    hip,
    near: {knee: knee(hip, near), ankle: near},
    far: {knee: knee(hip, far), ankle: far},
  };
};

/** Avanço do corpo que mantém o pé de apoio parado no chão. */
export const walkDistance = (t: number) => {
  const {n, u} = halfStep(t);
  const s = LEG * Math.sin(SWING);
  return 2 * s * n + s - LEG * Math.sin(SWING * Math.cos(2 * Math.PI * u));
};

export const blink = (frame: number) => ((frame + 70) % 100 < 4 ? 0.08 : 1);
