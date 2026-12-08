import { strict as assert } from "node:assert";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import {
  hasCoAuthorTrailer,
  mergeUpstreamStats,
  upstreamRepos,
} from "./refresh-contributions.ts";

test("hasCoAuthorTrailer matches trailer lines naming the user", () => {
  const trailer = [
    "Some work",
    "",
    "Co-authored-by: Quino Terrasa <26749475+espetro@users.noreply.github.com>",
  ].join("\n");
  assert.equal(hasCoAuthorTrailer(trailer), true);
});

test("hasCoAuthorTrailer matches the noreply email identity", () => {
  const trailer = [
    "hrowable so AOT compilers prune Intl (#10906)",
    "",
    "Co-authored-by: Quino Terrasa <26749475+espetro@users.noreply.github.com>",
  ].join("\n");
  assert.equal(hasCoAuthorTrailer(trailer), true);
});

test("hasCoAuthorTrailer matches the josocjoq identity", () => {
  const trailer = [
    "Adapted from #26621.",
    "",
    "Co-authored-by: Joaquin Terrasa <josocjoq+dev@pm.me>",
  ].join("\n");
  assert.equal(hasCoAuthorTrailer(trailer), true);
});

test("hasCoAuthorTrailer matches the oss@illo.fyi identity", () => {
  const trailer = [
    "Work",
    "",
    "Co-authored-by: Quino <oss@illo.fyi>",
  ].join("\n");
  assert.equal(hasCoAuthorTrailer(trailer), true);
});

test("hasCoAuthorTrailer is case-insensitive on the trailer", () => {
  const trailer = "CO-AUTHORED-BY: Quino <espetro>";
  assert.equal(hasCoAuthorTrailer(trailer), true);
});

test("hasCoAuthorTrailer ignores a mere body mention", () => {
  const body = "Thanks to @espetro for the review.\n\nNo trailer here.";
  assert.equal(hasCoAuthorTrailer(body), false);
});

test("hasCoAuthorTrailer ignores trailers for other people", () => {
  const trailer = [
    "Work",
    "",
    "Co-authored-by: Someone Else <someone@example.com>",
  ].join("\n");
  assert.equal(hasCoAuthorTrailer(trailer), false);
});

test("hasCoAuthorTrailer requires the co-authored-by prefix", () => {
  assert.equal(hasCoAuthorTrailer("espetro did a thing"), false);
});

test("upstreamRepos reads one repo per content folder", async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), "upstream-repos-"));
  t.after(() => rm(root, { recursive: true, force: true }));

  await mkdir(path.join(root, "vercel-labs-scriptc"));
  await writeFile(
    path.join(root, "vercel-labs-scriptc", "index.md"),
    [
      "---",
      "repo: vercel-labs/scriptc",
      'description: "TypeScript-to-native compiler."',
      "---",
      "",
      "Maintainers re-author the PRs.",
      "",
    ].join("\n"),
  );
  await mkdir(path.join(root, "stablyai-orca"));
  await writeFile(
    path.join(root, "stablyai-orca", "index.md"),
    [
      "---",
      "repo: stablyai/orca",
      'description: "Run a fleet of coding agents."',
      "---",
      "",
      "Parallel macOS helper builds.",
      "",
    ].join("\n"),
  );
  // A folder without a repo line is skipped.
  await mkdir(path.join(root, "draft"));
  await writeFile(
    path.join(root, "draft", "index.md"),
    ["---", 'description: "No repo here."', "---", ""].join("\n"),
  );

  const repos = await upstreamRepos(root);
  assert.deepEqual(repos, ["stablyai/orca", "vercel-labs/scriptc"]);
});

test("upstreamRepos returns empty for a missing directory", async () => {
  assert.deepEqual(await upstreamRepos("/does/not/exist"), []);
});

test("mergeUpstreamStats keeps the cached counts of a failed repo", () => {
  const fresh = [
    {
      repo: "stablyai/orca",
      stars: 163658,
      merged: 1,
      open: 4,
      coAuthoredCommits: 1,
    },
  ];
  const cached = [
    {
      repo: "vercel-labs/scriptc",
      stars: 6726,
      merged: 0,
      open: 0,
      coAuthoredCommits: 29,
    },
  ];
  // The scriptc refresh failed, so its cached counts stand in: no zeros.
  assert.deepEqual(mergeUpstreamStats(fresh, cached), [
    {
      repo: "stablyai/orca",
      stars: 163658,
      merged: 1,
      open: 4,
      coAuthoredCommits: 1,
    },
    {
      repo: "vercel-labs/scriptc",
      stars: 6726,
      merged: 0,
      open: 0,
      coAuthoredCommits: 29,
    },
  ]);
});

test("mergeUpstreamStats prefers the fresh counts of a refreshed repo", () => {
  const fresh = [
    {
      repo: "vercel-labs/scriptc",
      stars: 6727,
      merged: 0,
      open: 17,
      coAuthoredCommits: 29,
    },
  ];
  const cached = [
    {
      repo: "vercel-labs/scriptc",
      stars: 6726,
      merged: 0,
      open: 0,
      coAuthoredCommits: 29,
    },
  ];
  assert.deepEqual(mergeUpstreamStats(fresh, cached), fresh);
});

test("mergeUpstreamStats sorts by stars, descending", () => {
  const stats = [
    { repo: "b/b", stars: 10, merged: 0, open: 0, coAuthoredCommits: 0 },
    { repo: "a/a", stars: 100, merged: 0, open: 0, coAuthoredCommits: 0 },
    { repo: "c/c", stars: 50, merged: 0, open: 0, coAuthoredCommits: 0 },
  ];
  assert.deepEqual(
    mergeUpstreamStats(stats, []).map((repo) => repo.repo),
    ["a/a", "c/c", "b/b"],
  );
});
