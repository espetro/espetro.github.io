import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  cardMatchesQuery,
  clearSearchIndex,
  searchIndexIds,
  searchTokens,
  setSearchIndex,
} from "./search.ts";

const card = (id: string, title = id, filterKeys: string[] = []) => ({
  id,
  title,
  filterKeys,
});

test("searchTokens folds case and diacritics", () => {
  assert.deepEqual(searchTokens("  São Paulo! "), ["sao", "paulo"]);
  assert.deepEqual(searchTokens("Café"), ["cafe"]);
  assert.deepEqual(searchTokens(""), []);
  assert.deepEqual(searchTokens("---"), []);
});

test("fallback matches title and filterKeys by token prefix", () => {
  const cards = [
    card("one", "Calca", ["app", "react"]),
    card("two", "Voce", ["app", "swift"]),
  ];
  assert.equal(cardMatchesQuery(cards[0], "REA"), true);
  assert.equal(cardMatchesQuery(cards[1], "rea"), false);
  assert.equal(cardMatchesQuery(cards[0], ""), true);
  assert.equal(cardMatchesQuery(cards[0], "app react"), true);
  assert.equal(cardMatchesQuery(cards[0], "app swift"), false);
});

test("fallback is case and diacritic insensitive", () => {
  const c = card("a", "São Jorge", []);
  assert.equal(cardMatchesQuery(c, "sao"), true);
  assert.equal(cardMatchesQuery(c, "SÃO"), true);
});

test("indexed entries match all tokens by prefix against search text", () => {
  setSearchIndex([
    { id: "a", text: "cauce local web search proxy rust mcp" },
    { id: "b", text: "voce voice notes swift" },
  ]);
  try {
    assert.equal(cardMatchesQuery(card("a"), "web proxy"), true);
    assert.equal(cardMatchesQuery(card("a"), "web rust"), true);
    assert.equal(cardMatchesQuery(card("a"), "web swift"), false);
    assert.equal(cardMatchesQuery(card("missing"), "web"), false);
    assert.equal(cardMatchesQuery(card("missing", "Web thing"), "web"), true);

    const ids = searchIndexIds("voice");
    assert.deepEqual([...ids], ["b"]);
    assert.equal(searchIndexIds("").size, 0);
  } finally {
    clearSearchIndex();
  }
});

test("index tokens are prefix matched per token", () => {
  setSearchIndex([{ id: "x", text: "forward deployed engineer tooling" }]);
  try {
    assert.equal(cardMatchesQuery(card("x"), "forw deploy"), true);
    assert.equal(cardMatchesQuery(card("x"), "engineer tool"), true);
    assert.equal(cardMatchesQuery(card("x"), "forw nope"), false);
  } finally {
    clearSearchIndex();
  }
});
