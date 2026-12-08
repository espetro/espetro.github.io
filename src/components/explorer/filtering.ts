import { normalizeExplorerKey } from "@lib/explorer/taxonomy";
import { cardMatchesQuery } from "./search";
import type { ExplorerCard, ExplorerState } from "./types";

const stars = (c: ExplorerCard) => (c.cover.kind === "oss" ? c.cover.stars : 0);

/** Cards that pass the current filter, tag chip and search. OSS sorts by stars. Owned by the filters package. */
export const visibleCards = (
  cards: ExplorerCard[],
  s: Pick<ExplorerState, "filter" | "tag" | "family" | "query">,
): ExplorerCard[] => {
  const chipKey = s.family ?? s.tag;
  const key = chipKey ? normalizeExplorerKey(chipKey) : null;
  const out = cards.filter((c) => {
    if (s.filter !== "all" && c.type !== s.filter) return false;
    if (key && !c.filterKeys.includes(key)) return false;
    return cardMatchesQuery(c, s.query);
  });
  if (s.filter === "oss") {
    out.sort((a, b) => stars(b) - stars(a));
  }
  return out;
};
