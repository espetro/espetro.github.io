import type { ExplorerCard } from "../types";

type Cover = Extract<ExplorerCard["cover"], { kind: "note" }>;

/** STUB: owned by the covers package. Ruled paper note: date, title, "on <project>". */
export default function NoteCover({
  card,
  cover,
}: {
  card: ExplorerCard;
  cover: Cover;
}) {
  return (
    <div className="c">
      <small>{cover.date}</small>
      <b>{card.title}</b>
    </div>
  );
}
