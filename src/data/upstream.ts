// Hand-written facts about upstream repos. Counts and stars come from
// upstream.json, which `pnpm refresh:contributions` generates.
export interface UpstreamMeta {
  description: string;
  note: string;
  /** Contributor standing, only when it is high. */
  rank?: string;
  stack: string[];
  preview: string;
  /** Taller capture, loaded only when the item is opened. */
  tall?: string;
  avatar: string;
}

export interface UpstreamStats {
  repo: string;
  stars: number;
  merged: number;
  open: number;
  coAuthoredCommits: number;
}

export const UPSTREAM_META: Record<string, UpstreamMeta> = {
  "stablyai/orca": {
    description: "Run a fleet of coding agents with your own subscriptions.",
    note: "Parallel macOS helper builds, and CLI help before server startup.",
    stack: ["TypeScript"],
    preview: "/explorer/still/orca.webp",
    tall: "/explorer/tall/orca.webp",
    avatar: "/explorer/owners/orca.png",
  },
  "vercel-labs/scriptc": {
    description: "TypeScript-to-native compiler.",
    note: "Maintainers re-author the PRs and credit me as co-author.",
    rank: "#1 outside contributor",
    stack: ["TypeScript"],
    preview: "/explorer/oss/scriptc.webp",
    avatar: "/explorer/owners/vercel-labs.png",
  },
  "Effect-TS/effect": {
    description: "Build production-ready applications in TypeScript.",
    note: "DateTime fix so AOT compilers can prune Intl.",
    stack: ["TypeScript"],
    preview: "/explorer/oss/effect.webp",
    avatar: "/explorer/owners/Effect-TS.png",
  },
  "Alexays/Lilo": {
    description: "A WebKit Mac browser where your AI agents browse beside you.",
    note: "Agent readiness, ACP sign-in, menu bar mode.",
    rank: "top 3 contributor",
    stack: ["Swift"],
    preview: "/explorer/oss/lilo.webp",
    avatar: "/explorer/owners/Alexays.png",
  },
  "gridaco/grida": {
    description: "Grida, an open canvas.",
    note: "Native daemon probe and descriptor reads.",
    stack: ["TypeScript"],
    preview: "/explorer/oss/grida.webp",
    avatar: "/explorer/owners/gridaco.png",
  },
  "doop-design/doop": {
    description: "Multiplayer design canvas for humans and AI agents.",
    note: "Building the doop CLI as a native executable.",
    stack: ["TypeScript"],
    preview: "/explorer/oss/doop.webp",
    avatar: "/explorer/owners/doop-design.png",
  },
  "remorses/gpuix": {
    description: "GPUI bindings for native apps in React or Solid.",
    note: "Svelte adapter, tray API, system webview.",
    stack: ["Rust", "React"],
    preview: "/explorer/oss/gpuix.webp",
    avatar: "/explorer/owners/remorses.png",
  },
  "remorses/zed": {
    description: "Fork of the Zed editor, used by gpuix.",
    note: "A virtual tray test backend for GPUI.",
    stack: ["Rust"],
    preview: "/explorer/oss/zed.webp",
    avatar: "/explorer/owners/remorses.png",
  },
};
