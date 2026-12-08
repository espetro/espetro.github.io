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

export const HEAT_DAYS_PER_WEEK = 7;
export const HEAT_MOBILE_WEEKS = 40;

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
