import type { CardShape } from "../types";

/** Aspect ratios (w / h) each cover kind still reads well at. */
const RATIOS: Record<string, number[]> = {
  screenshot: [1.45, 1.6, 1.15, 1],
  oss: [1.45, 1.2, 1],
  poster: [0.8, 1, 1.45],
  note: [0.78, 1, 1.3],
};
const SCALES = [0.82, 1, 1, 1.18, 1.34];

/** Largest width and height factors a shape can reach, for fitting a layout. */
export const MAX_W = 1.34 * Math.sqrt(1.6 / 1.45);
export const MAX_H = 1.34 * Math.sqrt(1.45 / 0.78);

export const hash = (text: string): number => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++)
    h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
};

/** Same id, same shape, on the server and in every browser. */
export const cardShape = (id: string, kind: string): CardShape => {
  const h = hash(id);
  const ratios = RATIOS[kind] ?? RATIOS.screenshot;
  return {
    ratio: ratios[h % ratios.length],
    scale: SCALES[(h >>> 8) % SCALES.length],
  };
};

/** Box of one card: `base` is the width of a scale 1 card at 1.45:1. */
export const sizeOf = (base: number, shape?: CardShape) => {
  if (!shape) return { w: base, h: base / 1.45 };
  const w = base * shape.scale * Math.sqrt(shape.ratio / 1.45);
  return { w, h: w / shape.ratio };
};
