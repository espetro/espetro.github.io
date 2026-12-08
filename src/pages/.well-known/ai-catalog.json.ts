import type { APIRoute } from "astro";
import { toAiCatalog } from "webmcp-tools/discovery";
import { AGENT_SKILL } from "@lib/agent-skill";
import { SITE } from "@consts";

export const GET: APIRoute = ({ site }) => {
  const catalog = toAiCatalog({
    domain: site!.hostname,
    displayName: SITE.TITLE,
    skills: [
      {
        name: AGENT_SKILL.name,
        displayName: AGENT_SKILL.title,
        description: AGENT_SKILL.description,
        url: new URL(AGENT_SKILL.path, site!).href,
        representativeQueries: [
          "What has Quino Terrasa built?",
          "Which open-source projects does Quino contribute to?",
          "How do I book a call with Quino?",
        ],
      },
    ],
  });

  return new Response(JSON.stringify(catalog), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
};
