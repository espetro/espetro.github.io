import type { LayoutFn } from "../types";
import { layoutShape } from "./shape";

/** Heart layout: cards resampled along a heart outline (prototype port). */
const heart: LayoutFn = (input) => layoutShape("heart", input);

export default heart;
