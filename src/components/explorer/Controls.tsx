import { useState } from "react";
import Search from "./SearchBox";
import { setState, useExplorer } from "./store";
import { track } from "./track";
import { FILTERS, LAYOUTS, type ExplorerCard, type FilterId } from "./types";
import "./controls.css";

const scrollStageTop = () => {
  const stage = document.querySelector<HTMLElement>(".xp-stage");
  if (stage) stage.scrollTop = 0;
};

/** Layout picker and filter bar with tag chip. Ports engine3.js setLayout/setFilter. */
export default function Controls({ cards }: { cards: ExplorerCard[] }) {
  const { layout, filter, tag, family, query } = useExplorer();
  const [searching, setSearching] = useState(query !== "");
  const stepLayout = (d: number) => {
    const next =
      LAYOUTS[(LAYOUTS.indexOf(layout) + d + LAYOUTS.length) % LAYOUTS.length];
    setState({ layout: next, pinned: true });
    track("layout_changed", { layout: next });
    scrollStageTop();
  };
  const setFilter = (f: FilterId) => {
    setState({ filter: f, tag: null, family: null });
    track("filter_changed", { filter: f });
    scrollStageTop();
  };
  const chip = tag
    ? family && family !== tag
      ? `${tag} → ${family} ×`
      : `${tag} ×`
    : null;
  return (
    <>
      <div className="ctl xp-layouts">
        <button
          onClick={() => stepLayout(-1)}
          aria-label="previous layout"
          aria-pressed={false}
        >
          ‹
        </button>
        <button
          className="on"
          onClick={() => stepLayout(1)}
          aria-pressed={true}
        >
          {layout}
        </button>
        <button
          onClick={() => stepLayout(1)}
          aria-label="next layout"
          aria-pressed={false}
        >
          ›
        </button>
      </div>
      <div className="ctl xp-filters">
        {searching ? null : chip ? (
          <button
            className="on"
            aria-pressed={true}
            onClick={() => setFilter("all")}
          >
            {chip}
          </button>
        ) : (
          FILTERS.map((f) => (
            <button
              key={f.id}
              className={filter === f.id ? "on" : ""}
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))
        )}
        <Search cards={cards} open={searching} setOpen={setSearching} />
      </div>
    </>
  );
}
