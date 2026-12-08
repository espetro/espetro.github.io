# Explorer UI modules

Client state lives in `store.ts` (`useExplorer()` returns the whole state, `setState(patch)` updates it). Layouts are pure functions in `layouts/`. Item data comes from `@lib/explorer/types` (cards in the page props, details fetched through `detail.ts`). Add a new item by adding content, never code.

| Module        | Files                                                                |
| ------------- | -------------------------------------------------------------------- |
| shell         | `Explorer.tsx`, `Header.tsx` (site wide), `explorer.css`, `store.ts`, `types.ts` |
| grid          | `Stage.tsx`, `Card.tsx`, `layouts/grid.ts`, `layouts/cardShape.ts`                         |
| covers        | `Cover.tsx`, `covers/*`                                              |
| selected view | `Selected.tsx`, `focusBox.ts`, `detail.ts`                           |
| shape layouts | `layouts/sphere.ts`, `smiley.ts`, `heart.ts`                         |
| filters       | `Controls.tsx`, `filtering.ts`                                       |
