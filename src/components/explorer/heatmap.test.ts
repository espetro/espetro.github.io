import assert from "node:assert/strict";
import { test } from "node:test";
import { compactHeatmap } from "./heat";

test("compactHeatmap keeps only levels, the total and the first weekday", () => {
  const data = compactHeatmap([
    { date: "2026-01-04", count: 0, level: 0 },
    { date: "2026-01-05", count: 4, level: 2 },
    { date: "2026-01-06", count: 9, level: 3 },
  ]);
  assert.deepEqual(data.levels, [0, 2, 3]);
  assert.equal(data.total, 13);
  // 2026-01-04 is a Sunday.
  assert.equal(data.startDay, 0);
});

test("compactHeatmap survives an empty window", () => {
  const data = compactHeatmap([]);
  assert.deepEqual(data.levels, []);
  assert.equal(data.total, 0);
  assert.equal(data.startDay, 0);
});
