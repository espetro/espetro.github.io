import type { Placement } from "./types";

export interface VirtualWindow {
  /** scroll offset of the viewport inside the stage */
  scrollTop: number;
  /** visible height of the stage */
  viewportHeight: number;
  /** extra pixels mounted above and below the viewport */
  overscan?: number;
}

/**
 * Pure windowing for the grid: ids whose card vertically intersects the
 * scroll window plus overscan. Cards outside it are never mounted, so their
 * images are never requested.
 */
export const virtualIds = (
  ids: string[],
  placements: Record<string, Placement>,
  { scrollTop, viewportHeight, overscan = 0 }: VirtualWindow,
): string[] => {
  const top = scrollTop - overscan;
  const bottom = scrollTop + viewportHeight + overscan;
  return ids.filter((id) => {
    const p = placements[id];
    return p !== undefined && p.y + p.h / 2 > top && p.y - p.h / 2 < bottom;
  });
};
