import { useSyncExternalStore } from "react";
import type { ExplorerCard } from "./types";

export interface SearchEntry {
  id: string;
  text: string;
}

/** Case and diacritic insensitive fold: "São" and "sao" become the same tokens. */
export const foldSearchText = (value: string) =>
  value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const TOKEN_SPLIT = /[^\p{L}\p{N}]+/u;

export const searchTokens = (value: string): string[] =>
  foldSearchText(value).split(TOKEN_SPLIT).filter(Boolean);

type SearchableCard = Pick<ExplorerCard, "id" | "title" | "filterKeys">;

let indexTokens = new Map<string, Set<string>>();
let indexVersion = 0;
const listeners = new Set<() => void>();
let indexPromise: Promise<void> | null = null;

const notify = () => {
  indexVersion += 1;
  listeners.forEach((l) => l());
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Bumps whenever the lazy search index (re)loads so memoized filters recompute. */
export const useSearchVersion = (): number =>
  useSyncExternalStore(
    subscribe,
    () => indexVersion,
    () => 0,
  );

/** Installs the index entries (also used by tests). */
export const setSearchIndex = (entries: SearchEntry[]) => {
  indexTokens = new Map(
    entries.map((entry) => [entry.id, new Set(searchTokens(entry.text))]),
  );
  notify();
};

export const clearSearchIndex = () => {
  indexTokens = new Map();
  notify();
};

/** Fetches /explorer/search.json once, on first use. Safe to call repeatedly. */
export const loadSearchIndex = (): Promise<void> => {
  indexPromise ??= fetch("/explorer/search.json")
    .then((res) => {
      if (!res.ok) throw new Error(`search index ${res.status}`);
      return res.json() as Promise<SearchEntry[]>;
    })
    .then(setSearchIndex)
    .catch(() => {
      indexPromise = null;
    });
  return indexPromise;
};

const tokenMatches = (haystack: Set<string>, token: string) => {
  for (const word of haystack) {
    if (word.startsWith(token)) return true;
  }
  return false;
};

/**
 * True when every query token prefix-matches the card's indexed search text.
 * Before the index arrives (or for ids missing from it) falls back to
 * title/filterKeys token matching.
 */
export const cardMatchesQuery = (
  card: SearchableCard,
  query: string,
): boolean => {
  const tokens = searchTokens(query);
  if (tokens.length === 0) return true;
  const indexed = indexTokens.get(card.id);
  const haystack =
    indexed ??
    new Set(searchTokens(`${card.title} ${card.filterKeys.join(" ")}`));
  return tokens.every((token) => tokenMatches(haystack, token));
};

/** Ids matching the query against the loaded index only (empty set before load). */
export const searchIndexIds = (query: string): Set<string> => {
  const tokens = searchTokens(query);
  const out = new Set<string>();
  if (tokens.length === 0) return out;
  for (const [id, haystack] of indexTokens) {
    if (tokens.every((token) => tokenMatches(haystack, token))) out.add(id);
  }
  return out;
};
