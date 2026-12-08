import { useEffect, useMemo, useRef, useState } from "react";
import Card from "./Card";
import { focusBox } from "./focusBox";
import { layoutFns } from "./layouts";
import SelectionFrame from "./SelectionFrame";
import { getState, setState, useExplorer } from "./store";
import type { ExplorerCard, LayoutId, Placement, StageMetrics } from "./types";
import { virtualIds } from "./virtualize";
import "./stage.css";

const AUTO_ADVANCE_MS = 3200;
const ADVANCE_STEP = 4;

/** Ids of cards actually on screen, for the selection auto-advance. */
const onScreenIds = (
  ids: string[],
  placements: Record<string, Placement>,
  layout: LayoutId,
  metrics: StageMetrics,
  scrollTop: number,
): string[] => {
  if (layout === "grid") {
    const bottom = scrollTop + metrics.height - 80;
    return ids.filter((id) => {
      const p = placements[id];
      return p !== undefined && p.y > scrollTop && p.y < bottom;
    });
  }
  if (layout === "sphere") {
    return ids.filter((id) => {
      const p = placements[id];
      return p === undefined || p.depth === undefined || p.depth > 0.55;
    });
  }
  return ids;
};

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
  const { layout, filter, rot, view, focusId, selectedId } = useExplorer();
  const [scrollTop, setScrollTop] = useState(0);
  const hoverRef = useRef(false);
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
  // ~10% overscan: enough headroom for fast scrolls, keeps mounted cards in
  // the low dozens even with hundreds of items (see virtualize.test.ts)
  const overscan = Math.round(metrics.height * 0.1);
  const mounted = useMemo(() => {
    if (!isGrid) return ids;
    const visible = virtualIds(ids, result.placements, {
      scrollTop,
      viewportHeight: metrics.height,
      overscan,
    });
    return focusId && !visible.includes(focusId)
      ? [...visible, focusId]
      : visible;
  }, [
    isGrid,
    ids,
    result.placements,
    scrollTop,
    metrics.height,
    overscan,
    focusId,
  ]);

  // latest values for the interval callback
  const live = useRef({
    ids,
    placements: result.placements,
    layout,
    metrics,
    scrollTop,
  });
  live.current = {
    ids,
    placements: result.placements,
    layout,
    metrics,
    scrollTop,
  };

  // opening an item returns the grid to the top, like the prototype
  useEffect(() => {
    if (view !== "focus") return;
    setScrollTop(0);
    if (ref.current) ref.current.scrollTop = 0;
  }, [view]);

  // prototype auto-advance: every 3.2s select the card four places ahead on
  // screen, unless the pointer is on a card or motion is reduced
  useEffect(() => {
    if (view !== "home") return;
    const timer = setInterval(() => {
      if (hoverRef.current) return;
      if (
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        return;
      }
      const s = live.current;
      const sel = getState().selectedId;
      const onScreen = onScreenIds(
        s.ids,
        s.placements,
        s.layout,
        s.metrics,
        s.scrollTop,
      );
      if (onScreen.length === 0) return;
      const next =
        onScreen[
          (onScreen.indexOf(sel ?? "") + ADVANCE_STEP) % onScreen.length
        ];
      if (next !== sel) setState({ selectedId: next });
    }, AUTO_ADVANCE_MS);
    return () => clearInterval(timer);
  }, [view]);

  const handleHover = (id: string | null) => {
    hoverRef.current = id !== null;
    // leaving a card keeps the selection, the auto-advance moves on from it
    if (id !== null) setState({ selectedId: id });
  };

  const selCard =
    view === "home" && selectedId ? byId.get(selectedId) : undefined;
  const selPlace = selectedId ? result.placements[selectedId] : undefined;

  return (
    <>
      <main
        id="work"
        ref={ref}
        className={`xp-stage${layout === "sphere" ? " spin" : ""}`}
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
              small={!isGrid && id !== focusId}
              onOpen={onOpen}
              onHover={handleHover}
            />
          );
        })}
        {selCard && selPlace && (
          <SelectionFrame
            card={selCard}
            place={selPlace}
            mobile={metrics.mobile}
            viewportWidth={metrics.width}
          />
        )}
      </main>
      {view === "home" && (metrics.mobile || isGrid) && (
        <div className="xp-fade" aria-hidden="true" />
      )}
    </>
  );
}
