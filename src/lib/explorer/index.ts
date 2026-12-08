import { getImage } from "astro:assets";
import type { ImageMetadata } from "astro";
import type { CollectionEntry } from "astro:content";
import contributions from "../../data/contributions.json";
import upstreamStats from "../../data/upstream.json";
import { formatSurfaceLabel, publishedWorks, sortWorks } from "../works";
import {
  normalizeExplorerKey,
  techFamiliesFor,
  techFamilyFor,
  type TechFamilyId,
} from "./taxonomy";
import type {
  ExplorerCard,
  ExplorerContributionPull,
  ExplorerData,
  ExplorerDetail,
  ExplorerHeatmapCell,
  ExplorerImage,
  ExplorerLink,
  ExplorerPosterPalette,
  ExplorerThumbnails,
  ExplorerUpstreamStats,
} from "./types";

export * from "./taxonomy";
export * from "./types";

export const EXPLORER_SMALL_THUMBNAIL_WIDTH = 160;
export const EXPLORER_GRID_THUMBNAIL_WIDTH = 480;
export const EXPLORER_TALL_IMAGE_WIDTH = 960;
export const EXPLORER_AVATAR_WIDTH = 96;

export interface ExplorerCollections {
  works: CollectionEntry<"works">[];
  upstream: CollectionEntry<"upstream">[];
  posts: CollectionEntry<"posts">[];
  notes: CollectionEntry<"notes">[];
}

const POSTER_PALETTES: ExplorerPosterPalette[] = [
  ["#2f4bff", "#8a5bff", "#ffffff"],
  ["#ff5d5d", "#ff9a3d", "#1b0b05"],
  ["#e8ff4a", "#9ef06a", "#10180a"],
  ["#00795a", "#12b886", "#ffffff"],
  ["#d6249f", "#ff6ec7", "#ffffff"],
  ["#0369a1", "#22b8f0", "#ffffff"],
  ["#ffb703", "#ffe066", "#231800"],
  ["#6d28d9", "#c026d3", "#ffffff"],
];

const hashId = (id: string) => {
  let hash = 2166136261;
  for (const character of id) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

export const posterPaletteFor = (id: string): ExplorerPosterPalette =>
  POSTER_PALETTES[hashId(id) % POSTER_PALETTES.length];

const rendition = async (
  source: ImageMetadata,
  maximumWidth: number,
): Promise<ExplorerImage> => {
  const width = Math.min(maximumWidth, source.width);
  const image = await getImage({ src: source, width, format: "webp" });

  return {
    src: image.src,
    width,
    height: Math.round((source.height / source.width) * width),
  };
};

const thumbnails = async (
  source: ImageMetadata,
): Promise<ExplorerThumbnails> => ({
  small: await rendition(source, EXPLORER_SMALL_THUMBNAIL_WIDTH),
  grid: await rendition(source, EXPLORER_GRID_THUMBNAIL_WIDTH),
});

const uniqueFilterKeys = (values: (string | undefined)[]) => [
  ...new Set(
    values
      .filter((value): value is string => Boolean(value))
      .map((value) => normalizeExplorerKey(value))
      .filter(Boolean),
  ),
];

const sourceLabel = (source: "open" | "closed" | "private" | undefined) => {
  if (source === "open") return "open source";
  if (source === "closed") return "closed source";
  if (source === "private") return "private";
  return undefined;
};

const detailHref = (id: string) => `/explorer/items/${id}.json`;
const workHref = (id: string) => `/projects/${id}/`;
const postHref = (id: string) => `/log/${id}/`;
const noteHref = (id: string) => `/log/#log-note-${id}`;
const ossHref = (id: string) => `/oss/${id}/`;
const repoUrl = (repo: string) => `https://github.com/${repo}`;

const cardOf = (detail: ExplorerDetail): ExplorerCard => ({
  id: detail.id,
  type: detail.type,
  title: detail.title,
  href: detail.href,
  detailHref: detail.detailHref,
  cover: detail.cover,
  filterKeys: detail.filterKeys,
});

const searchText = (detail: Omit<ExplorerDetail, "searchText">) =>
  [
    detail.title,
    detail.tagline,
    detail.type,
    detail.status,
    detail.surface,
    detail.owner,
    detail.repo,
    detail.note,
    detail.proof,
    detail.project?.name,
    ...detail.traits,
    ...detail.families,
    ...detail.stack.map(({ value }) => value),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

const withSearchText = (
  detail: Omit<ExplorerDetail, "searchText">,
): ExplorerDetail => ({
  ...detail,
  searchText: searchText(detail),
});

const workDetails = async (
  works: CollectionEntry<"works">[],
): Promise<ExplorerDetail[]> =>
  Promise.all(
    sortWorks(publishedWorks(works)).map(async (work) => {
      const surface = formatSurfaceLabel(work.data.labels.surface);
      const source = sourceLabel(work.data.labels.source);
      const traits = [work.data.labels.runtime, source].filter(
        (trait): trait is string => Boolean(trait),
      );
      const families = new Set<TechFamilyId>(techFamiliesFor(work.data.stack));

      if (work.data.labels.surface) {
        if (["web", "mobile", "extension"].includes(work.data.labels.surface)) {
          families.add("frontend");
        }
        if (
          ["desktop", "macos", "ios", "android"].includes(
            work.data.labels.surface,
          )
        ) {
          families.add("native-apps");
        }
        if (["api", "mcp", "bot"].includes(work.data.labels.surface)) {
          families.add("backend");
        }
        if (work.data.labels.surface === "model") families.add("ai-models");
      }

      const type = work.data.scale === "model" ? "model" : "app";
      const links: ExplorerLink[] = [
        {
          label: work.data.primary.label,
          url: work.data.primary.url,
          kind: "primary",
        },
      ];
      if (work.data.repo) {
        links.push({
          label: "Source",
          url: repoUrl(work.data.repo.id),
          kind: "source",
        });
      }
      links.push({ label: "Details", url: workHref(work.id), kind: "page" });

      const familyList = [...families];
      const detail = withSearchText({
        id: work.id,
        type,
        title: work.data.name,
        href: workHref(work.id),
        detailHref: detailHref(work.id),
        cover: work.data.preview
          ? {
              kind: "screenshot",
              thumbnails: await thumbnails(work.data.preview.still),
            }
          : {
              kind: "poster",
              headline: work.data.hero?.value ?? work.data.name,
              label:
                work.data.hero?.label ?? surface ?? work.data.scale ?? "work",
              palette: posterPaletteFor(work.id),
            },
        filterKeys: uniqueFilterKeys([
          type,
          work.data.status,
          work.data.scale,
          work.data.labels.surface,
          surface,
          ...traits,
          ...work.data.stack,
          ...familyList,
        ]),
        tagline: work.data.summary,
        status: work.data.status,
        surface,
        stack: work.data.stack.map((value) => ({
          value,
          family: techFamilyFor(value),
        })),
        traits,
        families: familyList,
        links,
        repo: work.data.repo?.id,
        tallImage: work.data.preview?.tall
          ? await rendition(work.data.preview.tall, EXPLORER_TALL_IMAGE_WIDTH)
          : undefined,
        hero: work.data.hero,
        proof: work.data.highlight?.proof,
      });

      return detail;
    }),
  );

const statsByRepo = new Map(
  upstreamStats.repos.map(
    (stats) => [stats.repo.toLowerCase(), stats] as const,
  ),
);

const pullsByRepo = new Map<string, ExplorerContributionPull[]>();
for (const pull of contributions.prs) {
  const key = pull.repo.toLowerCase();
  pullsByRepo.set(key, [
    ...(pullsByRepo.get(key) ?? []),
    {
      title: pull.title,
      url: pull.url,
      state: pull.state === "open" ? "open" : "merged",
      credit: pull.credit,
      updatedAt: pull.updatedAt,
    },
  ]);
}

const upstreamDetails = async (
  upstream: CollectionEntry<"upstream">[],
): Promise<ExplorerDetail[]> => {
  const details = await Promise.all(
    upstream.map(async (entry) => {
      const [owner, name] = entry.data.repo.split("/");
      const stats = statsByRepo.get(entry.data.repo.toLowerCase());
      const families = techFamiliesFor(entry.data.stack);
      const upstreamDetail: ExplorerUpstreamStats = {
        stars: stats?.stars ?? 0,
        merged: stats?.merged ?? 0,
        open: stats?.open ?? 0,
        coAuthoredCommits: stats?.coAuthoredCommits ?? 0,
        rank: entry.data.rank,
        recentPulls: pullsByRepo.get(entry.data.repo.toLowerCase()) ?? [],
      };
      const note = (entry.body ?? "").trim();
      const detail = withSearchText({
        id: entry.id,
        type: "oss",
        title: name,
        href: ossHref(entry.id),
        detailHref: detailHref(entry.id),
        cover: {
          kind: "oss",
          thumbnails: await thumbnails(entry.data.preview.still),
          avatar: await rendition(entry.data.avatar, EXPLORER_AVATAR_WIDTH),
          owner,
          stars: upstreamDetail.stars,
          rank: entry.data.rank,
        },
        filterKeys: uniqueFilterKeys([
          "oss",
          "upstream",
          owner,
          entry.data.rank,
          ...entry.data.stack,
          ...families,
        ]),
        tagline: entry.data.description,
        stack: entry.data.stack.map((value) => ({
          value,
          family: techFamilyFor(value),
        })),
        traits: ["upstream"],
        families,
        links: [
          {
            label: "View on GitHub",
            url: repoUrl(entry.data.repo),
            kind: "primary",
          },
          { label: "Details", url: ossHref(entry.id), kind: "page" },
        ],
        repo: entry.data.repo,
        owner,
        upstream: upstreamDetail,
        tallImage: entry.data.preview.tall
          ? await rendition(entry.data.preview.tall, EXPLORER_TALL_IMAGE_WIDTH)
          : undefined,
        note,
      });

      return detail;
    }),
  );

  return details.sort(
    (a, b) => (b.upstream?.stars ?? 0) - (a.upstream?.stars ?? 0),
  );
};

const plainText = (markdown: string) =>
  markdown
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[`*_>#]/g, "")
    .replace(/\s+/g, " ")
    .trim();

const noteText = (note: CollectionEntry<"notes">) => {
  const lines = (note.body ?? "").trim().split("\n");
  const titleIndex = lines.findIndex((line) => /^#{1,6}\s/.test(line));
  const title =
    titleIndex >= 0
      ? lines[titleIndex].replace(/^#{1,6}\s+/, "").trim()
      : note.id.replaceAll("-", " ");
  const body = plainText(
    lines.slice(titleIndex >= 0 ? titleIndex + 1 : 0).join(" "),
  );

  return { title, body };
};

const logDetails = (
  posts: CollectionEntry<"posts">[],
  notes: CollectionEntry<"notes">[],
  works: CollectionEntry<"works">[],
): ExplorerDetail[] => {
  const projectFor = (projectId: string | undefined) => {
    const project = works.find((work) => work.id === projectId);
    return project
      ? {
          id: project.id,
          name: project.data.name,
          href: workHref(project.id),
        }
      : undefined;
  };

  const postDetails = posts
    .filter((post) => !post.data.draft)
    .map((post) => {
      const project = projectFor(post.data.project?.id);
      const detail = withSearchText({
        id: post.id,
        type: "log",
        title: post.data.title,
        href: postHref(post.id),
        detailHref: detailHref(post.id),
        cover: {
          kind: "note",
          date: post.data.date.toISOString().slice(0, 10),
          projectName: project?.name,
        },
        filterKeys: uniqueFilterKeys([
          "log",
          "post",
          project?.name,
          ...post.data.tags,
        ]),
        tagline: post.data.description,
        stack: [],
        traits: post.data.tags,
        families: [],
        links: [
          { label: "Read the log", url: postHref(post.id), kind: "page" },
        ],
        date: post.data.date.toISOString().slice(0, 10),
        logKind: "post",
        project,
      });

      return detail;
    });

  const noteDetails = notes.map((note) => {
    const project = projectFor(note.data.project?.id);
    const text = noteText(note);
    const href = noteHref(note.id);
    const detail = withSearchText({
      id: note.id,
      type: "log",
      title: text.title,
      href,
      detailHref: detailHref(note.id),
      cover: {
        kind: "note",
        date: note.data.date.toISOString().slice(0, 10),
        projectName: project?.name,
      },
      filterKeys: uniqueFilterKeys(["log", "note", project?.name]),
      tagline: text.body,
      stack: [],
      traits: ["note"],
      families: [],
      links: [
        ...(note.data.link
          ? [
              {
                label: note.data.link.label,
                url: note.data.link.url,
                kind: "external" as const,
              },
            ]
          : []),
        {
          label: "Open the log",
          url: noteHref(note.id),
          kind: "page" as const,
        },
      ],
      date: note.data.date.toISOString().slice(0, 10),
      logKind: "note",
      project,
      note: text.body,
    });

    return detail;
  });

  return [...postDetails, ...noteDetails].sort((a, b) =>
    (b.date ?? "").localeCompare(a.date ?? ""),
  );
};

export const createHeatmap = (): ExplorerHeatmapCell[] =>
  contributions.calendar.map((day) => ({
    date: day.date,
    count: day.count,
    level:
      day.count === 0
        ? 0
        : day.count < 3
          ? 1
          : day.count < 10
            ? 2
            : day.count < 30
              ? 3
              : 4,
  }));

const interleaveByType = (lanes: ExplorerDetail[][]) => {
  const details: ExplorerDetail[] = [];
  for (let index = 0; ; index += 1) {
    let found = false;
    for (const lane of lanes) {
      const detail = lane[index];
      if (!detail) continue;
      details.push(detail);
      found = true;
    }
    if (!found) return details;
  }
};

/** Adopts content collections and generated GitHub data into explorer view data. */
export const createExplorerData = async ({
  works,
  upstream,
  posts,
  notes,
}: ExplorerCollections): Promise<ExplorerData> => {
  const details = interleaveByType([
    await workDetails(works),
    await upstreamDetails(upstream),
    logDetails(posts, notes, publishedWorks(works)),
  ]);

  const seen = new Map<string, number>();
  for (const detail of details) {
    seen.set(detail.id, (seen.get(detail.id) ?? 0) + 1);
  }
  const duplicates = [...seen.entries()]
    .filter(([, count]) => count > 1)
    .map(([id]) => id);
  if (duplicates.length > 0) {
    throw new Error(
      `Explorer item ids must be unique across content collections: ${duplicates.join(", ")}`,
    );
  }

  return {
    cards: details.map(cardOf),
    details,
    heatmap: createHeatmap(),
  };
};

export const compactStars = (stars: number) =>
  stars >= 1000
    ? `${(stars / 1000).toFixed(1).replace(".0", "")}k`
    : String(stars);
