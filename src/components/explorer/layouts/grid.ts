import type { LayoutFn } from "../types";

/** Port of prototype grid: columns by count, row-centered, cards 1.45:1. */
const grid: LayoutFn = ({ ids, width, height, mobile, filter }) => {
  const n = ids.length;
  const top = mobile ? (filter === "oss" ? 118 : 170) : 88;
  const bottom = filter === "oss" ? (mobile ? 196 : 234) : mobile ? 70 : 84;
  const aw = width - (mobile ? 20 : 120);
  const ah = height - top - bottom;
  const gx = mobile ? 10 : 24;
  const gy = mobile ? 30 : 42;
  const cols = Math.max(
    1,
    Math.min(n, mobile ? (n <= 8 ? 2 : 3) : n > 20 ? 7 : n > 8 ? 5 : 4),
  );
  const w = Math.min((aw - (cols - 1) * gx) / cols, mobile ? 170 : 240);
  const h = w / 1.45;
  const rows = Math.ceil(n / cols);
  const total = rows * h + (rows - 1) * gy;
  const y0 = top + 20 + Math.max(0, (ah - 20 - total) / 2);
  const placements: ReturnType<LayoutFn>["placements"] = {};
  ids.forEach((id, k) => {
    const r = Math.floor(k / cols);
    const inRow = Math.min(cols, n - r * cols);
    placements[id] = {
      x: width / 2 + ((k % cols) - (inRow - 1) / 2) * (w + gx),
      y: y0 + r * (h + gy) + h / 2,
      w,
      h,
      s: 1,
      o: 1,
      z: 1,
    };
  });
  return { placements, height: y0 + total + bottom + 30 };
};

export default grid;
