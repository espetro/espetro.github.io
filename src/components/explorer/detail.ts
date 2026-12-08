import type { ExplorerDetail } from "./types";

/** Resolved details, kept in memory for the whole session. */
const cache = new Map<string, ExplorerDetail>();
/** Requests in flight, so the same item is never fetched twice at once. */
const inflight = new Map<string, Promise<ExplorerDetail>>();

/** The detail of an item, if it was already fetched. */
export const getCachedDetail = (id: string): ExplorerDetail | undefined =>
  cache.get(id);

/**
 * Fetches /explorer/items/<id>.json once per id, then serves it from memory.
 * Concurrent calls for the same id share one request.
 */
export const loadDetail = (id: string): Promise<ExplorerDetail> => {
  const hit = cache.get(id);
  if (hit) return Promise.resolve(hit);

  const pending = inflight.get(id);
  if (pending) return pending;

  const request = fetch(`/explorer/items/${encodeURIComponent(id)}.json`)
    .then((response) => {
      if (!response.ok) throw new Error(`detail ${id}: ${response.status}`);
      return response.json() as Promise<ExplorerDetail>;
    })
    .then((detail) => {
      cache.set(id, detail);
      inflight.delete(id);
      return detail;
    })
    .catch((error: unknown) => {
      inflight.delete(id);
      throw error;
    });

  inflight.set(id, request);
  return request;
};

/** Warms the cache for an item without waiting for it. Failures stay quiet. */
export const prefetchDetail = (id: string): void => {
  if (!id || cache.has(id) || inflight.has(id)) return;
  void loadDetail(id).catch(() => undefined);
};

/** Warms the neighbours of the opened item, so stepping feels instant. */
export const prefetchNeighbors = (id: string, ids: string[]): void => {
  const at = ids.indexOf(id);
  if (at < 0 || ids.length < 2) return;
  prefetchDetail(ids[(at - 1 + ids.length) % ids.length]);
  prefetchDetail(ids[(at + 1) % ids.length]);
};

/** Drops every cached detail. Used by tests. */
export const clearDetailCache = (): void => {
  cache.clear();
  inflight.clear();
};
