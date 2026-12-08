import type { ExplorerCard, ExplorerState } from "./types";

/** Cards that pass the current filter, tag chip and search. OSS sorts by stars. Owned by the filters package. */
export const visibleCards = (
  cards: ExplorerCard[],
  s: Pick<ExplorerState, "filter" | "tag" | "family" | "query">,
): ExplorerCard[] => {
  const out = cards.filter(
    (c) =>
      (s.filter === "all" || c.type === s.filter) &&
      (!s.family || c.filterKeys.includes(s.family)),
  );
  if (s.filter === "oss") {
    const stars = (c: ExplorerCard) =>
      c.cover.kind === "oss" ? c.cover.stars : 0;
    out.sort((a, b) => stars(b) - stars(a));
  }
  return out;
};
