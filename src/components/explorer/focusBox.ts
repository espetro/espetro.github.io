import type { Placement } from "./types";

/** Where the opened card sits. Owned by the selected-view package. */
export const focusBox = (
  width: number,
  height: number,
  mobile: boolean,
): Placement => {
  if (!mobile) {
    const w = Math.min(600, width - 640);
    const h = w / 1.45;
    return { x: width / 2 + 36, y: height / 2 + 6, w, h, s: 1, o: 1, z: 500 };
  }
  const w = width - 40;
  const h = w / 1.45;
  return {
    x: width / 2,
    y: Math.max(height / 2, 240 + h / 2),
    w,
    h,
    s: 1,
    o: 1,
    z: 500,
  };
};
