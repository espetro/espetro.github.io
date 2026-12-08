import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { GITHUB } from "../consts";

const API_URL = "https://api.github.com";
const EXCLUDED_OWNERS = ["bolojs", "browser-containers", "i-amrita"];
const UPSTREAM_DIR = path.resolve(import.meta.dirname, "../../content/upstream");
const UPSTREAM_OUT = path.resolve(import.meta.dirname, "../data/upstream.json");

// Identities the user publishes under, matched against the Co-authored-by
// trailer. GitHub's commit search indexes the whole trailer text, so a single
// search per identity finds the commits; the noreply email
// (26749475+espetro@users.noreply.github.com) is covered by "espetro".
const COAUTHOR_IDENTITIES = ["espetro", "josocjoq", "oss@illo.fyi"];

interface SearchResultItem {
  title: string;
  html_url: string;
  url: string;
  updated_at: string;
  repository_url: string;
}

interface RepoDetail {
  stargazers_count: number;
  default_branch: string;
}

interface PullRequest {
  title: string;
  url: string;
  apiUrl: string;
  repo: string;
  repoStars: number;
  state: "merged" | "open";
  credit: "authored" | "co-authored" | "mentioned";
  updatedAt: string;
}

interface UpstreamStats {
  repo: string;
  stars: number;
  merged: number;
  open: number;
  coAuthoredCommits: number;
}

interface UpstreamCache {
  generatedAt: string;
  repos: UpstreamStats[];
}

class RateLimitError extends Error {}

function requestHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "illo.fyi-refresh-contributions",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

function apiError(response: Response, url: string): Error {
  if (response.status === 403 || response.status === 429) {
    const reset = response.headers.get("x-ratelimit-reset");
    const resetAt = reset
      ? `${reset} (${new Date(Number(reset) * 1000).toISOString()})`
      : "unknown";
    return new RateLimitError(
      `GitHub API rate limit hit (HTTP ${response.status}) for ${url}. x-ratelimit-reset: ${resetAt}`,
    );
  }
  return new Error(`GitHub API request failed: ${response.status} ${url}`);
}

async function ghJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { headers: requestHeaders() });
  if (!response.ok) throw apiError(response, url);
  return (await response.json()) as T;
}

// The search API allows only 30 requests a minute. A refresh needs more than
// that across the tracked repos, so wait out the limit instead of falling
// back to stale counts. `x-ratelimit-remaining` tells us when the budget is
// spent; `x-ratelimit-reset` says when it comes back.
async function waitForSearchBudget(): Promise<void> {
  const response = await fetch(`${API_URL}/rate_limit`, {
    headers: requestHeaders(),
  });
  if (!response.ok) return;
  const body = (await response.json()) as {
    resources?: { search?: { remaining: number; reset: number } };
  };
  const search = body.resources?.search;
  if (!search || search.remaining > 0) return;
  const waitSeconds = Math.max(1, search.reset - Math.floor(Date.now() / 1000));
  console.warn(
    `Search rate limit exhausted; waiting ${waitSeconds}s before retrying.`,
  );
  await new Promise((resolve) => setTimeout(resolve, waitSeconds * 1000 + 1000));
}

// Search endpoints are the only rate-limited ones used here; retry them
// after the budget resets.
async function ghSearchJson<T>(url: string): Promise<T> {
  let lastStatus = 0;
  for (let attempt = 0; attempt < 5; attempt++) {
    const response = await fetch(url, { headers: requestHeaders() });
    if (response.ok) return (await response.json()) as T;
    lastStatus = response.status;
    if (response.status !== 403 && response.status !== 429) {
      throw apiError(response, url);
    }
    await waitForSearchBudget();
  }
  throw new Error(
    `GitHub API request failed: ${lastStatus} ${url} (rate limit did not recover)`,
  );
}

// Authored and co-authored counts as shipped work: the authored query catches
// PRs opened by the user; the mentions query catches PRs opened by others that
// credit the user's work via a Co-authored-by trailer (verified per commit
// below). Anything mentioned but not co-authored is display-only.
function searchUrl(
  kind: "authored" | "mentioned",
  state: "open" | "merged",
): string {
  const lastYear = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const query = [
    kind === "authored" ? `author:${GITHUB.USER}` : `mentions:${GITHUB.USER}`,
    "type:pr",
    "is:public",
    `is:${state}`,
    `updated:>=${lastYear}`,
    ...[...GITHUB.ORGS, ...EXCLUDED_OWNERS, GITHUB.USER].map(
      (owner) => `-user:${owner}`,
    ),
  ].join(" ");
  const url = new URL(`${API_URL}/search/issues`);
  url.searchParams.set("q", query);
  url.searchParams.set("sort", "updated");
  url.searchParams.set("order", "desc");
  url.searchParams.set("per_page", "30");
  return url.toString();
}

function repoFromUrl(repositoryUrl: string): string {
  const parts = new URL(repositoryUrl).pathname.split("/").filter(Boolean);
  const owner = parts[1];
  const repo = parts[2];
  if (!owner || !repo)
    throw new Error(`Unexpected repository URL: ${repositoryUrl}`);
  return `${owner}/${repo}`;
}

interface CommitMessage {
  commit: { message: string };
}

// A mentions hit is co-authored when one of the PR's commits carries a
// Co-authored-by trailer naming the user. The trailer name and case are
// irrelevant; the identities the user publishes under are matched instead.
// Search returns issue-style API URLs; swap /issues/ for /pulls/ to hit the
// commits endpoint.
async function isCoAuthored(apiUrl: string): Promise<boolean> {
  const commits = await ghJson<CommitMessage[]>(
    apiUrl.replace("/issues/", "/pulls/") + "/commits",
  );
  return commits.some(({ commit }) => hasCoAuthorTrailer(commit.message));
}

interface TimelineCrossReference {
  event: string;
  source?: {
    issue?: {
      number: number;
      title: string;
      html_url: string;
      pull_request?: { merged_at: string | null; url: string };
    };
  };
}

// PRs that fix issues the user filed but that never mention the user carry
// real co-authored work the mentions query can't see. Walk the timelines of
// the user's closed issues for cross-referenced merged PRs and let the same
// trailer check decide credit; a hit enters the cache as co-authored even
// though no PR-level @-mention exists.
async function linkedPrsForClosedIssues(): Promise<SearchResultItem[]> {
  const lastYear = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const query = [
    `author:${GITHUB.USER}`,
    "type:issue",
    "is:public",
    "is:closed",
    `updated:>=${lastYear}`,
    ...[...GITHUB.ORGS, ...EXCLUDED_OWNERS, GITHUB.USER].map(
      (owner) => `-user:${owner}`,
    ),
  ].join(" ");
  const url = new URL(`${API_URL}/search/issues`);
  url.searchParams.set("q", query);
  url.searchParams.set("sort", "updated");
  url.searchParams.set("order", "desc");
  url.searchParams.set("per_page", "50");
  const { items } = await ghSearchJson<{ items: SearchResultItem[] }>(
    url.toString(),
  );

  const found: SearchResultItem[] = [];
  const seen = new Set<string>();
  for (const issue of items) {
    const timeline = await ghJson<TimelineCrossReference[]>(
      `${issue.url}/timeline?per_page=100`,
    );
    for (const event of timeline) {
      const pr = event.source?.issue;
      if (
        event.event !== "cross-referenced" ||
        !pr?.pull_request ||
        !pr.pull_request.merged_at
      )
        continue;
      if (seen.has(pr.html_url)) continue;
      seen.add(pr.html_url);
      found.push({
        title: pr.title,
        html_url: pr.html_url,
        url: pr.pull_request.url,
        updated_at: pr.pull_request.merged_at,
        repository_url: issue.repository_url,
      });
    }
  }
  return found;
}

// The tracked upstream repos are content: one folder per repo under
// content/upstream, each index.md carrying a `repo: owner/name` frontmatter
// line. Adding a folder is all it takes to track a new repo.
export async function upstreamRepos(
  upstreamDir: string = UPSTREAM_DIR,
): Promise<string[]> {
  let entries;
  try {
    entries = await readdir(upstreamDir, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
  const repos: string[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const source = await readFile(
      path.join(upstreamDir, entry.name, "index.md"),
      "utf-8",
    );
    const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    const repo = frontmatter?.[1]
      .match(/^repo:\s*["']?([^"'#\s]+)["']?\s*$/m)?.[1]
      ?.trim();
    if (repo) repos.push(repo);
  }
  return repos.sort((a, b) => a.localeCompare(b));
}

// True when the commit message carries a Co-authored-by trailer line naming
// one of the user's identities. Matching the trailer line (not just the
// needle anywhere in the message) avoids counting commits that merely
// mention the user in the body.
export function hasCoAuthorTrailer(message: string): boolean {
  for (const line of message.split("\n")) {
    const trimmed = line.trim().toLowerCase();
    if (!trimmed.startsWith("co-authored-by:")) continue;
    if (
      COAUTHOR_IDENTITIES.some((identity) =>
        trimmed.includes(identity.toLowerCase()),
      )
    ) {
      return true;
    }
  }
  return false;
}

interface CommitSearchItem {
  sha: string;
  commit: { message: string };
}

// Default-branch commits that credit the user in a Co-authored-by trailer,
// even when no PR of theirs was merged and they are not mentioned (this is
// how vercel-labs/scriptc credits them). Candidates come from the commit
// search, which indexes trailer text; each is confirmed locally and checked
// to be on the repo's default branch, so a commit that only ever lived on a
// feature branch is not counted.
async function coAuthoredCommitsFor(
  repo: string,
  defaultBranch: string,
): Promise<number> {
  const seen = new Map<string, CommitSearchItem>();
  for (const identity of COAUTHOR_IDENTITIES) {
    const url = new URL(`${API_URL}/search/commits`);
    url.searchParams.set("q", `repo:${repo} co-authored-by:${identity}`);
    url.searchParams.set("per_page", "100");
    const page = await ghSearchJson<{ items: CommitSearchItem[] }>(
      url.toString(),
    );
    for (const item of page.items ?? []) seen.set(item.sha, item);
  }

  let count = 0;
  for (const [sha, item] of seen) {
    if (!hasCoAuthorTrailer(item.commit.message)) continue;
    const compare = await ghJson<{ ahead_by?: number; behind_by?: number }>(
      `${API_URL}/repos/${repo}/compare/${encodeURIComponent(
        defaultBranch,
      )}...${sha}`,
    );
    if (compare.ahead_by === 0) count += 1;
  }
  return count;
}

async function upstreamStatsFor(repo: string): Promise<UpstreamStats> {
  const detail = await ghJson<RepoDetail>(
    `${API_URL}/repos/${repo.split("/").map(encodeURIComponent).join("/")}`,
  );
  const [open, merged, coAuthoredCommits] = await Promise.all([
    searchTotal(`repo:${repo} is:pr author:${GITHUB.USER} is:open`),
    searchTotal(`repo:${repo} is:pr author:${GITHUB.USER} is:merged`),
    coAuthoredCommitsFor(repo, detail.default_branch),
  ]);
  return {
    repo,
    stars: detail.stargazers_count,
    merged,
    open,
    coAuthoredCommits,
  };
}

async function searchTotal(query: string): Promise<number> {
  const url = new URL(`${API_URL}/search/issues`);
  url.searchParams.set("q", query);
  url.searchParams.set("per_page", "1");
  const { total_count } = await ghSearchJson<{ total_count: number }>(
    url.toString(),
  );
  return total_count;
}

// A failed or rate-limited request must not overwrite good data with zeros:
// read the existing cache first and keep each repo's previous counts when
// the fresh fetch did not complete.
async function readUpstreamCache(): Promise<UpstreamCache | null> {
  try {
    return JSON.parse(await readFile(UPSTREAM_OUT, "utf-8")) as UpstreamCache;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

// A failed or rate-limited request must not overwrite good data with zeros:
// the fresh counts and the cached ones are merged per repo, and a repo whose
// refresh failed keeps the counts it had. Repos in neither set are dropped.
export function mergeUpstreamStats(
  fresh: UpstreamStats[],
  cached: UpstreamStats[],
): UpstreamStats[] {
  const merged = new Map<string, UpstreamStats>();
  for (const repo of fresh) merged.set(repo.repo, repo);
  for (const repo of cached) {
    if (!merged.has(repo.repo)) merged.set(repo.repo, repo);
  }
  // Sort by stars, descending.
  return [...merged.values()].sort((a, b) => b.stars - a.stars);
}

async function writeUpstream(
  repos: string[],
  previous: UpstreamCache | null,
): Promise<void> {
  const fresh: UpstreamStats[] = [];
  const failed = new Set<string>();
  for (const repo of repos) {
    try {
      fresh.push(await upstreamStatsFor(repo));
    } catch (error) {
      console.warn(
        `Could not refresh ${repo}: ${
          error instanceof Error ? error.message : error
        }`,
      );
      failed.add(repo);
    }
  }
  // Keep the previous counts for the repos whose refresh failed, so a
  // rate-limited run never replaces good data with zeros.
  const cached = (previous?.repos ?? []).filter((repo) =>
    failed.has(repo.repo),
  );
  const stats = mergeUpstreamStats(fresh, cached);
  const cache: UpstreamCache = {
    generatedAt: new Date().toISOString(),
    repos: stats,
  };
  await mkdir(path.dirname(UPSTREAM_OUT), { recursive: true });
  await writeFile(UPSTREAM_OUT, `${JSON.stringify(cache, null, 2)}\n`, "utf-8");
  console.log(`Wrote ${stats.length} upstream repos to ${UPSTREAM_OUT}`);
}

async function main() {
  const [
    openAuthored,
    mergedAuthored,
    openMentioned,
    mergedMentioned,
    linkedPrs,
  ] = await Promise.all([
    ghSearchJson<{ items: SearchResultItem[] }>(searchUrl("authored", "open")),
    ghSearchJson<{ items: SearchResultItem[] }>(searchUrl("authored", "merged")),
    ghSearchJson<{ items: SearchResultItem[] }>(searchUrl("mentioned", "open")),
    ghSearchJson<{ items: SearchResultItem[] }>(searchUrl("mentioned", "merged")),
    linkedPrsForClosedIssues(),
  ]);

  const unique = new Map<string, PullRequest>();

  for (const [items, state, kind] of [
    [openAuthored.items, "open", "authored"],
    [mergedAuthored.items, "merged", "authored"],
    [openMentioned.items, "open", "mentioned"],
    [mergedMentioned.items, "merged", "mentioned"],
  ] as const) {
    for (const item of items) {
      if (unique.has(item.html_url)) {
        // Keep the strongest credit when a PR appears in both queries.
        if (kind === "authored") unique.get(item.html_url)!.credit = "authored";
        continue;
      }
      unique.set(item.html_url, {
        title: item.title,
        url: item.html_url,
        apiUrl: item.url,
        repo: repoFromUrl(item.repository_url),
        repoStars: 0,
        state,
        credit: kind,
        updatedAt: item.updated_at,
      });
    }
  }

  // Linked-PR pass: co-authored credit via the same trailer check. A PR that
  // also appears above keeps its stronger credit; mentioned-only hits are
  // verified below exactly like the mentions query results.
  for (const item of linkedPrs) {
    if (unique.has(item.html_url)) continue;
    unique.set(item.html_url, {
      title: item.title,
      url: item.html_url,
      apiUrl: item.url,
      repo: repoFromUrl(item.repository_url),
      repoStars: 0,
      state: "merged",
      credit: "mentioned",
      updatedAt: item.updated_at,
    });
  }

  // Verify co-authorship for mentioned-only PRs; those stay "mentioned".
  const mentionedOnly = [...unique.values()].filter(
    (pr) => pr.credit === "mentioned",
  );
  for (const pr of mentionedOnly) {
    if (await isCoAuthored(pr.apiUrl)) {
      pr.credit = "co-authored";
    }
  }

  const prs = [...unique.values()]
    .sort(
      (a, b) =>
        new Date(b.updatedAt).valueOf() - new Date(a.updatedAt).valueOf(),
    )
    .slice(0, 30);

  const repoStars = new Map<string, number>();
  for (const repo of new Set(prs.map((pr) => pr.repo))) {
    const url = `${API_URL}/repos/${repo
      .split("/")
      .map(encodeURIComponent)
      .join("/")}`;
    const detail = await ghJson<RepoDetail>(url);
    repoStars.set(repo, detail.stargazers_count);
  }

  const data = {
    generatedAt: new Date().toISOString(),
    prs: prs.map((pr) => ({ ...pr, repoStars: repoStars.get(pr.repo)! })),
    calendar: await fetchCalendar(),
  };
  const outPath = path.resolve(
    import.meta.dirname,
    "../data/contributions.json",
  );
  await mkdir(path.dirname(outPath), { recursive: true });
  await writeFile(outPath, `${JSON.stringify(data, null, 2)}\n`, "utf-8");
  console.log(`Wrote ${data.prs.length} contributions to ${outPath}`);

  const upstream = await upstreamRepos();
  const previous = await readUpstreamCache();
  await writeUpstream(upstream, previous);
}

// Public contribution calendar (last 12 months) from the GraphQL API —
// public contributions only; private ones need a token with repo scope.
interface CalendarDay {
  date: string;
  count: number;
}

async function fetchCalendar(): Promise<CalendarDay[]> {
  const query = `query($user: String!) {
    user(login: $user) {
      contributionsCollection {
        contributionCalendar {
          weeks { contributionDays { date contributionCount } }
        }
      }
    }
  }`;
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      ...requestHeaders(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables: { user: GITHUB.USER } }),
  });
  if (!response.ok) throw apiError(response, "https://api.github.com/graphql");
  const body = (await response.json()) as {
    data?: {
      user?: {
        contributionsCollection?: {
          contributionCalendar?: {
            weeks?: {
              contributionDays?: { date: string; contributionCount: number }[];
            }[];
          };
        };
      };
    };
  };
  const weeks =
    body.data?.user?.contributionsCollection?.contributionCalendar?.weeks ??
    [];
  return weeks.flatMap((week) =>
    (week.contributionDays ?? []).map((day) => ({
      date: day.date,
      count: day.contributionCount,
    })),
  );
}

// Only run when invoked directly, so tests can import the helpers above
// without hitting the network.
if (process.argv[1] && import.meta.filename === path.resolve(process.argv[1])) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
