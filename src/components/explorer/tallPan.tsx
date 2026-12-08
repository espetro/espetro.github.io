import { useEffect, useState } from "react";
import type { ExplorerImage } from "@lib/explorer/types";

/** True when the visitor asked for less motion. */
export const prefersReducedMotion = (): boolean =>
  typeof matchMedia === "function" &&
  matchMedia("(prefers-reduced-motion: reduce)").matches;

export interface TallPanProps {
  image: ExplorerImage;
  /** The item the capture belongs to, for the alt text. */
  alt: string;
}

/**
 * The tall capture of an opened item. The file is requested only when this
 * component mounts, which happens after an item is opened, and it is shown
 * once it has arrived. The pan animation is skipped for reduced motion.
 */
export default function TallPan({ image, alt }: TallPanProps) {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let cancelled = false;
    const probe = new Image();
    probe.onload = () => {
      if (!cancelled) setLoaded(true);
    };
    probe.src = image.src;
    return () => {
      cancelled = true;
      probe.onload = null;
    };
  }, [image.src]);

  if (!loaded) return null;

  return (
    <img
      className="xp-pan"
      src={image.src}
      alt={alt}
      width={image.width}
      height={image.height}
      decoding="async"
    />
  );
}
