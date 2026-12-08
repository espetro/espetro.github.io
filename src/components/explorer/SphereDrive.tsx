import { useEffect, useRef } from "react";
import { getState, setState } from "./store";

const DRAG_SLOP = 6;

/**
 * Drag to turn the sphere: press inside the stage, move past 6px, release. The
 * click that ends a real drag is swallowed so cards do not open.
 */
export default function SphereDrive() {
  const dragRef = useRef<{ x: number; rot: number; moved: boolean } | null>(
    null,
  );
  const suppressClick = useRef(false);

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
      if (dragRef.current?.moved) suppressClick.current = true;
      dragRef.current = null;
    };
    const click = (e: MouseEvent) => {
      if (!suppressClick.current) return;
      suppressClick.current = false;
      e.preventDefault();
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

  return null;
}
