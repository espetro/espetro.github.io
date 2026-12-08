import { getState, setState, useExplorer } from "./store";
import { FILTERS, type Field } from "./types";

type Param = "rot" | "zoom" | "noise" | "depth";

const LIMITS: Record<Param, [number, number, number]> = {
  // min, max, change per dragged pixel
  rot: [-Infinity, Infinity, 0.008],
  zoom: [0.6, 1.4, 0.003],
  noise: [0, 1, 0.004],
  depth: [0, 0.5, 0.002],
};

/** Drag a label sideways to change its value. */
const scrub = (param: Param) => (down: React.PointerEvent) => {
  down.preventDefault();
  down.stopPropagation();
  const from = getState()[param];
  const [min, max, rate] = LIMITS[param];
  const move = (e: PointerEvent) =>
    setState({
      [param]: Math.min(
        max,
        Math.max(min, from + (e.clientX - down.clientX) * rate),
      ),
    });
  const up = () => {
    removeEventListener("pointermove", move);
    removeEventListener("pointerup", up);
  };
  addEventListener("pointermove", move);
  addEventListener("pointerup", up);
};

const degrees = (rad: number) => ((((rad * 180) / Math.PI) % 360) + 360) % 360;

/** The idle selection: one frame around everything, with live parameters. */
export default function FieldFrame({
  field,
  count,
}: {
  field: Field;
  count: number;
}) {
  const { layout, filter, tag, rot, zoom, noise, depth } = useExplorer();
  const name = tag ?? FILTERS.find((f) => f.id === filter)?.label ?? "all";
  const knob = (param: Param, label: string, value: string, at: string) => (
    <span className={`knob ${at}`} onPointerDown={scrub(param)}>
      {label}~ {value}
    </span>
  );
  return (
    <div
      className="xp-field"
      style={{
        width: field.w,
        height: field.h,
        transform: `translate(${field.x - field.w / 2}px, ${field.y - field.h / 2}px)`,
      }}
      aria-hidden="true"
    >
      <span className="name">
        quino terrasa’s {name} · {count}
      </span>
      {layout === "sphere" &&
        knob("rot", "rotate", degrees(rot).toFixed(1), "tl")}
      {knob("noise", "noise", noise.toFixed(2), "tr")}
      {knob("zoom", "zoom", zoom.toFixed(2), "bl")}
      <span className="shape">
        shape~ {layout} {count}
      </span>
      {layout === "sphere" && knob("depth", "depth", depth.toFixed(2), "br")}
    </div>
  );
}
