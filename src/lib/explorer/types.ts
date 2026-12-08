import type { TechFamilyId } from "./taxonomy";

export type ExplorerItemType = "app" | "model" | "oss" | "log";
export type ExplorerStatus =
  | "live"
  | "building"
  | "maintained"
  | "paused"
  | "archived";

export interface ExplorerImage {
  src: string;
  width: number;
  height: number;
}

export interface ExplorerThumbnails {
  /** About 160 px wide, for shape layouts. */
  small: ExplorerImage;
  /** Retina-sized for the largest grid cards. */
  grid: ExplorerImage;
}

export type ExplorerPosterPalette = [string, string, string];

export type ExplorerCover =
  | {
      kind: "screenshot";
      thumbnails: ExplorerThumbnails;
    }
  | {
      kind: "oss";
      thumbnails: ExplorerThumbnails;
      avatar: ExplorerImage;
      owner: string;
      stars: number;
      rank?: string;
    }
  | {
      kind: "poster";
      headline: string;
      label: string;
      palette: ExplorerPosterPalette;
    }
  | {
      kind: "note";
      date: string;
      projectName?: string;
    };

/** The small, serializable shape needed to mount and filter one card. */
export interface ExplorerCard {
  id: string;
  type: ExplorerItemType;
  title: string;
  href: string;
  detailHref: string;
  cover: ExplorerCover;
  filterKeys: string[];
}

export interface ExplorerLink {
  label: string;
  url: string;
  kind: "primary" | "source" | "page" | "external";
}

export interface ExplorerStackLabel {
  value: string;
  family?: TechFamilyId;
}

export interface ExplorerContributionPull {
  title: string;
  url: string;
  state: "merged" | "open";
  credit: string;
  updatedAt: string;
}

export interface ExplorerUpstreamStats {
  stars: number;
  merged: number;
  open: number;
  coAuthoredCommits: number;
  rank?: string;
  recentPulls: ExplorerContributionPull[];
}

/** The complete serializable shape fetched when a card is opened. */
export interface ExplorerDetail extends ExplorerCard {
  tagline: string;
  status?: ExplorerStatus;
  surface?: string;
  stack: ExplorerStackLabel[];
  traits: string[];
  families: TechFamilyId[];
  links: ExplorerLink[];
  repo?: string;
  owner?: string;
  upstream?: ExplorerUpstreamStats;
  tallImage?: ExplorerImage;
  hero?: {
    value: string;
    label: string;
  };
  note?: string;
  proof?: string;
  date?: string;
  logKind?: "post" | "note";
  project?: {
    id: string;
    name: string;
    href: string;
  };
  searchText: string;
}

export interface ExplorerHeatmapCell {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface ExplorerData {
  cards: ExplorerCard[];
  details: ExplorerDetail[];
  heatmap: ExplorerHeatmapCell[];
}
