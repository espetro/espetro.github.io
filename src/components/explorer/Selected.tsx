import { useEffect, useState } from "react";
import { loadDetail } from "./detail";
import { setState, useExplorer } from "./store";
import type { ExplorerCard, ExplorerDetail } from "./types";

/**
 * STUB: owned by the selected-view package. Info block, labels, note, stamp, prev/close/next.
 * Props: `ids` is the current filtered order, for previous/next.
 */
export default function Selected({
  cards,
  ids,
}: {
  cards: ExplorerCard[];
  ids: string[];
}) {
  const { focusId } = useExplorer();
  const [detail, setDetail] = useState<ExplorerDetail | null>(null);
  useEffect(() => {
    setDetail(null);
    if (focusId) void loadDetail(focusId).then(setDetail, () => undefined);
  }, [focusId]);
  if (!focusId) return null;
  const card = cards.find((c) => c.id === focusId);
  const step = (d: number) => {
    const at = ids.indexOf(focusId);
    setState({ focusId: ids[(at + d + ids.length) % ids.length] });
  };
  return (
    <div className="xp-selected">
      <h2>{card?.title}</h2>
      <p>{detail?.tagline}</p>
      <button onClick={() => step(-1)}>‹</button>
      <button
        aria-label="close"
        onClick={() => setState({ view: "home", focusId: null })}
      >
        ×
      </button>
      <button onClick={() => step(1)}>›</button>
    </div>
  );
}
