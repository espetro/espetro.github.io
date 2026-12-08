import { useMemo, useRef, useState } from "react";
import Card from "./Card";
import { focusBox } from "./focusBox";
import { layoutFns } from "./layouts";
import { setState, useExplorer } from "./store";
import type { ExplorerCard, Placement, StageMetrics } from "./types";

const BUFFER = 600;

/**
 * The field of cards. Grid mounts only cards near the viewport (virtualized);
 * shape layouts show every card with small thumbnails.
 */
export default function Stage({
  cards,
  ids,
  metrics,
  onOpen,
}: {
  cards: ExplorerCard[];
  ids: string[];
  metrics: StageMetrics;
  onOpen: (id: string) => void;
}) {
  const { layout, filter, rot, view, focusId } = useExplorer();
  const [scrollTop, setScrollTop] = useState(0);
  const ref = useRef<HTMLElement>(null);
  const byId = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);

  const result = useMemo(
    () =>
      layoutFns[layout]({
        ids,
        width: metrics.width,
        height: metrics.height,
        mobile: metrics.mobile,
        filter,
        rot,
      }),
    [layout, ids, metrics, filter, rot],
  );

  const isGrid = layout === "grid";
  const mounted = ids.filter((id) => {
    if (id === focusId) return true;
    if (!isGrid) return true;
    const p = result.placements[id];
    return (
      p.y + p.h / 2 > scrollTop - BUFFER &&
      p.y - p.h / 2 < scrollTop + metrics.height + BUFFER
    );
  });

  return (
    <main
      id="work"
      ref={ref}
      className={`xp-stage${layout === "sphere" ? "spin" : ""}`}
      style={{
        overflowY: view === "home" && isGrid ? "auto" : "hidden",
        zIndex: view === "focus" ? 15 : 0,
      }}
      onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          top: (result.height ?? 1) - 1,
          width: 1,
          height: 1,
        }}
      />
      {mounted.map((id) => {
        const card = byId.get(id)!;
        let place: Placement = result.placements[id];
        if (view === "focus") {
          place =
            id === focusId
              ? focusBox(metrics.width, metrics.height, metrics.mobile)
              : { ...place, o: 0.06 };
        }
        return (
          <Card
            key={id}
            card={card}
            place={place}
            small={!isGrid}
            onOpen={onOpen}
            onHover={(h) => setState({ selectedId: h })}
          />
        );
      })}
    </main>
  );
}
