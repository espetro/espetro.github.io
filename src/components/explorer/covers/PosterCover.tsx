import type { ExplorerCard } from "../types";

type Cover = Extract<ExplorerCard["cover"], { kind: "poster" }>;

/** STUB: owned by the covers package. Gradient poster, label on top, headline large. */
export default function PosterCover({
  cover,
}: {
  card: ExplorerCard;
  cover: Cover;
}) {
  const [a, b, ink] = cover.palette;
  return (
    <div
      className="c"
      style={{ background: `linear-gradient(135deg,${a},${b})`, color: ink }}
    >
      <small>{cover.label}</small>
      <b>{cover.headline}</b>
    </div>
  );
}
