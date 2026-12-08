import type { LayoutFn } from "../types";
import { hash, MAX_H, MAX_W, sizeOf } from "./cardShape";
import { shapeFrame } from "./shape";

/** -1..1, stable per id and axis. */
const jitter = (id: string, axis: string) =>
  (hash(id + axis) % 2001) / 1000 - 1;

/** Fibonacci sphere with depth scale and opacity (prototype positions() sphere branch). */
const sphere: LayoutFn = (input) => {
  const { ids, mobile, rot, shapes, zoom = 1, noise = 0, depth = 0.25 } = input;
  const n = ids.length;
  const { cx, cy, aw, ah } = shapeFrame(input);
  const base = (mobile ? 62 : 128) * (shapes ? 1 : 0.78) * zoom;
  const maxW = base * (shapes ? MAX_W : 1);
  const maxH = base * (shapes ? MAX_H / 1.45 : 1 / 1.45);
  const Rx = Math.max(0, Math.min(aw / 2 - maxW * 0.6, ah * 0.62) * zoom);
  const Ry = Math.max(0, (ah / 2 - maxH * 0.6) * zoom);
  const placements: ReturnType<LayoutFn>["placements"] = {};
  ids.forEach((id, k) => {
    const y = 1 - (2 * (k + 0.5)) / n;
    const r = Math.sqrt(1 - y * y);
    const th = k * 2.39996 + rot;
    const z = Math.sin(th) * r;
    placements[id] = {
      x: cx + Math.cos(th) * r * Rx + jitter(id, "x") * noise * base * 0.4,
      y: cy + y * Ry + jitter(id, "y") * noise * base * 0.25,
      ...sizeOf(base, shapes?.[id]),
      s: 0.99 + z * depth,
      o: 0.675 + z * 0.325,
      z: Math.round(z * 100) + 101,
      depth: z,
    };
  });
  return { placements, field: { x: cx, y: cy, w: Rx * 2, h: Ry * 2 } };
};

export default sphere;
