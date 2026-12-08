import assert from "node:assert/strict";
import { test } from "node:test";
import { searchIndex, siteTools, type AgentIndexEntry } from "./agent-tools";

const entry = (id: string, type: AgentIndexEntry["type"], text: string) => ({
  id,
  type,
  title: id,
  summary: id,
  url: `https://illo.fyi/${id}/`,
  text,
});
const index = [
  entry("a", "app", "rust search engine"),
  entry("b", "oss", "rust compiler"),
];

test("matches every word and filters by type", () => {
  assert.equal(searchIndex(index, { query: "Rust engine" }).total, 1);
  assert.equal(searchIndex(index, { type: "oss" }).results[0].id, "b");
  assert.equal(searchIndex(index, { limit: 1 }).results.length, 1);
  assert.equal("text" in searchIndex(index, {}).results[0], false);
});

test("tool names follow the WebMCP constraints", () => {
  const names = siteTools.map((tool) => tool.name);
  assert.equal(new Set(names).size, names.length);
  for (const name of names) assert.match(name, /^[A-Za-z0-9_.-]{1,128}$/);
});
