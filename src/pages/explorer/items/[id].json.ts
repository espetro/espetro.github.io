import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { createExplorerData, type ExplorerDetail } from "@lib/explorer";

export async function getStaticPaths() {
  const [works, upstream, posts, notes] = await Promise.all([
    getCollection("works"),
    getCollection("upstream"),
    getCollection("posts"),
    getCollection("notes"),
  ]);
  const explorer = await createExplorerData({ works, upstream, posts, notes });

  return explorer.details.map((detail) => ({
    params: { id: detail.id },
    props: { detail },
  }));
}

export const GET: APIRoute<{ detail: ExplorerDetail }> = ({ props }) =>
  new Response(JSON.stringify(props.detail), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
