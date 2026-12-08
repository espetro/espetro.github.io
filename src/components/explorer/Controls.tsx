import { setState, useExplorer } from "./store";
import { FILTERS, LAYOUTS } from "./types";

/** STUB: owned by the filters package for the filter/tag chip; layout picker is final. */
export default function Controls() {
  const { layout, filter, tag } = useExplorer();
  const stepLayout = (d: number) =>
    setState({
      layout:
        LAYOUTS[
          (LAYOUTS.indexOf(layout) + d + LAYOUTS.length) % LAYOUTS.length
        ],
      pinned: true,
    });
  return (
    <>
      <div className="ctl xp-layouts">
        <button onClick={() => stepLayout(-1)} aria-label="previous layout">
          ‹
        </button>
        <button className="on" onClick={() => stepLayout(1)}>
          {layout}
        </button>
        <button onClick={() => stepLayout(1)} aria-label="next layout">
          ›
        </button>
      </div>
      <div className="ctl xp-filters">
        {tag ? (
          <button
            className="on"
            onClick={() => setState({ tag: null, family: null, filter: "all" })}
          >
            {tag} ×
          </button>
        ) : (
          FILTERS.map((f) => (
            <button
              key={f.id}
              className={filter === f.id ? "on" : ""}
              onClick={() => setState({ filter: f.id })}
            >
              {f.label}
            </button>
          ))
        )}
      </div>
    </>
  );
}
