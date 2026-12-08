import { setState } from "./store";
import "./about.css";

export type AboutColor =
  | "app"
  | "model"
  | "oss"
  | "log"
  | "ink"
  | "sky"
  | "coral";

export interface AboutSection {
  label: string;
  color: AboutColor;
  /** pre-rendered HTML of the entry body */
  html: string;
}

export interface AboutLink {
  label: string;
  url: string;
}

const COLORS: Record<AboutColor, string> = {
  app: "#2f4bff",
  model: "#b0189e",
  oss: "#00733b",
  log: "#c23d00",
  ink: "#161616",
  sky: "#0369a1",
  coral: "#ff5d5d",
};

/** About view: content-file sections plus the social row. */
export default function About({
  sections,
  links,
}: {
  sections: AboutSection[];
  links: AboutLink[];
}) {
  return (
    <section className="xp-about">
      <button
        className="xp-about-close"
        onClick={() => setState({ view: "home", focusId: null })}
      >
        close
      </button>
      {sections.map((s) => (
        <div
          className="xp-about-box"
          key={s.label}
          style={{ borderColor: COLORS[s.color] }}
        >
          <span
            className="xp-about-label mono"
            style={{ background: COLORS[s.color] }}
          >
            {s.label}
          </span>
          <div dangerouslySetInnerHTML={{ __html: s.html }} />
        </div>
      ))}
      <nav className="xp-social" aria-label="Contact">
        {links.map((l) => (
          <a key={l.url} href={l.url}>
            {l.label}
          </a>
        ))}
      </nav>
    </section>
  );
}
