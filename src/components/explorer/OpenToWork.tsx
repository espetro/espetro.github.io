import { track } from "./track";
import "./heat.css";

/** The open to work sticker. A link to the public email. Ports #otw. */
export default function OpenToWork() {
  return (
    <a
      className="xp-otw"
      href="mailto:hey@illo.fyi"
      aria-label="Open to work, let’s talk: email hey@illo.fyi"
      onClick={() =>
        track("contact_clicked", { channel: "email", from: "sticker" })
      }
    >
      <span className="xp-otw-rocket" aria-hidden="true">
        🚀
      </span>
      OPEN TO
      <br />
      WORK
      <small>let’s talk ↗</small>
    </a>
  );
}
