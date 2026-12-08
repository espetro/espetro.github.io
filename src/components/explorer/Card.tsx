import { memo } from "react";
import Cover from "./Cover";
import type { ExplorerCard } from "./types";

interface Props {
  card: ExplorerCard;
  x: number;
  y: number;
  w: number;
  h: number;
  s: number;
  o: number;
  z: number;
  small: boolean;
  onOpen: (id: string) => void;
  onHover: (id: string | null) => void;
}

/** One positioned card. A real link, so middle click and no-JS keep working. */
function Card({ card, x, y, w, h, s, o, z, small, onOpen, onHover }: Props) {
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
      onPointerLeave={(e) => e.pointerType === "mouse" && onHover(null)}
      onFocus={(e) =>
        e.currentTarget.matches(":focus-visible") && onHover(card.id)
      }
      onBlur={() => onHover(null)}
      style={{
        width: w,
        height: h,
        opacity: o,
        zIndex: z,
        transform: `translate(${x - w / 2}px,${y - h / 2}px) scale(${s})`,
      }}
    >
      <div className="face">
        <Cover card={card} small={small} />
      </div>
    </a>
  );
}

export default memo(Card);
