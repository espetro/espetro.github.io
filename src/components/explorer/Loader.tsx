import { useCallback, useEffect, useRef, useState } from "react";
import Cover from "./Cover";
import { setState } from "./store";
import { track } from "./track";
import type { ExplorerCard } from "./types";
import "./loader.css";

const STEPS = 12;
const STEP_MS = 150;
const SEEN_KEY = "illo-loader-seen";

const seen = () => {
  try {
    return !!sessionStorage.getItem(SEEN_KEY);
  } catch {
    return false;
  }
};

const markSeen = () => {
  try {
    sessionStorage.setItem(SEEN_KEY, "1");
  } catch {
    /* storage unavailable: show once anyway */
  }
};

const caption = (card: ExplorerCard) =>
  `${card.type} · ${card.cover.kind === "note" ? card.cover.date : card.title}`;

/** Full-screen intro overlay. Client only: mounts empty, decides in an effect. */
export default function Loader({ cards }: { cards: ExplorerCard[] }) {
  const [active, setActive] = useState(false);
  const [step, setStep] = useState(1);
  const t0 = useRef(0);
  const iv = useRef<ReturnType<typeof setInterval>>(undefined);

  const finish = useCallback((how: "completed" | "skipped") => {
    if (iv.current !== undefined) clearInterval(iv.current);
    iv.current = undefined;
    setActive(false);
    setState({ loading: false });
    track(how === "completed" ? "loader_completed" : "loader_skipped", {
      ms: Date.now() - t0.current,
    });
  }, []);

  useEffect(() => {
    if (
      cards.length === 0 ||
      seen() ||
      new URLSearchParams(location.search).has("noloader") ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    markSeen();
    setState({ loading: true });
    t0.current = Date.now();
    setActive(true);
    setStep(1);
    let k = 1;
    iv.current = setInterval(() => {
      k += 1;
      setStep(k);
      if (k >= STEPS) finish("completed");
    }, STEP_MS);
    return () => {
      if (iv.current !== undefined) clearInterval(iv.current);
      iv.current = undefined;
      setState({ loading: false });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!active || cards.length === 0) return null;
  const card = cards[(step - 1) % cards.length];

  return (
    <div className="xp-loader" role="status" aria-hidden="false">
      <div className="xp-loader-shot">
        <div className="face">
          <Cover card={card} small={true} />
        </div>
      </div>
      <div className="xp-loader-bar">
        <i style={{ width: `${(Math.min(step, STEPS) / STEPS) * 100}%` }} />
      </div>
      <div className="xp-loader-read mono">{caption(card)}</div>
      <button
        type="button"
        className="xp-loader-skip mono"
        onClick={() => finish("skipped")}
      >
        skip →
      </button>
    </div>
  );
}
