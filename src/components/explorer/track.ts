/** Single entry point for analytics events. Wired to PostHog in the tracking package. */
import type { ExplorerItemType, FilterId, LayoutId } from "./types";

export type TrackEvent =
  | "loader_completed"
  | "loader_skipped"
  | "layout_changed"
  | "filter_changed"
  | "tag_selected"
  | "item_focused"
  | "item_closed"
  | "item_link_clicked"
  | "about_opened"
  | "contact_clicked";

/** How long the loader overlay took, in milliseconds. */
export interface LoaderCompletedProps {
  ms: number;
}

/** The loader was skipped or gave up. `ms` is the time spent before giving up. */
export interface LoaderSkippedProps {
  ms?: number;
  reason?: string;
}

/** The visitor picked a different layout. Auto rotation is not counted. */
export interface LayoutChangedProps {
  layout: LayoutId;
}

/** The visitor changed the filter (apps, models, oss, logs). */
export interface FilterChangedProps {
  filter: FilterId;
}

/** A tag sticker was selected. */
export interface TagSelectedProps {
  tag: string;
  family?: string | null;
}

/** An item was opened. `via` is how it was reached (layout, search, sticker). */
export interface ItemFocusedProps {
  item: string;
  type?: ExplorerItemType;
  layout?: LayoutId;
  via?: string;
}

/** An opened item was closed again. `dwell_ms` is how long it stayed open. */
export interface ItemClosedProps {
  item: string;
  dwell_ms: number | null;
  via?: string;
}

/** A link inside an item was followed. `target` is the kind of link. */
export interface ItemLinkClickedProps {
  item: string | null;
  label?: string;
  type?: ExplorerItemType;
  target?: string;
}

/** The about panel was opened. */
export interface AboutOpenedProps {
  from?: string;
}

/** A contact channel was used. `channel` is the channel, `from` the surface. */
export interface ContactClickedProps {
  channel: string;
  from?: string;
}

/** The properties each event carries. */
export interface TrackEventPropsMap {
  loader_completed: LoaderCompletedProps;
  loader_skipped: LoaderSkippedProps;
  layout_changed: LayoutChangedProps;
  filter_changed: FilterChangedProps;
  tag_selected: TagSelectedProps;
  item_focused: ItemFocusedProps;
  item_closed: ItemClosedProps;
  item_link_clicked: ItemLinkClickedProps;
  about_opened: AboutOpenedProps;
  contact_clicked: ContactClickedProps;
}

/** Properties of any event. */
export type TrackProps = TrackEventPropsMap[TrackEvent];

/** The part of the PostHog client this module uses. */
interface PosthogLike {
  capture: (event: string, props?: Record<string, unknown>) => void;
}

/** One entry of the dev-only `window.__events` log. */
export interface TrackedEvent {
  event: TrackEvent;
  props: Record<string, unknown>;
}

declare global {
  interface Window {
    /** Dev-only log of the events sent by this module. */
    __events?: TrackedEvent[];
    /** The PostHog client, set by the init script. */
    posthog?: Partial<PosthogLike>;
  }
}

/** Dispatched on `window` once PostHog is initialised. */
export const POSTHOG_READY_EVENT = "posthog:ready";

/** How many events are kept while PostHog is still missing. */
const MAX_PENDING = 50;

/**
 * True while developing. Outside a bundler (tests) `import.meta.env` is not
 * defined, so this stays false.
 */
const DEV = (() => {
  try {
    return import.meta.env?.DEV === true;
  } catch {
    return false;
  }
})();

let debugEvents = false;

/** Turn the `window.__events` log on or off. Used by the dev init script. */
export const setDebugEvents = (enabled: boolean) => {
  debugEvents = enabled;
};

/** The already initialised PostHog client, or null when there is none. */
const client = (): PosthogLike | null => {
  if (typeof window === "undefined") return null;
  const posthog = window.posthog;
  if (!posthog || typeof posthog.capture !== "function") return null;
  return posthog as PosthogLike;
};

const logEvent = (event: TrackEvent, props: Record<string, unknown>) => {
  if (typeof window === "undefined") return;
  if (!window.__events) window.__events = [];
  window.__events.push({ event, props });
};

/** Events sent before PostHog was ready. */
let pending: TrackedEvent[] = [];

const flush = (posthog: PosthogLike) => {
  const queued = pending;
  pending = [];
  for (const entry of queued) posthog.capture(entry.event, entry.props);
};

let registeredWindow: unknown = null;

/** PostHog may initialise after the first events are sent. When it does, the queued events go out too. */
const listenForReady = () => {
  if (typeof window === "undefined") return;
  if (registeredWindow === window) return;
  registeredWindow = window;
  // A new window means a new page, so the old queue is dropped.
  pending = [];
  window.addEventListener(POSTHOG_READY_EVENT, () => {
    const posthog = client();
    if (posthog) flush(posthog);
  });
};

export function track(
  event: "loader_completed",
  props: LoaderCompletedProps,
): void;
export function track(
  event: "loader_skipped",
  props?: LoaderSkippedProps,
): void;
export function track(event: "layout_changed", props: LayoutChangedProps): void;
export function track(event: "filter_changed", props: FilterChangedProps): void;
export function track(event: "tag_selected", props: TagSelectedProps): void;
export function track(event: "item_focused", props: ItemFocusedProps): void;
export function track(event: "item_closed", props: ItemClosedProps): void;
export function track(
  event: "item_link_clicked",
  props: ItemLinkClickedProps,
): void;
export function track(event: "about_opened", props?: AboutOpenedProps): void;
export function track(
  event: "contact_clicked",
  props: ContactClickedProps,
): void;
export function track(event: TrackEvent, props?: TrackProps): void;
export function track(event: TrackEvent, props?: TrackProps): void {
  try {
    const payload = { ...(props ?? {}) } as Record<string, unknown>;
    if (DEV || debugEvents) logEvent(event, payload);

    listenForReady();

    const posthog = client();
    if (posthog) {
      posthog.capture(event, payload);
      return;
    }

    if (typeof window === "undefined") return;
    if (pending.length >= MAX_PENDING) pending.shift();
    pending.push({ event, props: payload });
  } catch {
    // Analytics must never break the page.
  }
}
