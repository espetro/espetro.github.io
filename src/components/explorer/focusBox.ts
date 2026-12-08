import type { Placement } from "./types";

/** Space reserved above the card on mobile for the info block. */
export const FOCUS_INFO_BOTTOM = 246;

export interface FocusBox extends Placement {
  /** Top left corner and size of the card in stage pixels. */
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Where the opened card sits. Owned by the selected-view package.
 * The stage positions the opened card with this, and the selected view
 * overlays the tall capture on the very same rectangle.
 */
export const focusBox = (
  width: number,
  height: number,
  mobile: boolean,
): FocusBox => {
  if (!mobile) {
    const w = Math.max(220, Math.min(600, width - 640));
    const h = w / 1.45;
    const x = width / 2 + 36;
    const y = height / 2 + 6;
    return {
      x,
      y,
      w,
      h,
      s: 1,
      o: 1,
      z: 500,
      left: x - w / 2,
      top: y - h / 2,
      width: w,
      height: h,
    };
  }
  const w = Math.max(200, width - 40);
  const h = w / 1.45;
  const x = width / 2;
  const y = Math.max(height / 2, FOCUS_INFO_BOTTOM + h / 2);
  return {
    x,
    y,
    w,
    h,
    s: 1,
    o: 1,
    z: 500,
    left: x - w / 2,
    top: y - h / 2,
    width: w,
    height: h,
  };
};
