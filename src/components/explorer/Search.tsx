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

/** Search button that expands into an input; owns the lazy search index fetch. */
export default function Search({ cards }: { cards: ExplorerCard[] }) {
  const { filter, tag, family, query, view } = useExplorer();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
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
      if (e.key === "/" && view === "home" && !isTyping(e.target)) {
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
  }, [open, view]);

  if (view !== "home") return null;

  const empty =
    open &&
    query.trim() !== "" &&
    visibleCards(cards, { filter, tag, family, query }).length === 0;

  if (!open) {
    return (
      <button
        type="button"
        className="xp-search xp-search-btn"
        aria-label="search"
        onClick={openSearch}
      >
        search
      </button>
    );
  }

  return (
    <div className="xp-search xp-search-open">
      <input
        ref={inputRef}
        type="text"
        role="searchbox"
        className="xp-search-input"
        placeholder="search…"
        aria-label="search items"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          commit(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            close();
          }
        }}
      />
      {text !== "" && (
        <button
          type="button"
          className="xp-search-clear"
          aria-label="clear search"
          onClick={() => {
            setText("");
            commit("");
          }}
        >
          ×
        </button>
      )}
      {empty && <span className="xp-search-empty">no match</span>}
    </div>
  );
}
