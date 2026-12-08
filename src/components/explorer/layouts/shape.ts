import { hash, sizeOf } from "./cardShape";
import type { LayoutInput, LayoutResult, Placement } from "../types";

export type ShapeKind = "smiley" | "heart";

type Pt = [number, number];

/** Shared viewport frame: same top/bottom insets as the prototype's frameRect. */
export const shapeFrame = ({
  width,
  height,
  mobile,
  filter,
}: Pick<LayoutInput, "width" | "height" | "mobile" | "filter">) => {
  const top = mobile ? (filter === "oss" ? 118 : 170) : 88;
  const bottom = filter === "oss" ? (mobile ? 196 : 234) : mobile ? 70 : 84;
  const aw = width - (mobile ? 20 : 120);
  const ah = height - top - bottom;
  return { cx: width / 2, cy: top + ah / 2, aw, ah };
};

/** Evenly spaced points along a closed or open path (prototype resample). */
export const resample = (path: Pt[], n: number, closed: boolean): Pt[] => {
  const pts = closed ? [...path, path[0]] : path;
  const len = [0];
  for (let i = 1; i < pts.length; i++)
    len.push(
      len[i - 1] +
        Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]),
    );
  const total = len[len.length - 1];
  return Array.from({ length: n }, (_, k) => {
    const d = total * (closed ? k / n : n === 1 ? 0.5 : k / (n - 1));
    let i = 1;
    while (i < len.length - 1 && len[i] < d) i++;
    const f = (d - len[i - 1]) / (len[i] - len[i - 1] || 1);
    return [
      pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f,
      pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f,
    ] as Pt;
  });
};

/** Prototype shape(): smiley outline, two eyes and a mouth, or a heart outline. */
export const shapePath = (kind: ShapeKind, n: number): Pt[] => {
  if (kind === "heart") {
    const path = Array.from({ length: 200 }, (_, i) => {
      const t = (i / 200) * Math.PI * 2;
      return [
        Math.pow(Math.sin(t), 3),
        -(
          13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t)
        ) /
          15 -
          0.12,
      ] as Pt;
    });
    return resample(path, n, true);
  }
  const eyes = n >= 36 ? 6 : n >= 14 ? 4 : Math.min(2, n);
  const mouth = n >= 14 ? Math.round((n - eyes) * 0.24) : Math.max(0, n - eyes);
  const ring = Math.max(0, n - eyes - mouth);
  const out = Array.from({ length: ring }, (_, k) => {
    const a = (k / ring) * Math.PI * 2 - Math.PI / 2;
    return [Math.cos(a), Math.sin(a)] as Pt;
  });
  const E: Pt[] =
    eyes === 6
      ? [-0.5, -0.28, -0.06].flatMap(
          (y) =>
            [
              [-0.32, y],
              [0.32, y],
            ] as Pt[],
        )
      : eyes === 4
        ? [
            [-0.32, -0.42],
            [0.32, -0.42],
            [-0.32, -0.16],
            [0.32, -0.16],
          ]
        : (
            [
              [-0.35, -0.3],
              [0.35, -0.3],
            ] as Pt[]
          ).slice(0, eyes);
  const arc = Array.from({ length: 60 }, (_, i) => {
    const a = ((150 - i * 2) * Math.PI) / 180;
    return [Math.cos(a) * 0.66, Math.sin(a) * 0.62 - 0.02] as Pt;
  });
  return [...out, ...E, ...(mouth ? resample(arc, mouth, false) : [])];
};

/** Shared placement math for the smiley and heart layouts (prototype shape branch). */
export const layoutShape = (
  kind: ShapeKind,
  input: LayoutInput,
): LayoutResult => {
  const { ids, mobile, shapes, zoom = 1, noise = 0 } = input;
  const n = ids.length;
  const { cx, cy, aw, ah } = shapeFrame(input);
  const fit = Math.min(1, Math.sqrt(26 / Math.max(n, 1)));
  const w = (mobile ? 46 : 92) * Math.max(fit, 0.76) * zoom;
  // shapes need to stay legible as an outline, so sizes vary half as much
  const sizes = ids.map((id) => {
    const shape = shapes?.[id];
    return sizeOf(
      w,
      shape && { ratio: shape.ratio, scale: 1 + (shape.scale - 1) * 0.5 },
    );
  });
  const maxW = Math.max(w, ...sizes.map((size) => size.w));
  const h = Math.max(w / 1.45, ...sizes.map((size) => size.h));
  const sx = mobile ? 1 : 1.2;
  const sy = mobile ? 1.22 : 1;
  const pts = shapePath(kind, n);
  const R = Math.min(
    (aw - maxW) / 2 / sx,
    (ah - h) / (kind === "heart" ? 1.9 : 2) / sy,
  );
  const placements: Record<string, Placement> = {};
  ids.forEach((id, k) => {
    placements[id] = {
      x: cx + pts[k][0] * R * sx + ((hash(id) % 21) - 10) * noise * 0.6,
      y: cy + pts[k][1] * R * sy + ((hash(id) % 17) - 8) * noise * 0.6,
      ...sizes[k],
      s: 1,
      o: 1,
      z: 1,
    };
  });
  return {
    placements,
    field: { x: cx, y: cy, w: R * sx * 2, h: R * sy * 2 },
  };
};
