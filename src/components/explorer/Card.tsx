import { memo } from "react";
import Cover from "./Cover";
import type { ExplorerCard, Placement } from "./types";

interface Props {
  card: ExplorerCard;
  place: Placement;
  small: boolean;
  onOpen: (id: string) => void;
  onHover: (id: string | null) => void;
}

/** One positioned card. A real link, so middle click and no-JS keep working. */
function Card({ card, place: p, small, onOpen, onHover }: Props) {
  return (
    <a
      className="it"
      href={card.href}
      title={card.title}
      draggable={false}
      data-id={card.id}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        onOpen(card.id);
      }}
      onPointerEnter={(e) => e.pointerType === "mouse" && onHover(card.id)}
      onPointerLeave={() => onHover(null)}
      style={{
        width: p.w,
        height: p.h,
        opacity: p.o,
        zIndex: p.z,
        transform: `translate(${p.x - p.w / 2}px,${p.y - p.h / 2}px) scale(${p.s})`,
      }}
    >
      <div className="face">
        <Cover card={card} small={small} />
      </div>
    </a>
  );
}

export default memo(Card);
