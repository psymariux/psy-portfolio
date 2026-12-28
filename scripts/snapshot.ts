import { writeFile } from "node:fs/promises";
import { buildPortfolio } from "../lib/github-core.ts";
import { parseContributions } from "../lib/year.ts";
import { githubHandle } from "../config/portfolio.ts";
const data = await buildPortfolio(async <T>(path: string): Promise<T> => {
  const response = await fetch(`https://api.github.com${path}`, { headers: { Accept: "application/vnd.github+json", "User-Agent": "Psymariux-Portfolio", "X-GitHub-Api-Version": "2022-11-28", ...(!/^\/repos\/[^/]+\/[^/?]+$/.test(path) && process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) }, signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error(`GitHub ${response.status}`);
  return response.json();
});
await writeFile(new URL("../lib/github-snapshot.json", import.meta.url), JSON.stringify(data, null, 2) + "\n");
console.log(`Verified public snapshot: ${data.projects.length} projects, ${data.activity.length} activity items. ${data.fetchedAt}`);
console.log(data.warnings);

const graph = await fetch(`https://github.com/users/${githubHandle}/contributions`, { headers: { "User-Agent": "Psymariux-Portfolio", "Accept-Language": "en" }, signal: AbortSignal.timeout(12000) });
if (!graph.ok) throw new Error(`Contribution graph ${graph.status}`);
const year = parseContributions(await graph.text());
await writeFile(new URL("../lib/contributions-snapshot.json", import.meta.url), JSON.stringify(year) + "\n");
console.log(`Contribution graph: ${year.counts.reduce((a, b) => a + b, 0)} contributions since ${year.start}.`);
