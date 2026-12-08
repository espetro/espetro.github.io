import type { APIRoute } from "astro";
import { toSkillMarkdown } from "webmcp-tools/discovery";
import { AGENT_SKILL } from "@lib/agent-skill";
import { AGENT_INDEX_PATH, siteTools } from "@lib/agent-tools";

export const GET: APIRoute = ({ site }) => {
  const url = (path: string) => new URL(path, site!).href;
  const skill = toSkillMarkdown({
    ...AGENT_SKILL,
    tools: siteTools,
    extra: [
      "## Without a browser",
      "",
      `- [Overview](${url("/llms.txt")}) and [full text](${url("/llms-full.txt")})`,
      `- [About and contact](${url("/about.md")})`,
      `- [Index of all items, JSON](${url(AGENT_INDEX_PATH)})`,
      `- [Log feed, RSS](${url("/rss.xml")})`,
    ].join("\n"),
  });

  return new Response(skill, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
};
