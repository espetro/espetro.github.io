import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import type { AgentIndexEntry } from "@lib/agent-tools";
import { createExplorerData } from "@lib/explorer";

const SUMMARY_LENGTH = 200;

/** Compact index behind the search_work tool. Fetched only when a tool runs. */
export const GET: APIRoute = async ({ site }) => {
  const [works, upstream, posts, notes] = await Promise.all([
    getCollection("works"),
    getCollection("upstream"),
    getCollection("posts"),
    getCollection("notes"),
  ]);
  const { details } = await createExplorerData({
    works,
    upstream,
    posts,
    notes,
  });
  const index: AgentIndexEntry[] = details.map((detail) => ({
    id: detail.id,
    type: detail.type,
    title: detail.title,
    summary: detail.tagline.slice(0, SUMMARY_LENGTH),
    url: new URL(detail.href, site!).href,
    text: `${detail.searchText} ${detail.filterKeys.join(" ")}`.toLowerCase(),
  }));

  return new Response(JSON.stringify(index), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
};
