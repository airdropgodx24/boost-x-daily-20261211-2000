// Boost X Daily entry program.
//
// The house reads POSTS.json straight from this repository and scores the
// X posts named there itself. This program only has one job: hand that
// same list to the output directory, byte for byte, so the graded run and
// the repository always agree about which posts were entered.
//
// It uses nothing beyond the Node standard library, touches no network,
// and writes no timestamps or random values, so two runs in a row produce
// identical output.

import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// The grader mounts the repository at /bot and collects /output. Local
// runs point both at plain folders through the environment instead.
const botDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const sourcePath = join(botDir, "POSTS.json");
const targetPath = join(outputDir, "POSTS.json");

if (!existsSync(sourcePath)) {
  throw new Error(`POSTS.json not found in ${botDir}`);
}

// Parse before copying: a malformed list should fail loudly here rather
// than sail through to grading as a silent zero.
const parsed: unknown = JSON.parse(readFileSync(sourcePath, "utf8"));
const posts =
  parsed !== null && typeof parsed === "object" && "posts" in parsed
    ? (parsed as { posts: unknown }).posts
    : undefined;

if (!Array.isArray(posts) || posts.some((post) => typeof post !== "string")) {
  throw new Error('POSTS.json must look like {"posts": ["https://x.com/..."]}');
}

if (posts.length > 4) {
  throw new Error(`POSTS.json names ${posts.length} posts; at most 4 count`);
}

// Every link has to be a plain X status address, and no post may be named
// twice: the house reads a repeat once, so a duplicate here would quietly
// waste one of the four slots.
const statusLink = /^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/\d+$/;
for (const post of posts) {
  if (!statusLink.test(post)) {
    throw new Error(`not an X status link: ${post}`);
  }
}
if (new Set(posts).size !== posts.length) {
  throw new Error("POSTS.json names the same post more than once");
}

mkdirSync(outputDir, { recursive: true });
copyFileSync(sourcePath, targetPath);

console.log(`copied ${posts.length} post link(s) to ${targetPath}`);
