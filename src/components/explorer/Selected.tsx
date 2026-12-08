import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { normalizeExplorerKey } from "@lib/explorer/taxonomy";
import { loadDetail, prefetchNeighbors } from "./detail";
import { focusBox } from "./focusBox";
import { setState, useExplorer } from "./store";
import TallPan from "./tallPan";
import { track } from "./track";
import {
  MOBILE_MAX,
  type ExplorerCard,
  type ExplorerDetail,
  type ExplorerItemType,
} from "./types";
import "./selected.css";

/** Colour per item type, shared with the covers and the frame labels. */
const TYPE_COLOR: Record<ExplorerItemType, string> = {
  app: "#2f4bff",
  model: "#b0189e",
  oss: "#00733b",
  log: "#c23d00",
};

const TYPE_LABEL: Record<ExplorerItemType, string> = {
  app: "app",
  model: "model",
  oss: "open source",
  log: "log",
};

const formatStars = (stars: number) =>
  stars >= 1000
    ? `${(stars / 1000).toFixed(1).replace(".0", "")}k`
    : `${stars}`;

interface Viewport {
  width: number;
  height: number;
  mobile: boolean;
}

const useViewport = (): Viewport => {
  const [viewport, setViewport] = useState<Viewport>({
    width: 1280,
    height: 800,
    mobile: false,
  });

  useEffect(() => {
    const read = () =>
      setViewport({
        width: innerWidth,
        height: innerHeight,
        mobile: innerWidth <= MOBILE_MAX,
      });
    read();
    addEventListener("resize", read);
    return () => removeEventListener("resize", read);
  }, []);

  return viewport;
};

/** Chrome that must never close the view when it is clicked. */
const CHROME_SELECTOR = [
  ".xp-header",
  ".xp-focus-info",
  ".xp-focus-stickers",
  ".xp-focus-nav",
  ".xp-focus-note",
  ".xp-focus-stamp",
].join(", ");

/** Labels that describe metadata rather than the work itself. */
const isMetadata = (trait: string, detail: ExplorerDetail) => {
  const value = trait.trim().toLowerCase();
  if (!value) return true;
  const surface = detail.surface?.trim().toLowerCase();
  const status = detail.status?.trim().toLowerCase();
  if (surface && value === surface) return true;
  if (status && value === status) return true;
  if (["archived", "live", "building", "maintained", "paused"].includes(value))
    return true;
  const stack = detail.stack.map((entry) => entry.value.toLowerCase());
  return stack.includes(value);
};

/**
 * The focused item: the card stays in the stage, this draws the info block,
 * the stickers, the note, the stamp and the previous / close / next nav.
 * Details are fetched only when an item is opened.
 */
export default function Selected({
  cards,
  ids,
}: {
  cards: ExplorerCard[];
  ids: string[];
}) {
  const { focusId, view } = useExplorer();
  const viewport = useViewport();
  const [detail, setDetail] = useState<ExplorerDetail | null>(null);
  const [failed, setFailed] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openedAt = useRef(0);
  const lastId = useRef<string | null>(null);

  const card = useMemo(
    () => cards.find((entry) => entry.id === focusId),
    [cards, focusId],
  );

  const close = useCallback(
    (via: string) => {
      if (view !== "focus") return;
      if (focusId) {
        track("item_closed", {
          item: focusId,
          dwell_ms: openedAt.current ? Date.now() - openedAt.current : null,
          via,
        });
      }
      setState({ view: "home", focusId: null });
    },
    [focusId, view],
  );

  const step = useCallback(
    (delta: number) => {
      if (!ids.length) return;
      const at = ids.indexOf(focusId ?? "");
      if (at < 0) return;
      const next = ids[(at + delta + ids.length) % ids.length];
      if (!next || next === focusId) return;
      setState({ focusId: next });
    },
    [focusId, ids],
  );

  // Details are fetched only for the opened item, and never twice at once.
  useEffect(() => {
    if (!focusId) return;
    let cancelled = false;
    setDetail(null);
    setFailed(false);
    openedAt.current = Date.now();
    void loadDetail(focusId).then(
      (loaded) => {
        if (!cancelled) setDetail(loaded);
      },
      () => {
        if (!cancelled) setFailed(true);
      },
    );
    prefetchNeighbors(focusId, ids);
    return () => {
      cancelled = true;
    };
  }, [focusId, ids]);

  // The close button takes the focus when an item opens.
  useEffect(() => {
    if (focusId) closeRef.current?.focus();
  }, [focusId]);

  // The focus goes back to the card when the view closes.
  useEffect(() => {
    if (focusId) {
      lastId.current = focusId;
      return;
    }
    const previous = lastId.current;
    lastId.current = null;
    if (!previous) return;
    const target = document.querySelector(`.it[data-id="${previous}"]`);
    if (target instanceof HTMLElement) target.focus({ preventScroll: true });
  }, [focusId]);

  // Clicking away from a focused item returns to the layout and never
  // selects another item.
  useEffect(() => {
    if (!focusId) return;
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (!target) return;
      if (target.closest(CHROME_SELECTOR)) return;
      const opened = document.querySelector(`.it[data-id="${focusId}"]`);
      if (opened && opened.contains(target)) return;
      event.preventDefault();
      event.stopPropagation();
      close("backdrop");
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [focusId, close]);

  // Arrow keys step through the open items, escape closes.
  useEffect(() => {
    if (!focusId) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close("esc");
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        step(1);
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        step(-1);
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [focusId, close, step]);

  if (!focusId) return null;

  const title = detail?.title ?? card?.title ?? "";
  const tagline = detail?.tagline ?? "";
  const type: ExplorerItemType = detail?.type ?? card?.type ?? "app";
  const owner =
    detail?.owner ??
    (card?.cover.kind === "oss" ? card.cover.owner : undefined);
  const avatar =
    detail?.cover.kind === "oss"
      ? detail.cover.avatar
      : card?.cover.kind === "oss"
        ? card.cover.avatar
        : undefined;
  const stars =
    detail?.upstream?.stars ??
    (card?.cover.kind === "oss" ? card.cover.stars : undefined);

  // Works without a site repeat the repo url as primary and source; render
  // each url once, in link order.
  const links = detail?.links ?? [];
  const usedUrls = new Set<string>();
  const takeKind = (kind: string) => {
    const link = links.find((l) => l.kind === kind && !usedUrls.has(l.url));
    if (link) usedUrls.add(link.url);
    return link;
  };
  const primary = takeKind("primary");
  const source = takeKind("source");
  const page = takeKind("page");
  const external = links.filter(
    (link) =>
      link.kind === "external" &&
      !usedUrls.has(link.url) &&
      (usedUrls.add(link.url), true),
  );

  const stackLabels = (detail?.stack ?? []).slice(0, 2);
  const traitLabels = (detail?.traits ?? [])
    .filter((trait) => (detail ? !isMetadata(trait, detail) : true))
    .slice(0, type === "log" ? 3 : viewport.mobile ? 1 : 2);

  const stickers = [
    {
      key: "type",
      label: TYPE_LABEL[type],
      kind: "type" as const,
      family: undefined as string | undefined,
    },
    ...stackLabels.map((entry) => ({
      key: `stack-${entry.value}`,
      label: entry.value,
      kind: "tech" as const,
      family: entry.family,
    })),
    ...traitLabels.map((trait) => ({
      key: `trait-${trait}`,
      label: trait,
      kind: "tech" as const,
      family: undefined as string | undefined,
    })),
  ];
  const visibleStickers = viewport.mobile ? stickers.slice(0, 4) : stickers;

  const noteText =
    type === "oss"
      ? detail?.note?.trim() ||
        (detail?.upstream
          ? `${formatStars(detail.upstream.stars)} stars · ${detail.upstream.merged} merged · ${detail.upstream.coAuthoredCommits} co-authored commits`
          : "")
      : detail?.proof?.trim() || "";

  const status = detail?.status;
  const stamp =
    type === "oss"
      ? stars !== undefined
        ? {
            kind: "stars",
            label: formatStars(stars),
            sub: stars === 1 ? "star" : "stars",
          }
        : null
      : status
        ? { kind: status, label: status, sub: "" }
        : null;

  const box = focusBox(viewport.width, viewport.height, viewport.mobile);
  const showNote = Boolean(noteText) && !viewport.mobile;

  const onLabel = (kind: "type" | "tech", value: string, family?: string) => {
    if (kind === "type") {
      track("tag_selected", { tag: value, family: null });
      setState({
        filter: type,
        tag: null,
        family: null,
        view: "home",
        focusId: null,
      });
      return;
    }
    const tag = normalizeExplorerKey(value);
    const resolved = family ?? tag;
    track("tag_selected", { tag, family: resolved });
    setState({
      filter: "all",
      tag,
      family: resolved,
      view: "home",
      focusId: null,
    });
  };

  const onLink = (kind: string, label: string) => {
    track("item_link_clicked", { item: focusId, type, target: kind, label });
  };

  return (
    <>
      <div className="xp-focus-info">
        {type === "oss" && owner ? (
          <div className="xp-focus-owner">
            {avatar ? (
              <img src={avatar.src} alt="" width={34} height={34} />
            ) : null}
            <span>{owner}</span>
          </div>
        ) : null}
        <h2 className={title.length > 28 && type === "log" ? "long" : ""}>
          {title}
        </h2>
        {tagline ? <p>{tagline}</p> : null}
        <div className="xp-focus-links">
          {primary ? (
            <a
              className="go"
              href={primary.url}
              target="_blank"
              rel="noreferrer"
              onClick={() => onLink("primary", primary.label)}
            >
              {primary.label} ↗
            </a>
          ) : null}
          {source ? (
            <a
              href={source.url}
              target="_blank"
              rel="noreferrer"
              onClick={() => onLink("source", source.label)}
            >
              {source.label} ↗
            </a>
          ) : null}
          {page ? (
            <a href={page.url} onClick={() => onLink("page", page.label)}>
              {page.label} →
            </a>
          ) : null}
          {external.map((link) => (
            <a
              key={link.url}
              href={link.url}
              target="_blank"
              rel="noreferrer"
              onClick={() => onLink("external", link.label)}
            >
              {link.label} ↗
            </a>
          ))}
          {failed && card ? (
            <a className="go" href={card.href}>
              {card.title} →
            </a>
          ) : null}
        </div>
      </div>

      <div className="xp-focus-stickers">
        {visibleStickers.map((sticker) => (
          <button
            key={sticker.key}
            type="button"
            style={
              sticker.kind === "type"
                ? { background: TYPE_COLOR[type] }
                : undefined
            }
            onClick={() =>
              onLabel(
                sticker.kind,
                sticker.label,
                sticker.kind === "tech" ? sticker.family : undefined,
              )
            }
          >
            {sticker.label}
          </button>
        ))}
      </div>

      {showNote ? <aside className="xp-focus-note">{noteText}</aside> : null}

      {stamp ? (
        <div
          className={`xp-focus-stamp ${stamp.kind}`}
          style={
            viewport.mobile
              ? {
                  top: box.top + 16,
                  left: box.left + box.width - 58,
                  right: "auto",
                  bottom: "auto",
                }
              : undefined
          }
        >
          <span>
            {stamp.label}
            {stamp.sub ? <small>{stamp.sub}</small> : null}
          </span>
        </div>
      ) : null}

      <div className="xp-focus-nav">
        <button
          type="button"
          aria-label="previous item"
          onClick={() => step(-1)}
        >
          ‹
        </button>
        <button
          type="button"
          className="x"
          aria-label="close"
          ref={closeRef}
          onClick={() => close("x")}
        >
          ×
        </button>
        <button type="button" aria-label="next item" onClick={() => step(1)}>
          ›
        </button>
      </div>

      {detail?.tallImage ? (
        <div
          className="xp-focus-pan"
          style={{
            left: box.left,
            top: box.top,
            width: box.width,
            height: box.height,
          }}
        >
          <TallPan image={detail.tallImage} alt={title} />
        </div>
      ) : null}
    </>
  );
}
