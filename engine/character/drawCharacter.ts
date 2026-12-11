import {PALETTE} from '../palette';
import {MODELO, SUIT, type Character} from './cast';
import {EXPRESSIONS, type Expression} from './expressions';
import {step, walkPose, type Pt} from './pose';

const OUT = 6;
const HEAD = 'M-112 -20C-112 -112 -56 -128 8 -128C82 -128 120 -80 120 -6C120 76 76 122 18 122C-60 122 -112 70 -112 -20Z';

export type Ctx = CanvasRenderingContext2D;

/** Estados que a história acrescenta ao personagem; combináveis entre si. */
export type Look = {outfit?: 'suit'; blackEye?: boolean; bandage?: boolean};

export type PoseName = 'stand' | 'sit' | 'prone' | 'aim' | 'handsUp' | 'push' | 'run' | 'phone' | 'hold' | 'bust';
export type Prop = 'gun' | 'bag' | 'card' | 'phone' | 'paper' | 'keys' | 'mic' | 'mug' | 'blanket';

export type CharacterState = Look & {
  who?: Character;
  walk: number; // ciclos de caminhada
  amp: number; // 0 = parado
  expression: Expression;
  eyeOpen: number; // piscada
  breath: number; // -1..1
  pose?: PoseName;
  mouth?: number; // 0..1, vindo do áudio; undefined = só a expressão
  prop?: Prop;
  aim?: number; // ângulo do braço que aponta: π/2 = horizontal
  blanket?: string;
};

// Membro articulado: uma polilinha contornada, sem emendas nas juntas.
export const limb = (ctx: Ctx, pts: Pt[], width: number, color: string) => {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [w, c] of [[width + OUT * 2, PALETTE.outline], [width, color]] as const) {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.lineWidth = w;
    ctx.strokeStyle = c;
    ctx.stroke();
  }
};

// Forma em sintaxe de path SVG com contorno externo uniforme.
export const shape = (ctx: Ctx, d: string, fill: string) => {
  const path = new Path2D(d);
  ctx.lineJoin = 'round';
  ctx.lineWidth = OUT * 2;
  ctx.strokeStyle = PALETTE.outline;
  ctx.stroke(path);
  ctx.fillStyle = fill;
  ctx.fill(path);
};

export const line = (ctx: Ctx, d: string, width: number, color: string = PALETTE.outline) => {
  ctx.lineCap = 'round';
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke(new Path2D(d));
};

export const fill = (ctx: Ctx, d: string, color: string) => {
  ctx.fillStyle = color;
  ctx.fill(new Path2D(d));
};

export const oval = (x: number, y: number, rx: number, ry: number) =>
  `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;

const leg = (ctx: Ctx, hip: Pt, l: {knee: Pt; ankle: Pt}, dx: number, color: string, shoe: string) => {
  const move = (p: Pt) => ({x: p.x + dx, y: p.y});
  limb(ctx, [move(hip), move(l.knee), move(l.ankle)], 44, color);
  const {x, y} = move(l.ankle);
  shape(ctx, `M${x - 22} ${y - 6}L${x + 16} ${y - 6}Q${x + 54} ${y + 2} ${x + 52} ${y + 22}L${x - 24} ${y + 22}Z`, shoe);
};

const arm = (ctx: Ctx, shoulder: Pt, a1: number, a2: number, skin: string, sleeve: string, long: boolean, tattoo = false) => {
  const elbow = step(shoulder, a1, 100);
  const wrist = step(elbow, a2, 92);
  if (long) {
    limb(ctx, [shoulder, elbow, wrist], 36, sleeve);
  } else {
    limb(ctx, [shoulder, elbow, wrist], 28, skin);
    limb(ctx, [shoulder, step(shoulder, a1, 58)], 42, sleeve);
    if (tattoo) {
      const t = step(elbow, a2, 40);
      fill(ctx, oval(t.x, t.y, 9, 17), '#2F5560');
    }
  }
  const hand = step(wrist, a2, 16);
  shape(ctx, oval(hand.x, hand.y, 19, 22), skin);
  return hand;
};

const drawProp = (ctx: Ctx, prop: Prop, at: Pt, angle: number) => {
  ctx.save();
  ctx.translate(at.x, at.y);
  if (prop === 'gun') {
    ctx.rotate(Math.PI / 2 - angle);
    shape(ctx, 'M-14 -24H74V-4H14L4 34H-22L-12 -4Z', '#30343C');
    line(ctx, 'M-4 -17H66', 4, '#666D79');
  } else if (prop === 'bag') {
    shape(ctx, 'M-16 0L16 0Q10 18 24 28Q70 70 54 112Q40 134 0 134Q-44 134 -54 110Q-66 68 -24 28Q-8 18 -16 0Z', '#8D7B58');
    line(ctx, 'M-22 26H22', 8);
    line(ctx, 'M14 66Q-18 56 -14 76Q-12 86 4 90Q22 96 12 108Q2 116 -18 106M0 52V122', 7, '#F0E8D9');
  } else if (prop === 'card') {
    ctx.rotate(-0.12);
    shape(ctx, 'M-8 -96h76a8 8 0 0 1 8 8v102a8 8 0 0 1 -8 8h-76a8 8 0 0 1 -8 -8v-102a8 8 0 0 1 8 -8Z', '#FFF8EE');
    fill(ctx, 'M30 -66L52 -37L30 -8L8 -37Z', PALETTE.tension);
  } else if (prop === 'paper') {
    ctx.rotate(-0.1);
    shape(ctx, 'M-20 -62H92V18H-20Z', PALETTE.paper);
    line(ctx, 'M-4 -42H74M-4 -22H74M-4 -2H48', 5, '#8C8374');
  } else if (prop === 'blanket') {
    shape(ctx, 'M-44 -22Q26 -42 96 -20L90 92Q30 70 -36 94Z', '#5F6F9A');
    line(ctx, 'M-34 20Q28 2 90 20', 5, '#46547A');
  } else if (prop === 'keys') {
    line(ctx, oval(4, 16, 14, 14), 6, '#C9CDD4');
    line(ctx, 'M0 28L-10 62M10 28L22 60M-10 62h10M22 60h-10', 8, PALETTE.warm);
  } else if (prop === 'phone') {
    ctx.rotate(0.35);
    shape(ctx, 'M-14 -50Q10 -62 18 -40Q-2 -4 18 34Q10 56 -14 44Q-36 -2 -14 -50Z', '#2B2E35');
  } else if (prop === 'mic') {
    limb(ctx, [{x: 0, y: 10}, {x: 18, y: -44}], 12, '#2B2E35');
    shape(ctx, oval(24, -60, 23, 25), '#8C929C');
  } else {
    line(ctx, oval(38, -4, 14, 16), 10);
    shape(ctx, 'M-18 -34H34V22Q8 34 -18 22Z', PALETTE.daylight);
  }
  ctx.restore();
};

const head = (ctx: Ctx, cx: number, cy: number, c: Character, s: CharacterState) => {
  const e = EXPRESSIONS[s.expression];
  const skin = c.skin ?? PALETTE.skin;
  ctx.save();
  ctx.translate(cx, cy);
  if (s.expression === 'thoughtful' || s.expression === 'sad') ctx.rotate(0.07);

  if (c.hairBack) shape(ctx, c.hairBack, c.hair);
  shape(ctx, HEAD, skin);
  shape(ctx, oval(-60, 22, 18, 23), skin);
  line(ctx, 'M-63 12Q-50 20 -62 33', 5);
  if (c.hairPath) shape(ctx, c.hairPath, c.hair);

  const eyeOpen = e.eye * s.eyeOpen;
  for (const [x, side] of [[12, -1], [78, 1]] as const) {
    const bruised = s.blackEye && side === 1;
    if (bruised) fill(ctx, oval(x, 12, 29, 30), 'rgba(88,42,96,0.72)');
    const open = bruised ? eyeOpen * 0.55 : eyeOpen; // olho inchado fecha mais
    const ry = 20 * open;
    if (open < 0.2) {
      line(ctx, `M${x - 15} 10Q${x} 17 ${x + 15} 10`, 6);
    } else {
      shape(ctx, oval(x, 8, 16, ry), '#FFF8EE');
      fill(ctx, oval(x + 4, s.expression === 'thoughtful' ? 11 : 8, 8, Math.min(9, ry)), PALETTE.outline);
      if (c.lashes) line(ctx, `M${x + side * 13} ${8 - ry * 0.6}l${side * 11} -7`, 5);
    }
    const by = -32 + e.browY;
    const tilt = e.browTilt * 18;
    line(ctx, `M${x - side * 18} ${by + tilt}Q${x} ${by - 6} ${x + side * 18} ${by - tilt}`, c.lashes ? 7 : 10, c.brow ?? c.hair);
  }

  line(ctx, 'M52 24Q72 44 50 48', 5);
  if (c.stubble) fill(ctx, 'M-20 62Q10 128 44 118Q84 108 94 58Q70 100 40 96Q4 98 -20 62Z', 'rgba(40,28,20,0.32)');
  const my = 78;
  const corner = my - e.smile * 7;
  const speaking = (s.mouth ?? 0) > 0.06;
  const gape = speaking ? 0.2 + s.mouth! * 0.75 : s.mouth === undefined ? e.open : Math.min(e.open, 0.4);
  if (gape > 0.1) {
    shape(ctx, `M20 ${corner}Q42 ${my + e.smile * 8 - gape * 8} 66 ${corner}Q42 ${my + gape * 34 + e.smile * 12} 20 ${corner}Z`, '#6E2E2A');
  } else {
    line(ctx, `M22 ${corner}Q44 ${my + e.smile * 16} 64 ${corner}`, 6);
  }
  if (c.mustache) fill(ctx, 'M18 66Q30 52 46 58Q60 52 72 64Q58 64 46 66Q32 64 18 66Z', c.mustache);
  if (c.acne) for (const [x, y] of [[-24, 46], [-8, 62], [92, 48], [86, 66], [40, -58]]) fill(ctx, oval(x, y, 5, 5), '#B5614F');
  if (s.bandage) {
    ctx.save();
    ctx.translate(-14, 62);
    ctx.rotate(-0.55);
    shape(ctx, 'M-22 -10h44a10 10 0 0 1 0 20h-44a10 10 0 0 1 0 -20Z', PALETTE.paper);
    line(ctx, 'M-8 -9V9M8 -9V9', 3, PALETTE.concrete);
    ctx.restore();
  }
  if (c.mask) {
    shape(ctx, 'M-4 -126C-14 -178 -58 -188 -70 -152C-46 -164 -30 -146 -30 -124Z', '#7A5F48');
    fill(ctx, HEAD, 'rgba(105,74,50,0.42)');
  }
  if (c.glasses) {
    line(ctx, 'M-66 6Q-90 90 -40 150', 3, c.glasses); // cordão
    line(ctx, 'M-66 6L-6 4', 5, c.glasses);
    for (const x of [12, 78]) line(ctx, oval(x, 8, 24, 21), 5, c.glasses);
    line(ctx, 'M36 4Q45 -2 54 4', 5, c.glasses);
  }
  if (c.helmet) {
    shape(ctx, 'M-120 -40C-132 -176 126 -184 128 -44L158 -36L-134 -30Z', c.helmet);
    line(ctx, 'M4 -150V-46', 6, 'rgba(0,0,0,0.25)');
  }
  if (c.headlamp) {
    shape(ctx, 'M-112 -60Q4 -86 120 -64L120 -44Q4 -66 -112 -40Z', '#2B2B2E');
    shape(ctx, 'M96 -82H140V-28H96Z', '#3A3A3E');
    fill(ctx, oval(140, -55, 9, 18), '#FFF2B0');
  }
  if (c.cap) {
    shape(ctx, 'M-114 -66C-124 -160 108 -172 118 -76L150 -62L-108 -56Z', c.cap);
    fill(ctx, oval(34, -92, 12, 14), PALETTE.warm);
  }
  ctx.restore();
};

/**
 * Desenha um personagem em 3/4 voltado para a direita, com os pés na origem atual.
 * Em `prone` o corpo fica deitado, centrado na origem, com a cabeça à direita.
 */
export const drawCharacter = (ctx: Ctx, s: CharacterState) => {
  const c: Character = s.who ?? MODELO;
  const wear = s.outfit === 'suit' ? SUIT : c.clothes;
  const skin = c.skin ?? PALETTE.skin;
  const skinFar = c.skinFar ?? '#C4966F';
  const pose = s.pose ?? 'stand';
  const sitting = pose === 'sit';
  const moving = pose === 'stand' || pose === 'run' || pose === 'push';
  const walk = walkPose(s.walk, moving ? s.amp : 0);
  const p = sitting
    ? {hip: {x: 0, y: -178}, near: {knee: {x: 138, y: -170}, ankle: {x: 150, y: -24}}, far: {knee: {x: 132, y: -178}, ankle: {x: 146, y: -24}}}
    : walk;
  const hy = p.hip.y;
  const sy = hy - 200 + s.breath * 3;
  const front = c.belly ? `Q110 ${hy - 46} 48 ${hy + 16}` : `L48 ${hy + 16}`;

  const torso = () => {
    limb(ctx, [{x: 4, y: sy}, {x: 8, y: sy - 34}], 40, skinFar);
    shape(ctx, `M-48 ${hy + 16}L-62 ${sy + 36}Q-60 ${sy - 2} -22 ${sy - 8}L28 ${sy - 8}Q62 ${sy} 62 ${sy + 38}${front}Q0 ${hy + 32} -48 ${hy + 16}Z`, wear.top);
    if (wear.tie) {
      shape(ctx, `M-16 ${sy - 6}L10 ${sy + 96}L36 ${sy - 6}Z`, PALETTE.daylight);
      shape(ctx, `M3 ${sy + 4}H17L21 ${sy + 62}L10 ${sy + 78}L-1 ${sy + 62}Z`, PALETTE.tension);
    } else {
      line(ctx, `M-18 ${sy - 4}Q6 ${sy + 20} 30 ${sy - 4}`, 5);
    }
    if (c.vest) {
      shape(ctx, `M-50 ${hy + 8}L-62 ${sy + 36}Q-60 ${sy - 2} -24 ${sy - 8}L-4 ${sy + 40}L-6 ${hy + 22}Z`, c.vest);
      shape(ctx, `M50 ${hy + 12}L62 ${sy + 38}Q62 ${sy} 32 ${sy - 8}L22 ${sy + 40}L24 ${hy + 24}Z`, c.vest);
      fill(ctx, `M-56 ${hy - 50}L-6 ${hy - 46}V${hy - 32}L-56 ${hy - 36}Z`, '#E9E4DA');
      fill(ctx, `M24 ${hy - 44}L54 ${hy - 48}V${hy - 34}L24 ${hy - 30}Z`, '#E9E4DA');
    }
    if (c.shawl) shape(ctx, `M-66 ${sy + 44}Q-64 ${sy - 14} -22 ${sy - 14}L30 ${sy - 14}Q68 ${sy - 6} 68 ${sy + 44}Q40 ${sy + 120} 4 ${sy + 130}Q-36 ${sy + 110} -66 ${sy + 44}Z`, c.shawl);
  };

  ctx.save();
  ctx.scale(c.scale ?? 1, c.scale ?? 1);

  if (pose === 'prone') {
    ctx.save();
    ctx.translate(-350, -58);
    ctx.rotate(Math.PI / 2);
    leg(ctx, p.hip, p.far, 16, wear.pantsFar, wear.shoe);
    leg(ctx, p.hip, p.near, -16, wear.pants, wear.shoe);
    torso();
    ctx.restore();
    if (s.blanket) shape(ctx, 'M-380 4Q-390 -86 -300 -96Q-190 -128 -70 -112Q60 -150 190 -116Q218 -70 206 4Z', s.blanket);
    head(ctx, 288, -128, c, s);
    limb(ctx, [{x: 150, y: -66}, {x: 214, y: -14}, {x: 316, y: -16}], wear.longSleeve ? 36 : 28, wear.longSleeve ? wear.top : skin);
    if (!wear.longSleeve) limb(ctx, [{x: 150, y: -66}, {x: 192, y: -32}], 42, wear.top);
    shape(ctx, oval(338, -17, 22, 19), skin);
    ctx.restore();
    return;
  }

  if (pose === 'bust') {
    ctx.beginPath();
    ctx.rect(-300, sy - 380, 600, 470);
    ctx.clip();
    torso();
    head(ctx, 8, sy - 138, c, s);
    ctx.restore();
    return;
  }

  const lean = pose === 'push' ? 0.38 : pose === 'run' ? 0.2 : 0;
  const swing = (ankleX: number) => -ankleX / 260;
  let far: [number, number] = [swing(p.far.ankle.x) - 0.05, swing(p.far.ankle.x) + 0.23];
  let near: [number, number] = [swing(p.near.ankle.x) + 0.03, swing(p.near.ankle.x) + 0.31];
  const aim = s.aim ?? Math.PI / 2;
  if (pose === 'aim') [far, near] = [[aim - 0.35, aim + 0.15], [aim - 0.1, aim]];
  if (pose === 'handsUp') [far, near] = [[2.2, 3.0], [-2.2, -3.0]];
  if (pose === 'push') [far, near] = [[1.9, 1.95], [1.75, 2.05]];
  if (pose === 'run') [far, near] = [[far[0] * 2, far[0] * 2 + 1.5], [near[0] * 2, near[0] * 2 + 1.5]];
  if (pose === 'phone') [far, near] = [[0.05, 0.3], [-1.9, 2.55]];
  if (pose === 'hold') [far, near] = [[0.45, 1.7], [0.1, 1.75]];
  if (pose === 'sit') [far, near] = [[0.3, 1.45], s.prop ? [0.15, 1.8] : [0.25, 1.35]];

  const leaning = (draw: () => void) => {
    ctx.save();
    ctx.translate(0, hy);
    ctx.rotate(lean);
    ctx.translate(0, -hy);
    draw();
    ctx.restore();
  };

  leaning(() => arm(ctx, {x: 40, y: sy + 28}, far[0], far[1], skinFar, wear.topFar, wear.longSleeve));
  leg(ctx, p.hip, p.far, 16, wear.pantsFar, wear.shoe);
  leg(ctx, p.hip, p.near, -16, wear.pants, wear.shoe);
  leaning(() => {
    torso();
    head(ctx, 8, sy - 138, c, s);
    const hand = arm(ctx, {x: -34, y: sy + 30}, near[0], near[1], skin, wear.top, wear.longSleeve, c.tattoo);
    if (s.prop) drawProp(ctx, s.prop, hand, near[1]);
  });
  ctx.restore();
};
