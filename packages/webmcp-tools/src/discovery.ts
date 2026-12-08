/**
 * Build-time helpers that advertise page tools to agents. In-page tools have no
 * registered catalog type, so they are described in an agent skill and the
 * skill is listed in an ARD catalog.
 */
import type { WebMcpTool } from "./index";

export interface SkillOptions {
  /** Lowercase, hyphenated skill id. */
  name: string;
  description: string;
  title: string;
  tools: readonly Pick<WebMcpTool, "name" | "description" | "inputSchema">[];
  /** Extra markdown, for example plain HTTP fallbacks. */
  extra?: string;
}

export const toSkillMarkdown = ({
  name,
  description,
  title,
  tools,
  extra,
}: SkillOptions): string =>
  [
    "---",
    `name: ${name}`,
    `description: ${JSON.stringify(description)}`,
    "---",
    "",
    `# ${title}`,
    "",
    description,
    "",
    "## WebMCP tools",
    "",
    "Pages of this site register these tools on `document.modelContext`.",
    "",
    ...tools.flatMap((tool) => [
      `### ${tool.name}`,
      "",
      tool.description,
      "",
      "```json",
      JSON.stringify(tool.inputSchema ?? { type: "object" }),
      "```",
      "",
    ]),
    ...(extra ? [extra.trim(), ""] : []),
  ].join("\n");

export interface CatalogSkill {
  name: string;
  displayName: string;
  description: string;
  url: string;
  /** 2 to 5 example requests this entry answers. */
  representativeQueries: string[];
}

export const toAiCatalog = ({
  domain,
  displayName,
  skills,
}: {
  domain: string;
  displayName: string;
  skills: CatalogSkill[];
}) => ({
  specVersion: "1.0",
  host: { displayName, identifier: `did:web:${domain}` },
  entries: skills.map(({ name, ...skill }) => ({
    identifier: `urn:air:${domain}:skills:${name}`,
    type: "application/agent-skills+md",
    ...skill,
  })),
});
