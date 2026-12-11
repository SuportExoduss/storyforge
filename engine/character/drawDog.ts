import {fill, limb, line, oval, shape, type Ctx} from './drawCharacter';

// Padrão: cachorro velho, preto e dourado (rottweiler com pastor alemão). Voltado para a direita.
export type DogCoat = {coat: string; far: string; tan: string; grey: string; scarf?: string};
const OLD: DogCoat = {coat: '#2A2523', far: '#1D1A19', tan: '#B98243', grey: '#9A8F86'};
let COAT = OLD.coat, FAR = OLD.far, TAN = OLD.tan, GREY = OLD.grey;

export type DogState = {pose: 'lie' | 'sit' | 'walk'; walk?: number; eyeOpen: number; breath: number; wag?: number; coat?: DogCoat};

const head = (ctx: Ctx, x: number, y: number, s: DogState) => {
  ctx.save();
  ctx.translate(x, y);
  if (s.coat?.scarf) {
    shape(ctx, 'M-58 24Q-6 74 46 40L52 66Q-4 104 -62 54Z', s.coat.scarf);
    if (s.pose !== 'lie') shape(ctx, 'M-30 66L-4 128L22 72Z', s.coat.scarf);
  }
  shape(ctx, 'M-44 -50Q-84 -44 -80 22Q-66 40 -46 14Z', FAR);
  shape(ctx, oval(0, 0, 62, 58), COAT);
  shape(ctx, 'M22 -8Q84 -12 98 12Q100 40 66 42Q30 46 14 26Z', TAN);
  fill(ctx, 'M52 8Q90 6 94 20Q80 34 56 28Z', GREY);
  shape(ctx, oval(94, 6, 15, 12), '#141211');
  line(ctx, 'M44 32Q62 40 84 30', 5);
  if (s.eyeOpen < 0.3) {
    line(ctx, 'M8 -14Q20 -6 32 -14', 6);
  } else {
    shape(ctx, oval(20, -14, 10, 11 * s.eyeOpen), '#FFF3E0');
    fill(ctx, oval(22, -13, 6, 7 * s.eyeOpen), '#1C130C');
  }
  fill(ctx, oval(18, -36, 11, 7), TAN);
  shape(ctx, 'M-20 -54Q-62 -66 -60 -8Q-56 34 -30 30Q-6 12 -4 -36Z', COAT);
  ctx.restore();
};

const paw = (ctx: Ctx, x: number, y: number) => shape(ctx, `M${x - 20} ${y}Q${x - 18} ${y - 24} ${x + 6} ${y - 22}Q${x + 34} ${y - 18} ${x + 32} ${y}Z`, TAN);

export const drawDog = (ctx: Ctx, s: DogState) => {
  ({coat: COAT, far: FAR, tan: TAN, grey: GREY} = s.coat ?? OLD);
  const b = s.breath * 3;
  const wag = Math.sin(s.wag ?? 0) * 26;
  if (s.pose === 'lie') {
    limb(ctx, [{x: -140, y: -44}, {x: -200, y: -30}, {x: -236, y: -20 - wag * 0.4}], 26, COAT);
    limb(ctx, [{x: 60, y: -26}, {x: 150, y: -14}], 28, FAR);
    shape(ctx, `M-170 -6Q-182 ${-112 - b} -80 ${-118 - b}Q20 ${-96 - b} 90 ${-110 - b}Q130 -84 116 -6Z`, COAT);
    shape(ctx, 'M-140 -6Q-158 -86 -82 -82Q-34 -62 -52 -6Z', COAT);
    paw(ctx, -64, -2);
    head(ctx, 124, -92 + b, s);
    limb(ctx, [{x: 80, y: -34}, {x: 176, y: -20}], 30, COAT);
    paw(ctx, 188, -2);
    return;
  }
  if (s.pose === 'sit') {
    limb(ctx, [{x: -96, y: -40}, {x: -150, y: -14}, {x: -190, y: -18 - wag}], 26, COAT);
    limb(ctx, [{x: 62, y: -150}, {x: 74, y: -14}], 30, FAR);
    shape(ctx, `M-126 -4Q-134 -96 -52 -130Q-8 -196 50 ${-222 - b}Q108 -206 100 -140L74 -90Q40 -20 -10 -4Z`, COAT);
    shape(ctx, 'M-112 -4Q-122 -92 -50 -94Q2 -72 -8 -4Z', COAT);
    fill(ctx, 'M60 -184Q106 -170 90 -118L62 -88Q46 -140 60 -184Z', TAN);
    paw(ctx, -14, -2);
    limb(ctx, [{x: 44, y: -150}, {x: 42, y: -14}], 32, COAT);
    paw(ctx, 48, -2);
    head(ctx, 82, -250 - b, s);
    return;
  }
  const t = (s.walk ?? 0) * Math.PI * 2;
  const step = (x: number, phase: number, color: string) => {
    const dx = Math.sin(t + phase) * 34;
    const up = Math.max(0, Math.cos(t + phase)) * 22;
    limb(ctx, [{x, y: -150}, {x: x + dx * 0.4 - 8, y: -82 - up * 0.5}, {x: x + dx, y: -18 - up}], 30, color);
    paw(ctx, x + dx, -2 - up);
  };
  step(-86, Math.PI, FAR);
  step(96, 0, FAR);
  limb(ctx, [{x: -130, y: -190}, {x: -186, y: -214}, {x: -212, y: -250 - wag}], 24, COAT);
  shape(ctx, `M-140 -128Q-166 ${-214 - b} -80 ${-218 - b}Q10 ${-196 - b} 80 ${-226 - b}Q150 -210 130 -138Q60 -100 -30 -122Q-100 -104 -140 -128Z`, COAT);
  fill(ctx, 'M104 -190Q138 -172 124 -138L96 -122Q86 -160 104 -190Z', TAN);
  step(-104, 0, COAT);
  step(76, Math.PI, COAT);
  head(ctx, 150, -236 - b, s);
};
