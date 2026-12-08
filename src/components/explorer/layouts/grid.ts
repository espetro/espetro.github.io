import type { LayoutFn } from "../types";

/** Columns by count; each card drops into the shortest column (mixed heights). */
const grid: LayoutFn = ({ ids, width, height, mobile, filter, shapes }) => {
  const n = ids.length;
  const top = mobile ? (filter === "oss" ? 118 : 170) : 88;
  const bottom = filter === "oss" ? (mobile ? 196 : 234) : mobile ? 70 : 84;
  const aw = width - (mobile ? 20 : 120);
  const ah = height - top - bottom;
  const gx = mobile ? 10 : 24;
  const gy = mobile ? 16 : 28;
  const cols = Math.max(
    1,
    Math.min(n, mobile ? (n <= 8 ? 2 : 3) : n > 20 ? 6 : n > 8 ? 5 : 4),
  );
  const w = Math.min((aw - (cols - 1) * gx) / cols, mobile ? 170 : 240);
  const tops = new Array<number>(cols).fill(0);
  const placements: ReturnType<LayoutFn>["placements"] = {};
  ids.forEach((id) => {
    const col = tops.indexOf(Math.min(...tops));
    const h = w / (shapes?.[id]?.ratio ?? 1.45);
    placements[id] = {
      x: width / 2 + (col - (cols - 1) / 2) * (w + gx),
      y: tops[col] + h / 2,
      w,
      h,
      s: 1,
      o: 1,
      z: 1,
    };
    tops[col] += h + gy;
  });
  const total = Math.max(0, Math.max(...tops) - gy);
  const y0 = top + 20 + Math.max(0, (ah - 20 - total) / 2);
  for (const id of ids) placements[id].y += y0;
  return { placements, height: y0 + total + bottom + 30 };
};

export default grid;
