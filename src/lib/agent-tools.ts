/** The read-only tools this site offers to agents. Safe to import at build time. */
import type { WebMcpTool } from "webmcp-tools";

export const AGENT_INDEX_PATH = "/agent/index.json";

export interface AgentIndexEntry {
  id: string;
  type: "app" | "model" | "oss" | "log";
  title: string;
  summary: string;
  url: string;
  /** Lowercase text that queries match against. */
  text: string;
}

const TYPES: AgentIndexEntry["type"][] = ["app", "model", "oss", "log"];
const MAX_RESULTS = 50;

/** Every query word must appear. No query lists everything of that type. */
export const searchIndex = (
  index: AgentIndexEntry[],
  { query = "", type, limit = 10 }: SearchInput,
) => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = index.filter(
    (entry) =>
      (!type || entry.type === type) &&
      words.every((word) => entry.text.includes(word)),
  );
  return {
    total: matches.length,
    results: matches
      .slice(0, Math.max(1, Math.min(limit, MAX_RESULTS)))
      .map(({ id, type, title, summary, url }) => ({
        id,
        type,
        title,
        summary,
        url,
      })),
  };
};

interface SearchInput {
  query?: string;
  type?: AgentIndexEntry["type"];
  limit?: number;
}

const load = async (path: string) => {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response;
};

const loadIndex = async (): Promise<AgentIndexEntry[]> =>
  (await load(AGENT_INDEX_PATH)).json();

export const siteTools: WebMcpTool[] = [
  {
    name: "search_work",
    title: "Search work",
    description:
      "Search Quino Terrasa's apps, models, open-source contributions and log entries. Omit the query to list them.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Words that must all match." },
        type: { type: "string", enum: TYPES },
        limit: { type: "integer", minimum: 1, maximum: MAX_RESULTS },
      },
    },
    annotations: { readOnlyHint: true },
    execute: async (input) => searchIndex(await loadIndex(), input ?? {}),
  },
  {
    name: "get_work",
    title: "Get one item",
    description:
      "Details of one item returned by search_work: summary, status, stack and links.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string" } },
      required: ["id"],
    },
    annotations: { readOnlyHint: true },
    execute: async ({ id }) => {
      // Only ids from the index are ever turned into a request path.
      const entry = (await loadIndex()).find((item) => item.id === id);
      if (!entry) return { error: `No item with id "${String(id)}".` };

      const detail = await (
        await load(`/explorer/items/${entry.id}.json`)
      ).json();
      const {
        title,
        type,
        tagline,
        status,
        stack,
        links,
        date,
        proof,
        note,
        upstream,
      } = detail;
      return {
        title,
        type,
        summary: tagline,
        status,
        stack: stack.map((label: { value: string }) => label.value),
        links: links.map((link: { url: string }) => ({
          ...link,
          url: new URL(link.url, entry.url).href,
        })),
        date,
        proof,
        note,
        upstream,
        url: entry.url,
      };
    },
  },
  {
    name: "get_about",
    title: "About and contact",
    description:
      "Who Quino Terrasa is, their experience, and how to book a call or get in touch. Returns markdown.",
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: true },
    execute: async () => ({
      markdown: await (await load("/about.md")).text(),
    }),
  },
];
