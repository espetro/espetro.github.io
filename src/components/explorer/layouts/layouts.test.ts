import { strict as assert } from "node:assert";
import { test } from "node:test";
import type { LayoutFn, LayoutInput } from "../types.ts";
import heart from "./heart.ts";
import smiley from "./smiley.ts";
import sphere from "./sphere.ts";

const SIZES = [
  { width: 1280, height: 800, mobile: false },
  { width: 390, height: 844, mobile: true },
] as const;

const COUNTS = [1, 5, 28, 46];

const input = (n: number, size: (typeof SIZES)[number]): LayoutInput => ({
  ids: Array.from({ length: n }, (_, i) => `item-${i}`),
  filter: "all",
  rot: 0.4,
  ...size,
});

const LAYOUTS: [string, LayoutFn][] = [
  ["sphere", sphere],
  ["smiley", smiley],
  ["heart", heart],
];

for (const [name, fn] of LAYOUTS) {
  for (const size of SIZES) {
    for (const n of COUNTS) {
      test(`${name}: ${n} cards at ${size.width}x${size.height}${size.mobile ? " mobile" : ""}`, () => {
        const { ids } = input(n, size);
        const { placements } = fn(input(n, size));

        // every id gets a placement, nothing extra
        assert.equal(Object.keys(placements).length, n);
        for (const id of ids) assert.ok(placements[id], `missing ${id}`);

        // all values finite and the card box inside the viewport (with margin)
        const M = 4;
        const seen = new Set<string>();
        for (const id of ids) {
          const p = placements[id];
          for (const v of [p.x, p.y, p.w, p.h, p.s, p.o, p.z])
            assert.ok(Number.isFinite(v), `${id} non-finite`);
          assert.ok(p.w > 0 && p.h > 0, `${id} bad size`);
          assert.ok(
            p.x - p.w / 2 >= M &&
              p.x + p.w / 2 <= size.width - M &&
              p.y - p.h / 2 >= M &&
              p.y + p.h / 2 <= size.height - M,
            `${id} out of bounds: ${JSON.stringify(p)}`,
          );
          const key = `${p.x.toFixed(3)},${p.y.toFixed(3)}`;
          assert.ok(!seen.has(key), `${id} duplicate position`);
          seen.add(key);
        }
      });
    }
  }
}

test("sphere: depth spans -1..1 and front cards get the highest z", () => {
  const { placements } = sphere(input(28, SIZES[0]));
  const depths = Object.values(placements).map((p) => p.depth ?? 0);
  assert.ok(Math.min(...depths) >= -1 && Math.max(...depths) <= 1);
  const front = Object.values(placements).reduce((a, b) =>
    (b.depth ?? 0) > (a.depth ?? 0) ? b : a,
  );
  for (const p of Object.values(placements))
    assert.ok(p.z <= front.z, "front card must have the top z-index");
});
