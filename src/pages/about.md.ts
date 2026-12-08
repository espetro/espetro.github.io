import type { APIRoute } from "astro";
import { getCollection } from "astro:content";

const links = [
  {
    label: "let’s talk",
    url: "https://calendar.app.google/BFczRPo5PoRThqLK8",
  },
  { label: "email", url: "mailto:hey@illo.fyi" },
  { label: "github", url: "https://github.com/espetro" },
  { label: "linkedin", url: "https://linkedin.com/in/quinoterrasa" },
  { label: "x", url: "https://x.com/josocjoq" },
];

// Bodies are stored as HTML fragments; unwrap them back to markdown-ish text.
const toText = (html: string) =>
  html
    .replace(/<br\s*\/?>/g, "\n")
    .replace(/<\/?(b|strong)>/g, "**")
    .replace(/<\/?p>/g, "")
    .replace(/&amp;/g, "&")
    .trim();

// Same source as the /about page and the explorer about view: the `about` collection.
export const GET: APIRoute = async () => {
  const entries = (await getCollection("about")).sort(
    (a, b) => a.data.order - b.data.order,
  );
  const lines = [
    "# About me",
    "",
    ...entries.flatMap((entry) => [
      `## ${entry.data.label}`,
      "",
      toText(entry.body ?? ""),
      "",
    ]),
    "## Contact",
    "",
    ...links.map((link) => `- [${link.label}](${link.url})`),
    "",
  ];

  return new Response(`${lines.join("\n")}\n`, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
};
