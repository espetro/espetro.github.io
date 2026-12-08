import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  clearDetailCache,
  getCachedDetail,
  loadDetail,
  prefetchDetail,
  prefetchNeighbors,
} from "./detail";
import type { ExplorerDetail } from "./types";

const detail = (id: string): ExplorerDetail =>
  ({
    id,
    type: "app",
    title: id,
    href: `/projects/${id}/`,
    detailHref: `/explorer/items/${id}.json`,
    cover: {
      kind: "poster",
      headline: id,
      label: "work",
      palette: ["#2f4bff", "#8a5bff", "#fff"],
    },
    filterKeys: ["app"],
    tagline: "",
    stack: [],
    traits: [],
    families: [],
    links: [],
    searchText: id,
  }) as ExplorerDetail;

const withFetch = (
  run: (calls: string[]) => Promise<void>,
  respond?: (id: string) => Promise<ExplorerDetail>,
) => {
  const calls: string[] = [];
  const original = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    const id = decodeURIComponent(
      url.replace("/explorer/items/", "").replace(".json", ""),
    );
    calls.push(id);
    if (respond) return { ok: true, json: async () => respond(id) } as Response;
    if (id === "broken") return { ok: false, status: 500 } as Response;
    return { ok: true, json: async () => detail(id) } as Response;
  }) as typeof fetch;
  return run(calls).finally(() => {
    globalThis.fetch = original;
  });
};

afterEach(() => {
  clearDetailCache();
});

describe("detail cache", () => {
  it("fetches once and serves the rest from memory", async () => {
    await withFetch(async (calls) => {
      const first = await loadDetail("calca");
      const second = await loadDetail("calca");
      assert.equal(first.title, "calca");
      assert.equal(second.title, "calca");
      assert.deepEqual(calls, ["calca"]);
      assert.equal(getCachedDetail("calca")?.id, "calca");
    });
  });

  it("shares one request between concurrent callers", async () => {
    await withFetch(async (calls) => {
      const [a, b] = await Promise.all([
        loadDetail("calca"),
        loadDetail("calca"),
      ]);
      assert.equal(a.id, b.id);
      assert.deepEqual(calls, ["calca"]);
    });
  });

  it("retries after a failure and forgets the broken promise", async () => {
    await withFetch(async (calls) => {
      await assert.rejects(() => loadDetail("broken"));
      assert.equal(getCachedDetail("broken"), undefined);
      await assert.rejects(() => loadDetail("broken"));
      assert.deepEqual(calls, ["broken", "broken"]);
    });
  });

  it("prefetch warms the cache without waiting", async () => {
    await withFetch(async (calls) => {
      prefetchDetail("calca");
      assert.deepEqual(calls, ["calca"]);
      await loadDetail("calca");
      assert.deepEqual(calls, ["calca"]);
    });
  });

  it("prefetches the neighbours of the opened item", async () => {
    await withFetch(async (calls) => {
      prefetchNeighbors("b", ["a", "b", "c"]);
      assert.deepEqual(calls.sort(), ["a", "c"]);
    });
  });

  it("keeps the neighbours quiet when the item is alone", async () => {
    await withFetch(async (calls) => {
      prefetchNeighbors("a", ["a"]);
      assert.deepEqual(calls, []);
    });
  });
});
