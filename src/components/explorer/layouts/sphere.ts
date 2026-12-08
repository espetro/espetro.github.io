import type { LayoutFn } from "../types";
import grid from "./grid";

/** STUB: owned by the sphere package. Falls back to the grid until then. */
const sphere: LayoutFn = (input) => grid(input);

export default sphere;
