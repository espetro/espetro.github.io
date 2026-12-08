import type { ExplorerCard } from "../types";

type Cover = Extract<ExplorerCard["cover"], { kind: "poster" }>;

const MAX_FONT = 23;
const MAX_FONT_SMALL = 14;

/**
 * A poster for work without a landing page: the label on top, the headline
 * large. When the headline is a fact rather than the name, the name goes
 * below it and the headline gets a little less room.
 */
export default function PosterCover({
  card,
  cover,
  small,
}: {
  card: ExplorerCard;
  cover: Cover;
  small?: boolean;
}) {
  const [a, b, ink] = cover.palette;
  const hasName = cover.headline !== card.title;
  const headline = cover.headline;
  const max = small ? MAX_FONT_SMALL : MAX_FONT;
  const size = Math.min(
    max,
    (hasName ? 118 : 140) / Math.max(headline.length, 1),
  );
  const blob = card.title.length % 3;

  return (
    <div
      className="c poster"
      style={{ background: `linear-gradient(135deg,${a},${b})`, color: ink }}
    >
      {small ? null : <i className={`blob b${blob}`} />}
      <small>{cover.label}</small>
      <b style={{ fontSize: `${size}cqw` }}>{headline}</b>
      {hasName ? <small className="nm">{card.title}</small> : null}
    </div>
  );
}
