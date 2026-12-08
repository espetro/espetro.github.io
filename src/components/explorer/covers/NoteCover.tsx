import type { ExplorerCard } from "../types";

type Cover = Extract<ExplorerCard["cover"], { kind: "note" }>;

/** A log entry as ruled paper: date, title, and the project it is about. */
export default function NoteCover({
  card,
  cover,
  small,
}: {
  card: ExplorerCard;
  cover: Cover;
  small?: boolean;
}) {
  return (
    <div className="c note">
      <small>{cover.date}</small>
      <b>{card.title}</b>
      <span>
        {small ? null : cover.projectName ? `on ${cover.projectName}` : "log"}
      </span>
    </div>
  );
}
