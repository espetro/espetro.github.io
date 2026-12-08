import { useEffect, useMemo, useState } from "react";
import Controls from "./Controls";
import Heatmap from "./Heatmap";
import Header from "./Header";
import Loader from "./Loader";
import OpenToWork from "./OpenToWork";
import Selected from "./Selected";
import SphereDrive from "./SphereDrive";
import Stage from "./Stage";
import { visibleCards } from "./filtering";
import type { ExplorerHeatmapData } from "./heat";
import { useSearchVersion } from "./search";
import { getState, setState, useExplorer } from "./store";
import { track } from "./track";
import { MOBILE_MAX, type ExplorerCard, type StageMetrics } from "./types";
import "./explorer.css";

export interface ExplorerProps {
  cards: ExplorerCard[];
  tagline: string;
  heatmap: ExplorerHeatmapData;
}

const useMetrics = (): StageMetrics => {
  const [m, setM] = useState<StageMetrics>({
    width: 1280,
    height: 800,
    mobile: false,
  });
  useEffect(() => {
    const on = () =>
      setM({
        width: innerWidth,
        height: innerHeight,
        mobile: innerWidth <= MOBILE_MAX,
      });
    on();
    addEventListener("resize", on);
    return () => removeEventListener("resize", on);
  }, []);
  return m;
};

/** Client root of the home page. Module owners: see README in this folder. */
export default function Explorer({ cards, tagline, heatmap }: ExplorerProps) {
  const metrics = useMetrics();
  const { filter, tag, family, query, view } = useExplorer();
  const searchVersion = useSearchVersion();
  const ids = useMemo(
    () => visibleCards(cards, { filter, tag, family, query }).map((c) => c.id),
    [cards, filter, tag, family, query, searchVersion],
  );

  useEffect(() => {
    // client side navigation swaps <html> attributes, so set both here
    document.documentElement.classList.add("js", "xp-on");
    // the store outlives the page: come back to the field, not a stale focus
    return () => setState({ view: "home", focusId: null, selectedId: null });
  }, []);

  const open = (id: string) => {
    const { layout } = getState();
    const type = cards.find((c) => c.id === id)?.type;
    track("item_focused", { item: id, type, layout, via: "click" });
    setState({ view: "focus", focusId: id, selectedId: id });
  };

  return (
    <div className="xp" data-view={view}>
      <Header />
      <Stage cards={cards} ids={ids} metrics={metrics} onOpen={open} />
      <SphereDrive />
      {view === "home" && <h1 className="xp-tagline">{tagline}</h1>}
      {view === "home" && <Controls cards={cards} />}
      {view === "home" &&
        (filter === "oss" ? (
          <Heatmap heatmap={heatmap} mobile={metrics.mobile} />
        ) : (
          <OpenToWork />
        ))}
      <Selected cards={cards} ids={ids} />
      <Loader cards={cards} />
    </div>
  );
}
