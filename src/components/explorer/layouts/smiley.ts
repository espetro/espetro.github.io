import type { LayoutFn } from "../types";
import { layoutShape } from "./shape";

/** Smiley layout: outline ring, eyes and mouth fitted to the stage (prototype port). */
const smiley: LayoutFn = (input) => layoutShape("smiley", input);

export default smiley;
