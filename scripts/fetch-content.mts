// Runs before every build and refreshes src/data. If a source fails, its saved file stays as
// it is and the build carries on. No token is needed: both sources are public.
import { writeFile } from "node:fs/promises";
import { person } from "../src/content.ts";
import { parseContributions, parsePosts } from "../src/lib/feeds.ts";

async function get(url: string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.text();
}

async function refresh(name: string, load: () => Promise<object>) {
  try {
    const data = await load();
    await writeFile(new URL(`../src/data/${name}.json`, import.meta.url), `${JSON.stringify(data)}\n`);
    console.log(`${name}: updated`);
  } catch (error) {
    console.warn(`${name}: kept the saved data (${error instanceof Error ? error.message : error})`);
  }
}

const githubUser = person.github.split("/").pop();
// These two can be pointed at a local file server to test failures.
const githubUrl = process.env.GITHUB_CONTRIBUTIONS_URL ?? `https://github.com/users/${githubUser}/contributions`;
const mediumUrl = process.env.MEDIUM_FEED_URL ?? `https://medium.com/feed/@${person.medium}`;

await Promise.all([
  refresh("github", async () => ({ days: parseContributions(await get(githubUrl)) })),
  person.medium
    ? refresh("medium", async () => ({ posts: parsePosts(await get(mediumUrl)) }))
    : console.log("medium: skipped, no username set in src/content.ts"),
]);
