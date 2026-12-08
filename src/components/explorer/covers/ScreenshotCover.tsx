import type { ExplorerCard } from "../types";

type Cover = Extract<ExplorerCard["cover"], { kind: "screenshot" }>;

/** Landing still. The grid thumbnail, or the small one in shape layouts. */
export default function ScreenshotCover({
  card,
  cover,
  small,
}: {
  card: ExplorerCard;
  cover: Cover;
  small?: boolean;
}) {
  return (
    <img
      className="fill"
      src={small ? cover.thumbnails.small.src : cover.thumbnails.grid.src}
      alt={card.title}
      loading="lazy"
      decoding="async"
    />
  );
}
