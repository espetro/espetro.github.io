/**
 * Compact star counts for the upstream cover. Kept local so client code never
 * imports the data adapter, which pulls `astro:assets`.
 */
export const compactStars = (stars: number): string =>
  stars >= 1000
    ? `${(stars / 1000).toFixed(1).replace(".0", "")}k`
    : String(stars);
