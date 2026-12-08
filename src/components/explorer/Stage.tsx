import { useCallback, useEffect, useMemo, useState } from "react";
import Card from "./Card";
import FieldFrame from "./FieldFrame";
import { focusBox } from "./focusBox";
import { layoutFns } from "./layouts";
import { cardShape } from "./layouts/cardShape";
import SelectionFrame from "./SelectionFrame";
import { getState, setState, useExplorer } from "./store";
import type { ExplorerCard, Placement, StageMetrics } from "./types";
import { virtualIds } from "./virtualize";
import "./stage.css";

/** How long a layout change or an open/close animates before the spin resumes. */
const SETTLE_MS = 800;
/** One full turn in about two minutes. */
const SPIN_RATE = 0.00005;

const round = (v: number) => Math.round(v * 100) / 100;

/**
 * The field of cards. Grid mounts only cards near the viewport (virtualized);
 * shape layouts show every card.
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
  const state = useExplorer();
  const { layout, filter, rot, zoom, noise, depth } = state;
  const { view, focusId, selectedId, loading } = state;
  const [scrollTop, setScrollTop] = useState(0);
  const byId = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);
  const shapes = useMemo(
    () =>
      Object.fromEntries(
        cards.map((c) => [c.id, cardShape(c.id, c.cover.kind)]),
      ),
    [cards],
  );

  const result = useMemo(
    () =>
      layoutFns[layout]({
        ids,
        width: metrics.width,
        height: metrics.height,
        mobile: metrics.mobile,
        filter,
        rot,
        shapes,
        zoom,
        noise,
        depth,
      }),
    [layout, ids, metrics, filter, rot, shapes, zoom, noise, depth],
  );

  // While cards travel (layout, filter, open, close) CSS transitions run and the
  // sphere holds still; afterwards it spins and follows the pointer directly.
  const motionKey = `${layout}|${view}|${focusId}|${ids.length}|${filter}`;
  const [settledKey, setSettledKey] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSettledKey(motionKey), SETTLE_MS);
    return () => clearTimeout(timer);
  }, [motionKey]);
  const spinning =
    layout === "sphere" && view === "home" && settledKey === motionKey;

  // The sphere never stops for hover; only a drag takes over.
  useEffect(() => {
    if (!spinning) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let last: number | null = null;
    const tick = (t: number) => {
      if (last !== null)
        setState({ rot: getState().rot + Math.min(t - last, 50) * SPIN_RATE });
      last = t;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [spinning]);

  const isGrid = layout === "grid";
  // ~10% overscan: enough headroom for fast scrolls, keeps mounted cards in
  // the low dozens even with hundreds of items (see virtualize.test.ts)
  const overscan = Math.round(metrics.height * 0.1);
  const mounted = useMemo(() => {
    if (!isGrid) return ids;
    const visible = new Set(
      virtualIds(ids, result.placements, {
        scrollTop,
        viewportHeight: metrics.height,
        overscan,
      }),
    );
    // keep id order: moving a DOM node would cancel its transition
    return ids.filter((id) => visible.has(id) || id === focusId);
  }, [
    isGrid,
    ids,
    result.placements,
    scrollTop,
    metrics.height,
    overscan,
    focusId,
  ]);

  const handleHover = useCallback((id: string | null) => {
    setState({ selectedId: id });
  }, []);

  // no frame while cards are still travelling to their places
  const selCard =
    view === "home" && settledKey === motionKey && selectedId
      ? byId.get(selectedId)
      : undefined;
  const selPlace = selectedId ? result.placements[selectedId] : undefined;

  return (
    <>
      <main
        id="work"
        className={spinning ? "xp-stage spin" : "xp-stage"}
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
          const focused = view === "focus" && id === focusId;
          if (view === "focus") {
            if (focused) {
              const box = focusBox(
                metrics.width,
                metrics.height,
                metrics.mobile,
              );
              // the grid keeps its scroll position, so offset the box by it
              place = { ...box, y: box.y + (isGrid ? scrollTop : 0) };
            } else {
              place = { ...place, o: 0.06 };
            }
          } else if (id === selectedId) {
            // the framed card comes to the front, wherever it sits
            place = { ...place, o: 1, z: 390 };
          }
          return (
            <Card
              key={id}
              card={card}
              x={round(place.x)}
              y={round(place.y)}
              w={round(place.w)}
              h={round(place.h)}
              s={round(place.s)}
              o={round(place.o)}
              z={place.z}
              small={!isGrid && !focused && place.w < 120}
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
        {view === "home" && !selCard && !loading && result.field && (
          <FieldFrame field={result.field} count={ids.length} />
        )}
      </main>
      {view === "home" && isGrid && scrollTop > 0 && (
        <div className="xp-topfade" aria-hidden="true" />
      )}
      {view === "home" && (metrics.mobile || isGrid) && (
        <div className="xp-fade" aria-hidden="true" />
      )}
    </>
  );
}
