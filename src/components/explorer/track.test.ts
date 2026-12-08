import { strict as assert } from "node:assert";
import { test } from "node:test";
import { POSTHOG_READY_EVENT, setDebugEvents, track } from "./track.ts";

interface Capture {
  event: string;
  props: Record<string, unknown>;
}

type CaptureFn = (event: string, props?: Record<string, unknown>) => void;

/** A fake PostHog client that records what it was asked to capture. */
const fakePosthog = () => {
  const captured: Capture[] = [];
  return {
    captured,
    capture: (event: string, props: Record<string, unknown> = {}) => {
      captured.push({ event, props });
    },
  };
};

/** Install a fake PostHog client on the fake window. */
const withWindow = (client: { capture: CaptureFn } | null) => {
  const events: { event: string; props: Record<string, unknown> }[] = [];
  const listeners: Record<string, (() => void)[]> = {};
  const fake = {
    __events: undefined as unknown[] | undefined,
    posthog: client ?? undefined,
    addEventListener: (type: string, handler: () => void) => {
      (listeners[type] ??= []).push(handler);
    },
    dispatch: (type: string) => {
      for (const handler of listeners[type] ?? []) handler();
    },
  };
  (globalThis as { window?: unknown }).window = fake;
  return { fake, events };
};

const originalWindow = (globalThis as { window?: unknown }).window;

test.afterEach(() => {
  (globalThis as { window?: unknown }).window = originalWindow;
  setDebugEvents(false);
});

test("track sends the event and its properties to posthog", () => {
  const client = fakePosthog();
  withWindow(client);

  track("item_focused", {
    item: "illo",
    type: "app",
    layout: "grid",
    via: "card",
  });

  assert.equal(client.captured.length, 1);
  assert.equal(client.captured[0].event, "item_focused");
  assert.deepEqual(client.captured[0].props, {
    item: "illo",
    type: "app",
    layout: "grid",
    via: "card",
  });
});

test("track sends every event name of the tracking board", () => {
  const client = fakePosthog();
  withWindow(client);

  track("loader_completed", { ms: 1200 });
  track("loader_skipped", { ms: 3000, reason: "timeout" });
  track("layout_changed", { layout: "sphere" });
  track("filter_changed", { filter: "oss" });
  track("tag_selected", { tag: "astro" });
  track("item_focused", {
    item: "a",
    type: "oss",
    layout: "sphere",
    via: "card",
  });
  track("item_closed", { item: "a", dwell_ms: 4200, via: "close" });
  track("item_link_clicked", { item: "a", type: "oss", target: "source" });
  track("about_opened", { from: "header" });
  track("contact_clicked", { channel: "email", from: "about" });

  assert.deepEqual(
    client.captured.map((c) => c.event),
    [
      "loader_completed",
      "loader_skipped",
      "layout_changed",
      "filter_changed",
      "tag_selected",
      "item_focused",
      "item_closed",
      "item_link_clicked",
      "about_opened",
      "contact_clicked",
    ],
  );
});

test("track does nothing when posthog is missing", () => {
  withWindow(null);

  track("layout_changed", { layout: "heart" });

  const fake = (globalThis as { window: { __events?: unknown[] } }).window;
  assert.equal(fake.__events, undefined);
});

test("track does not throw when posthog capture fails", () => {
  withWindow({
    capture: () => {
      throw new Error("blocked");
    },
  });

  assert.doesNotThrow(() => track("tag_selected", { tag: "astro" }));
});

test("track records the events in the dev log", () => {
  const client = fakePosthog();
  const { fake } = withWindow(client);
  setDebugEvents(true);

  track("filter_changed", { filter: "model" });

  assert.deepEqual(fake.__events, [
    { event: "filter_changed", props: { filter: "model" } },
  ]);
});

test("track queues the events sent before posthog is ready", () => {
  const client = fakePosthog();
  const { fake } = withWindow(null);

  track("loader_completed", { ms: 900 });
  assert.equal(client.captured.length, 0);

  fake.posthog = client;
  fake.dispatch(POSTHOG_READY_EVENT);

  assert.equal(client.captured.length, 1);
  assert.equal(client.captured[0].event, "loader_completed");
  assert.deepEqual(client.captured[0].props, { ms: 900 });
});

test("track copies the properties so later changes do not leak", () => {
  const client = fakePosthog();
  withWindow(client);

  const props = { ms: 10 };
  track("loader_completed", props);
  props.ms = 20;

  assert.equal(client.captured[0].props.ms, 10);
});
