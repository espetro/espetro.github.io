import type { ExplorerDetail } from "./types";

const cache = new Map<string, Promise<ExplorerDetail>>();

/** Fetches /explorer/items/<id>.json once per id, then serves it from memory. */
export const loadDetail = (id: string): Promise<ExplorerDetail> => {
  let hit = cache.get(id);
  if (!hit) {
    hit = fetch(`/explorer/items/${encodeURIComponent(id)}.json`).then((r) => {
      if (!r.ok) throw new Error(`detail ${id}: ${r.status}`);
      return r.json() as Promise<ExplorerDetail>;
    });
    hit.catch(() => cache.delete(id));
    cache.set(id, hit);
  }
  return hit;
};
