import assert from "node:assert/strict";
import { test } from "node:test";
import { toAiCatalog, toSkillMarkdown } from "./discovery";
import { registerTools, type WebMcpTool } from "./index";

const tool = (name: string): WebMcpTool => ({
  name,
  description: `Run ${name}`,
  execute: () => name,
});

test("is a no-op without a model context", async () => {
  const registration = registerTools([tool("a")]);
  assert.equal(registration.supported, false);
  assert.deepEqual(await registration.ready, []);
});

test("registers each tool and unregisters through the signal", async () => {
  const signals: AbortSignal[] = [];
  const registration = registerTools([tool("a"), tool("b")], {
    context: {
      registerTool: (_, options) => void signals.push(options!.signal!),
    },
  });
  assert.deepEqual(await registration.ready, ["a", "b"]);
  registration.unregister();
  assert.ok(signals.every((signal) => signal.aborted));
});

test("one rejected tool does not block the others", async () => {
  const failed: string[] = [];
  const registration = registerTools([tool("bad"), tool("good")], {
    context: {
      registerTool: (candidate) => {
        if (candidate.name === "bad") throw new Error("duplicate");
      },
    },
    onError: (_, candidate) => failed.push(candidate.name),
  });
  assert.deepEqual(await registration.ready, ["good"]);
  assert.deepEqual(failed, ["bad"]);
});

test("describes tools in a skill and lists the skill in a catalog", () => {
  const skill = toSkillMarkdown({
    name: "browse",
    description: "Browse: the site",
    title: "Browse",
    tools: [tool("a")],
  });
  assert.match(skill, /^---\nname: browse\ndescription: "Browse: the site"\n/);
  assert.match(skill, /### a\n\nRun a/);

  const catalog = toAiCatalog({
    domain: "example.com",
    displayName: "Example",
    skills: [
      {
        name: "browse",
        displayName: "Browse",
        description: "Browse",
        url: "https://example.com/SKILL.md",
        representativeQueries: ["one", "two"],
      },
    ],
  });
  assert.equal(
    catalog.entries[0].identifier,
    "urn:air:example.com:skills:browse",
  );
});
