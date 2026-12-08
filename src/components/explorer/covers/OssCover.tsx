import type { ExplorerCard } from "../types";

type Cover = Extract<ExplorerCard["cover"], { kind: "oss" }>;

/** STUB: owned by the covers package. Preview, owner, stars (hidden under 50), rank badge. */
export default function OssCover({
  card,
  cover,
}: {
  card: ExplorerCard;
  cover: Cover;
}) {
  return (
    <img
      className="fill"
      src={cover.thumbnails.grid.src}
      alt={card.title}
      loading="lazy"
      decoding="async"
    />
  );
}
