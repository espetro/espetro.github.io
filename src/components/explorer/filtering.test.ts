import { strict as assert } from "node:assert";
import { test } from "node:test";
import type { ExplorerCover } from "@lib/explorer/types";
import { visibleCards } from "./filtering.ts";
import type { ExplorerCard } from "./types.ts";

const image = { src: "", width: 1, height: 1 };

const poster: ExplorerCover = {
  kind: "poster",
  headline: "",
  label: "",
  palette: ["#000", "#111", "#fff"],
};

const card = (
  id: string,
  type: ExplorerCard["type"],
  filterKeys: string[],
  title = id,
): ExplorerCard => ({
  id,
  type,
  title,
  href: "#",
  detailHref: "#",
  cover: poster,
  filterKeys,
});

const oss = (id: string, stars: number): ExplorerCard => ({
  id,
  type: "oss",
  title: id,
  href: "#",
  detailHref: "#",
  cover: {
    kind: "oss",
    thumbnails: { small: image, grid: image },
    avatar: image,
    owner: "owner",
    stars,
  },
  filterKeys: ["oss"],
});

const state = (
  patch: Partial<Parameters<typeof visibleCards>[1]> = {},
): Parameters<typeof visibleCards>[1] => ({
  filter: "all",
  tag: null,
  family: null,
  query: "",
  ...patch,
});

const ids = (cards: ExplorerCard[]) => cards.map((c) => c.id);

test("type filter keeps only matching item types", () => {
  const cards = [
    card("app1", "app", ["app"]),
    card("model1", "model", ["model"]),
    card("log1", "log", ["log"]),
    card("app2", "app", ["app"]),
  ];
  assert.deepEqual(ids(visibleCards(cards, state({ filter: "app" }))), [
    "app1",
    "app2",
  ]);
  assert.deepEqual(ids(visibleCards(cards, state({ filter: "log" }))), ["log1"]);
  assert.equal(visibleCards(cards, state()).length, 4);
});

test("tag chip filters through the resolved family in filterKeys", () => {
  const cards = [
    card("react-app", "app", ["app", "react", "frontend"]),
    card("rust-app", "app", ["app", "rust", "systems"]),
    card("react-oss", "oss", ["oss", "react", "frontend"]),
  ];
  const out = visibleCards(
    cards,
    state({ tag: "React", family: "frontend" }),
  );
  assert.deepEqual(ids(out), ["react-app", "react-oss"]);
});

test("tag without a family still matches normalized filterKeys", () => {
  const cards = [
    card("a", "app", ["app", "r-shiny"]),
    card("b", "app", ["app", "swift"]),
  ];
  const out = visibleCards(cards, state({ tag: "R/Shiny" }));
  assert.deepEqual(ids(out), ["a"]);
});

test("oss filter sorts by stars descending, other filters keep order", () => {
  const cards = [oss("low", 5), oss("high", 100), oss("mid", 20)];
  assert.deepEqual(ids(visibleCards(cards, state({ filter: "oss" }))), [
    "high",
    "mid",
    "low",
  ]);
  const apps = [card("b", "app", ["app"]), card("a", "app", ["app"])];
  assert.deepEqual(ids(visibleCards(apps, state())), ["b", "a"]);
});

test("query matches title and filterKeys case-insensitively", () => {
  const cards = [
    card("one", "app", ["app", "react"], "Calca"),
    card("two", "app", ["app", "swift"], "Voce"),
    card("three", "model", ["model", "gguf"], "Kev"),
  ];
  assert.deepEqual(ids(visibleCards(cards, state({ query: "REACT" }))), [
    "one",
  ]);
  assert.deepEqual(ids(visibleCards(cards, state({ query: "  kev " }))), [
    "three",
  ]);
  assert.deepEqual(ids(visibleCards(cards, state({ query: "" }))), [
    "one",
    "two",
    "three",
  ]);
});
