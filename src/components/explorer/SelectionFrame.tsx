import { TECH_FAMILIES } from "@lib/explorer/taxonomy";
import type { ExplorerCard, ExplorerItemType, Placement } from "./types";

/** Prototype selection frame colors, one per item type. */
export const TYPE_COLORS: Record<ExplorerItemType, string> = {
  app: "#2f4bff",
  model: "#b0189e",
  oss: "#00733b",
  log: "#c23d00",
};

/** filterKeys that are metadata, not a display tag. */
const NOT_A_TAG = new Set([
  "app",
  "model",
  "oss",
  "log",
  "live",
  "building",
  "maintained",
  "paused",
  "archived",
  "product",
  "tool",
  "experiment",
  ...Object.keys(TECH_FAMILIES),
]);

const firstTag = (card: ExplorerCard) =>
  card.filterKeys.find((key) => !NOT_A_TAG.has(key));

const topLabel = (card: ExplorerCard) => {
  if (card.type === "oss") return "oss · upstream";
  if (card.type === "log") {
    const date = card.cover.kind === "note" ? card.cover.date : undefined;
    return date ? `log · ${date}` : "log";
  }
  const tag = firstTag(card);
  return tag ? `${card.type} · ${tag}` : card.type;
};

const bottomLabel = (card: ExplorerCard, mobile: boolean) =>
  card.type === "log" && mobile ? "writing" : card.title;

/**
 * The prototype's `#sel`: a colored frame with corner handles around the
 * selected card, a "type · tag" label above and the title below.
 */
export default function SelectionFrame({
  card,
  place: p,
  mobile,
  viewportWidth,
}: {
  card: ExplorerCard;
  place: Placement;
  mobile: boolean;
  viewportWidth: number;
}) {
  const color = TYPE_COLORS[card.type];
  const w = p.w * p.s + 10;
  const h = p.h * p.s + 10;
  return (
    <div
      className={`xp-sel${p.x > viewportWidth * 0.66 ? " right" : ""}`}
      style={{
        width: w,
        height: h,
        borderColor: color,
        transform: `translate(${p.x - w / 2}px, ${p.y - h / 2}px)`,
      }}
    >
      <span className="top" style={{ background: color }}>
        {topLabel(card)}
      </span>
      <span className="bot" style={{ background: color }}>
        {bottomLabel(card, mobile)}
      </span>
      <i style={{ left: -4, top: -4 }} />
      <i style={{ right: -4, top: -4 }} />
      <i style={{ left: -4, bottom: -4 }} />
      <i style={{ right: -4, bottom: -4 }} />
    </div>
  );
}
