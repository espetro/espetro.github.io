import type { LayoutFn, LayoutId } from "../types";
import grid from "./grid";
import heart from "./heart";
import smiley from "./smiley";
import sphere from "./sphere";

export const layoutFns: Record<LayoutId, LayoutFn> = {
  grid,
  sphere,
  smiley,
  heart,
};
