import type { LayoutFn } from "../types";
import { shapeFrame } from "./shape";

/** Fibonacci sphere with depth scale and opacity (prototype positions() sphere branch). */
const sphere: LayoutFn = (input) => {
  const { ids, mobile, rot } = input;
  const n = ids.length;
  const { cx, cy, aw, ah } = shapeFrame(input);
  const w = mobile ? 52 : 100;
  const h = w / 1.45;
  const Rx = Math.min(aw / 2 - w * 0.6, ah * 0.62);
  const Ry = ah / 2 - h * 0.7;
  const placements: ReturnType<LayoutFn>["placements"] = {};
  ids.forEach((id, k) => {
    const y = 1 - (2 * (k + 0.5)) / n;
    const r = Math.sqrt(1 - y * y);
    const th = k * 2.39996 + rot;
    const z = Math.sin(th) * r;
    placements[id] = {
      x: cx + Math.cos(th) * r * Rx,
      y: cy + y * Ry,
      w,
      h,
      s: 0.74 + (z + 1) * 0.25,
      o: 0.35 + (z + 1) * 0.325,
      z: Math.round(z * 100) + 101,
      depth: z,
    };
  });
  return { placements };
};

export default sphere;
