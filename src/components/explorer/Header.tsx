import { useEffect, useState } from "react";
import "./header.css";

const ROLES = [
  "founder",
  "CTO",
  "product engineer",
  "forward-deployed engineer",
  "AI engineer",
  "toolmaker",
  "OSS contributor",
];

export type Section = "projects" | "log" | "about";

const NAV: { id: Section; href: string; label: string }[] = [
  { id: "projects", href: "/projects/", label: "projects" },
  { id: "log", href: "/log/", label: "log" },
  { id: "about", href: "/about/", label: "about me" },
];

/** Avatar, name (as in og.png), cycling role and real page links. Site wide. */
export default function Header({ current }: { current?: Section }) {
  const [role, setRole] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(
      () => setRole((r) => (r + 1) % ROLES.length),
      2600,
    );
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="xp-header">
      <a href="/" className="who">
        <img src="/avatar.jpg" alt="" width={52} height={52} />
        <div>
          <b>
            Quino <em>Terrasa.</em>
          </b>
          <span>{ROLES[role]}</span>
        </div>
      </a>
      <nav aria-label="Main">
        {NAV.map((item) => (
          <a
            key={item.id}
            href={item.href}
            aria-current={current === item.id ? "page" : undefined}
          >
            {item.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
