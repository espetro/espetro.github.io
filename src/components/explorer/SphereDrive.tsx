import { useEffect, useMemo, useRef, useState } from "react";
import { visibleCards } from "./filtering";
import { layoutFns } from "./layouts";
import { getState, setState, useExplorer } from "./store";
import type { ExplorerCard, StageMetrics } from "./types";

const DRAG_SLOP = 6;
/** One full turn in about two minutes (prototype spin rate). */
const SPIN_RATE = 0.00005;
/** Auto-select kicks in while the selected card is behind this depth. */
const AUTO_DEPTH = 0.45;

interface DragState {
  x: number;
  rot: number;
  moved: boolean;
}

const inCard = (t: EventTarget | null) =>
  t instanceof Element && !!t.closest(".it");

/**
 * Sphere behavior that cannot live in the pure layout function: slow auto-spin,
 * pointer drag to turn, and auto-select of the front-most card. Mounted once by
 * Explorer; everything is inert unless layout is sphere and view is home.
 */
export default function SphereDrive({
  cards,
  metrics,
}: {
  cards: ExplorerCard[];
  metrics: StageMetrics;
}) {
  const { layout, view, filter, tag, family, query, selectedId, rot } =
    useExplorer();
  const active = layout === "sphere" && view === "home";
  const [hovering, setHovering] = useState(false);
  const hoverRef = useRef(false);
  const dragRef = useRef<DragState | null>(null);
  const suppressClick = useRef(false);

  const ids = useMemo(
    () =>
      visibleCards(cards, { filter, tag, family, query }).map((c) => c.id),
    [cards, filter, tag, family, query],
  );

  const placements = useMemo(
    () =>
      active
        ? layoutFns.sphere({
            ids,
            width: metrics.width,
            height: metrics.height,
            mobile: metrics.mobile,
            filter,
            rot,
          }).placements
        : {},
    [active, ids, metrics, filter, rot],
  );

  // Hover state for the spin pause and the auto-select guard. selectedId alone
  // cannot tell hover apart from auto-select, so track pointer position here.
  useEffect(() => {
    const enter = (e: PointerEvent) => {
      if (inCard(e.target)) {
        hoverRef.current = true;
        setHovering(true);
      }
    };
    const leave = (e: PointerEvent) => {
      if (inCard(e.target) && !inCard(e.relatedTarget)) {
        hoverRef.current = false;
        setHovering(false);
      }
    };
    addEventListener("pointerover", enter);
    addEventListener("pointerout", leave);
    return () => {
      removeEventListener("pointerover", enter);
      removeEventListener("pointerout", leave);
    };
  }, []);

  // Drag to turn: press inside the stage, move past 6px, release. The click
  // that ends a real drag is swallowed so cards do not open.
  useEffect(() => {
    const down = (e: PointerEvent) => {
      suppressClick.current = false;
      if (e.button !== 0) return;
      const s = getState();
      if (s.layout !== "sphere" || s.view !== "home") return;
      if (!(e.target instanceof Element) || !e.target.closest(".xp-stage"))
        return;
      dragRef.current = { x: e.clientX, rot: s.rot, moved: false };
    };
    const move = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const dx = e.clientX - d.x;
      if (Math.abs(dx) > DRAG_SLOP) d.moved = true;
      if (d.moved) setState({ rot: d.rot - dx * 0.005 });
    };
    const up = () => {
      const d = dragRef.current;
      dragRef.current = null;
      if (d?.moved) suppressClick.current = true;
    };
    const click = (e: MouseEvent) => {
      if (!suppressClick.current) return;
      suppressClick.current = false;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    };
    addEventListener("pointerdown", down);
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    addEventListener("click", click, true);
    return () => {
      removeEventListener("pointerdown", down);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
      removeEventListener("click", click, true);
    };
  }, []);

  // Slow auto-spin, one store update per frame at most, only while the sphere
  // is on screen and nobody is hovering or dragging. Reduced motion: no spin.
  useEffect(() => {
    if (!active) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let last: number | null = null;
    const tick = (t: number) => {
      if (last !== null) {
        const s = getState();
        if (
          s.layout === "sphere" &&
          s.view === "home" &&
          !hoverRef.current &&
          !dragRef.current
        ) {
          setState({ rot: s.rot + Math.min(t - last, 50) * SPIN_RATE });
        }
      }
      last = t;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active]);

  // Auto-select: while not hovering, keep the selection on the front-most card
  // once the current one has rotated behind AUTO_DEPTH.
  useEffect(() => {
    if (!active || hovering || dragRef.current) return;
    let front: string | null = null;
    let frontDepth = -Infinity;
    for (const id of ids) {
      const d = placements[id]?.depth ?? -Infinity;
      if (d > frontDepth) {
        frontDepth = d;
        front = id;
      }
    }
    if (!front) return;
    const p = selectedId ? placements[selectedId] : undefined;
    if ((!p || (p.depth ?? -1) < AUTO_DEPTH) && selectedId !== front) {
      setState({ selectedId: front });
    }
  }, [active, hovering, ids, placements, selectedId]);

  return null;
}
