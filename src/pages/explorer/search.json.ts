import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { createExplorerData } from "@lib/explorer";

/** Static full-text index for the explorer search box. Fetched lazily on first open. */
export const GET: APIRoute = async () => {
  const [works, upstream, posts, notes] = await Promise.all([
    getCollection("works"),
    getCollection("upstream"),
    getCollection("posts"),
    getCollection("notes"),
  ]);
  const { details } = await createExplorerData({ works, upstream, posts, notes });
  const index = details.map((detail) => ({
    id: detail.id,
    text: `${detail.searchText} ${detail.filterKeys.join(" ")}`,
  }));

  return new Response(JSON.stringify(index), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
