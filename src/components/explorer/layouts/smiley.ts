import type { LayoutFn } from "../types";
import grid from "./grid";

/** STUB: owned by the smiley package. Falls back to the grid until then. */
const smiley: LayoutFn = (input) => grid(input);

export default smiley;
