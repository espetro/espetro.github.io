import { useEffect, useMemo, useState } from "react";
import About, { type AboutLink, type AboutSection } from "./About";
import Controls from "./Controls";
import Heatmap from "./Heatmap";
import Header from "./Header";
import Loader from "./Loader";
import OpenToWork from "./OpenToWork";
import Search from "./Search";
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
  avatar: string;
  aboutSections: AboutSection[];
  aboutLinks: AboutLink[];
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
export default function Explorer({
  cards,
  avatar,
  aboutSections,
  aboutLinks,
  tagline,
  heatmap,
}: ExplorerProps) {
  const metrics = useMetrics();
  const { filter, tag, family, query, view } = useExplorer();
  const searchVersion = useSearchVersion();
  const ids = useMemo(
    () => visibleCards(cards, { filter, tag, family, query }).map((c) => c.id),
    [cards, filter, tag, family, query, searchVersion],
  );

  useEffect(() => {
    document.documentElement.classList.add("xp-on");
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && getState().view === "about")
        setState({ view: "home" });
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);

  const open = (id: string) => {
    const { layout } = getState();
    const type = cards.find((c) => c.id === id)?.type;
    track("item_focused", { item: id, type, layout, via: "click" });
    setState({ view: "focus", focusId: id, selectedId: id });
  };

  return (
    <div className="xp" data-view={view}>
      <Header avatar={avatar} />
      {view === "about" ? (
        <About sections={aboutSections} links={aboutLinks} />
      ) : (
        <>
          <Stage cards={cards} ids={ids} metrics={metrics} onOpen={open} />
          <SphereDrive cards={cards} metrics={metrics} />
          {view === "home" && <h1 className="xp-tagline">{tagline}</h1>}
          {view === "home" && <Controls />}
          <Search cards={cards} />
          {view === "home" &&
            (filter === "oss" ? (
              <Heatmap heatmap={heatmap} mobile={metrics.mobile} />
            ) : (
              <OpenToWork />
            ))}
          <Selected cards={cards} ids={ids} />
        </>
      )}
      <Loader cards={cards} />
    </div>
  );
}
