import "./heat.css";

/** Contribution level of one day, from 0 (none) to 4 (busiest). */
export type ExplorerHeatmapLevel = 0 | 1 | 2 | 3 | 4;

/**
 * Compact heatmap payload. Levels are ordered oldest first, one entry per day,
 * so per day dates never ship to the client. `startDay` is the weekday of the
 * first day (0 = Sunday) and keeps the grid rows aligned with the weekdays.
 */
export interface ExplorerHeatmapData {
  levels: ExplorerHeatmapLevel[];
  /** Public contributions in the whole window. */
  total: number;
  startDay: number;
}

const MOBILE_WEEKS = 40;
const DAYS_PER_WEEK = 7;

const dayOfWeek = (date: string) => {
  const parsed = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? 0 : parsed.getUTCDay();
};

/**
 * Turns the dated cells from the data adapter into the compact payload the
 * component needs: levels only, plus the total and the weekday of the first
 * day, so the client never receives one date per cell.
 */
export const compactHeatmap = (
  cells: { date: string; count: number; level: ExplorerHeatmapLevel }[],
): ExplorerHeatmapData => ({
  levels: cells.map((cell) => cell.level),
  total: cells.reduce((sum, cell) => sum + cell.count, 0),
  startDay: cells.length > 0 ? dayOfWeek(cells[0].date) : 0,
});

/** Contribution heatmap band, shown under the OSS filter. Ports #heat. */
export default function Heatmap({
  heatmap,
  mobile,
}: {
  heatmap: ExplorerHeatmapData;
  mobile: boolean;
}) {
  const { levels, total, startDay } = heatmap;
  const window = MOBILE_WEEKS * DAYS_PER_WEEK;
  // The mobile band shows the last 40 complete weeks. The cut lands on a week
  // boundary so every column keeps one day per weekday row.
  let base = 0;
  if (mobile && levels.length > window) {
    base = levels.length - window;
    base -= (startDay + base) % DAYS_PER_WEEK;
  }
  const slice = levels.slice(base);
  // Column of the first day, so the grid starts at column one.
  const firstColumn = Math.floor((startDay + base) / DAYS_PER_WEEK);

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
                gridRow: ((startDay + day) % DAYS_PER_WEEK) + 1,
                gridColumn:
                  Math.floor((startDay + day) / DAYS_PER_WEEK) - firstColumn + 1,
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
