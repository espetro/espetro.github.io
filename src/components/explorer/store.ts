import { useSyncExternalStore } from "react";
import type { ExplorerState } from "./types";

const initial: ExplorerState = {
  view: "home",
  layout: "sphere",
  filter: "all",
  tag: null,
  family: null,
  query: "",
  selectedId: null,
  focusId: null,
  pinned: false,
  rot: 0.4,
  zoom: 1,
  noise: 0.22,
  depth: 0.25,
  loading: false,
};

let state: ExplorerState = initial;
const listeners = new Set<() => void>();

export const getState = () => state;

export const setState = (patch: Partial<ExplorerState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Whole state snapshot (stable object). Destructure what you need. */
export const useExplorer = (): ExplorerState =>
  useSyncExternalStore(subscribe, getState, () => initial);
