import type { ExplorerCard } from "../types";
import { compactStars } from "./stars";

type Cover = Extract<ExplorerCard["cover"], { kind: "oss" }>;

const STAR_FLOOR = 50;

/**
 * Upstream work: the project's preview on top, and a dark bar with the owner
 * avatar, the repo name, the owner (muted) and the star count. Stars are
 * hidden under fifty. The yellow standing badge shows the rank, when there is
 * one. Small covers drop the badge and the extra text, they are read at a
 * glance.
 */
export default function OssCover({
  card,
  cover,
  small,
}: {
  card: ExplorerCard;
  cover: Cover;
  small?: boolean;
}) {
  return (
    <div className="oss">
      <div className="pvw">
        <img
          className="pv"
          src={small ? cover.thumbnails.small.src : cover.thumbnails.grid.src}
          alt={`${card.title} preview`}
          loading="lazy"
          decoding="async"
        />
        {cover.rank && !small ? (
          <span className="rank">{cover.rank}</span>
        ) : null}
      </div>
      <div className="by">
        <img src={cover.avatar.src} alt="" loading="lazy" decoding="async" />
        <b>{card.title}</b>
        {small ? null : <span className="ow">{cover.owner}</span>}
        {!small && cover.stars >= STAR_FLOOR ? (
          <em>★ {compactStars(cover.stars)}</em>
        ) : null}
      </div>
    </div>
  );
}
