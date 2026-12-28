import "server-only";
import { unstable_cache } from "next/cache";
import { githubHandle } from "@/config/portfolio";
import snapshot from "./contributions-snapshot.json";
import { parseContributions, type Year } from "./year";

// The public graph needs no token and shows exactly what a visitor sees on the GitHub profile.
const refresh = unstable_cache(async () => {
  const response = await fetch(`https://github.com/users/${githubHandle}/contributions`, {
    headers: { "User-Agent": "Psymariux-Portfolio", "Accept-Language": "en" }, cache: "no-store", signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Contribution graph unavailable (${response.status})`);
  return parseContributions(await response.text());
}, ["contributions-v1", githubHandle], { revalidate: 1800, tags: ["github-public"] });

export async function getYear(): Promise<Year> {
  try { return { ...await refresh(), status: "live" }; }
  catch { return { ...snapshot, status: "cached" }; }
}
