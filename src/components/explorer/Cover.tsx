import type { ExplorerCard } from "./types";
import NoteCover from "./covers/NoteCover";
import OssCover from "./covers/OssCover";
import PosterCover from "./covers/PosterCover";
import ScreenshotCover from "./covers/ScreenshotCover";
import "./covers.css";

/**
 * Renders the face of a card. `small` picks the 160px thumbnail for shape
 * layouts and drops the heavy effects.
 */
export default function Cover({
  card,
  small,
}: {
  card: ExplorerCard;
  small?: boolean;
}) {
  const cover = card.cover;
  return (
    <div className={small ? "xp-cover xp-cover-small" : "xp-cover"}>
      {cover.kind === "screenshot" ? (
        <ScreenshotCover card={card} cover={cover} small={small} />
      ) : null}
      {cover.kind === "oss" ? (
        <OssCover card={card} cover={cover} small={small} />
      ) : null}
      {cover.kind === "poster" ? (
        <PosterCover card={card} cover={cover} small={small} />
      ) : null}
      {cover.kind === "note" ? (
        <NoteCover card={card} cover={cover} small={small} />
      ) : null}
    </div>
  );
}
