import type {
  ExplorerCard,
  ExplorerDetail,
  ExplorerItemType,
} from "@lib/explorer/types";

export type { ExplorerCard, ExplorerDetail, ExplorerItemType };

export type LayoutId = "grid" | "sphere" | "smiley" | "heart";
export type FilterId = "all" | "app" | "model" | "oss" | "log";
export type ViewId = "home" | "focus";

export const LAYOUTS: LayoutId[] = ["grid", "sphere", "smiley", "heart"];
export const FILTERS: { id: FilterId; label: string }[] = [
  { id: "all", label: "all" },
  { id: "app", label: "apps" },
  { id: "model", label: "models" },
  { id: "oss", label: "oss" },
  { id: "log", label: "logs" },
];

export interface CardShape {
  ratio: number;
  scale: number;
}

/** Box around the whole field, center based. */
export interface Field {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Where one card sits, in stage pixels (center based). */
export interface Placement {
  x: number;
  y: number;
  w: number;
  h: number;
  /** scale, opacity, z-index */
  s: number;
  o: number;
  z: number;
  /** sphere only: -1 (back) to 1 (front) */
  depth?: number;
}

export interface LayoutInput {
  /** ids to place, already filtered and sorted */
  ids: string[];
  width: number;
  height: number;
  mobile: boolean;
  filter: FilterId;
  /** sphere rotation in radians */
  rot: number;
  /** per card shapes; uniform cards when absent */
  shapes?: Record<string, CardShape>;
  /** live field parameters (shape layouts) */
  zoom?: number;
  noise?: number;
  depth?: number;
}

export interface LayoutResult {
  field?: Field;
  placements: Record<string, Placement>;
  /** total scroll height, grid only */
  height?: number;
}

/** Pure function: no DOM, no React. Every layout module default-exports one. */
export type LayoutFn = (input: LayoutInput) => LayoutResult;

export interface ExplorerState {
  view: ViewId;
  layout: LayoutId;
  filter: FilterId;
  /** tag chip: the label clicked, and the tech family it resolved to */
  tag: string | null;
  family: string | null;
  /** full text search query (empty = off) */
  query: string;
  /** hovered or auto-highlighted card in the layout */
  selectedId: string | null;
  /** the opened item (view === "focus") */
  focusId: string | null;
  /** user picked a layout, stop the automatic rotation */
  pinned: boolean;
  /** sphere rotation */
  rot: number;
  /** field parameters, scrubbed from the frame labels */
  zoom: number;
  noise: number;
  depth: number;
  /** true while the loader overlay shows */
  loading: boolean;
}

/** Shapes the stage reports so other modules (heatmap, sticker) can react. */
export interface StageMetrics {
  width: number;
  height: number;
  mobile: boolean;
}

export const MOBILE_MAX = 600;
