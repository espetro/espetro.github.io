import type { LayoutFn } from "../types";
import grid from "./grid";

/** STUB: owned by the heart package. Falls back to the grid until then. */
const heart: LayoutFn = (input) => grid(input);

export default heart;
