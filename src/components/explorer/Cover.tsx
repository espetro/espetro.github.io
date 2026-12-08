import type { ExplorerCard } from "./types";
import NoteCover from "./covers/NoteCover";
import OssCover from "./covers/OssCover";
import PosterCover from "./covers/PosterCover";
import ScreenshotCover from "./covers/ScreenshotCover";

/** Renders the face of a card. `small` picks the 160px thumbnail for shape layouts. */
export default function Cover({
  card,
}: {
  card: ExplorerCard;
  small?: boolean;
}) {
  const cover = card.cover;
  switch (cover.kind) {
    case "screenshot":
      return <ScreenshotCover card={card} cover={cover} />;
    case "oss":
      return <OssCover card={card} cover={cover} />;
    case "poster":
      return <PosterCover card={card} cover={cover} />;
    case "note":
      return <NoteCover card={card} cover={cover} />;
  }
}
