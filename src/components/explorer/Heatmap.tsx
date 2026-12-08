import {
  HEAT_DAYS_PER_WEEK,
  HEAT_MOBILE_WEEKS,
  type ExplorerHeatmapData,
} from "./heat";
import "./heat.css";

export type { ExplorerHeatmapData, ExplorerHeatmapLevel } from "./heat";

/** Contribution heatmap band, shown under the OSS filter. Ports #heat. */
export default function Heatmap({
  heatmap,
  mobile,
}: {
  heatmap: ExplorerHeatmapData;
  mobile: boolean;
}) {
  const { levels, total, startDay } = heatmap;
  const window = HEAT_MOBILE_WEEKS * HEAT_DAYS_PER_WEEK;
  // The mobile band shows the last 40 complete weeks. Both ends are cut on a
  // week boundary so every column keeps one day per weekday row.
  let base = 0;
  let end = levels.length;
  if (mobile && levels.length > window) {
    // Last day that closes a week, so the last column is complete.
    let last = levels.length - 1;
    while (last >= 0 && (startDay + last) % HEAT_DAYS_PER_WEEK !== 6) {
      last -= 1;
    }
    end = last + 1;
    base = Math.max(0, end - window);
    base -= (startDay + base) % HEAT_DAYS_PER_WEEK;
  }
  const slice = levels.slice(base, end);
  // Column of the first day, so the grid starts at column one.
  const firstColumn = Math.floor((startDay + base) / HEAT_DAYS_PER_WEEK);

  return (
    <div
      className="xp-heat"
      role="img"
      aria-label={`Contribution heatmap: ${total} public contributions in the last 12 months`}
      title={`${total} public contributions in the last 12 months`}
    >
      <div className="xp-heat-grid">
        {slice.map((level, index) => {
          const day = base + index;
          return (
            <span
              className="xp-heat-cell"
              data-level={level}
              key={day}
              style={{
                gridRow: ((startDay + day) % HEAT_DAYS_PER_WEEK) + 1,
                gridColumn:
                  Math.floor((startDay + day) / HEAT_DAYS_PER_WEEK) -
                  firstColumn +
                  1,
              }}
              aria-hidden="true"
            />
          );
        })}
      </div>
      <span className="xp-heat-caption">
        public contributions · last 12 months
      </span>
    </div>
  );
}
