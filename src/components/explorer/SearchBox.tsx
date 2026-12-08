import { useEffect, useRef, useState } from "react";
import { visibleCards } from "./filtering";
import { loadSearchIndex } from "./search";
import { setState, useExplorer } from "./store";
import type { ExplorerCard } from "./types";
import "./search.css";

const DEBOUNCE_MS = 120;

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.isContentEditable);

/**
 * Search is one more item of the filter pill; opening it swaps the filters for
 * an input. It closes on Escape, on the ×, or when left empty.
 */
export default function Search({
  cards,
  open,
  setOpen,
}: {
  cards: ExplorerCard[];
  open: boolean;
  setOpen: (open: boolean) => void;
}) {
  const { filter, tag, family, query } = useExplorer();
  const [text, setText] = useState(query);
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const commit = (value: string) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState({ query: value }), DEBOUNCE_MS);
  };

  const openSearch = () => {
    setOpen(true);
    void loadSearchIndex();
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const close = () => {
    setOpen(false);
    if (timer.current) clearTimeout(timer.current);
    setText("");
    setState({ query: "" });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && !isTyping(e.target)) {
        e.preventDefault();
        openSearch();
      } else if (e.key === "Escape" && open) {
        close();
      }
    };
    addEventListener("keydown", onKey);
    return () => {
      removeEventListener("keydown", onKey);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [open]);

  const empty =
    open &&
    query.trim() !== "" &&
    visibleCards(cards, { filter, tag, family, query }).length === 0;

  if (!open) {
    return (
      <button
        type="button"
        className="xp-search-btn"
        aria-label="search"
        onClick={openSearch}
      >
        <span aria-hidden="true">⌕</span>
        <span className="word"> search</span>
      </button>
    );
  }

  return (
    <div className="xp-search-open">
      <input
        ref={inputRef}
        className="xp-search-input"
        type="search"
        aria-label="search items"
        placeholder="search…"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          commit(e.target.value);
        }}
        onBlur={(e) => {
          if (e.target.value.trim() === "") close();
        }}
      />
      <button
        type="button"
        className="xp-search-clear"
        aria-label="close search"
        onClick={close}
      >
        ×
      </button>
      {empty && <span className="xp-search-empty">no results</span>}
    </div>
  );
}
