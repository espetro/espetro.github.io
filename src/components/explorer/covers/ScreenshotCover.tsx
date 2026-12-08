import type { ExplorerCard } from "../types";

type Cover = Extract<ExplorerCard["cover"], { kind: "screenshot" }>;

/** STUB: owned by the covers package. Landing still, thumbnails.grid. */
export default function ScreenshotCover({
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
