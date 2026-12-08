import { setState } from "./store";
import { track } from "./track";

const ROLES = [
  "founder",
  "CTO",
  "product engineer",
  "forward-deployed engineer",
  "AI engineer",
  "toolmaker",
  "OSS contributor",
];

/** STUB: owned by the shell. Avatar, name, cycling role, nav. */
export default function Header({ avatar }: { avatar: string }) {
  return (
    <header className="xp-header">
      <a href="/" className="who">
        <img src={avatar} alt="" />
        <div>
          <b>Quino Terrasa</b>
          <span>{ROLES[0]}</span>
        </div>
      </a>
      <nav>
        <a href="/projects">projects</a>
        <a href="/log">log</a>
        <a
          href="/about"
          onClick={(e) => {
            e.preventDefault();
            setState({ view: "about", focusId: null });
            track("about_opened");
          }}
        >
          about me
        </a>
      </nav>
    </header>
  );
}
