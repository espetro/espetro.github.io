/** Single entry point for analytics events. Wired to PostHog in the tracking package. */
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

export const track = (
  event: TrackEvent,
  props: Record<string, unknown> = {},
) => {
  void event;
  void props;
};
