// Entry checker for the make.fun boost-x-daily-20261231-2000 bounty.
// Reads POSTS.json, validates the list of X post addresses, and copies
// it unchanged into the output directory. Node standard library only,
// no network requests: same input, same output, every run.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";

const raw = readFileSync(join(botDir, "POSTS.json"), "utf8");
const document: unknown = JSON.parse(raw);
const posts: unknown =
  typeof document === "object" && document !== null && !Array.isArray(document)
    ? (document as { posts?: unknown }).posts
    : undefined;

if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
  throw new Error("POSTS.json must name between one and four posts");
}

const pattern = /^https:\/\/x\.com\/([A-Za-z0-9_]+)\/status\/(\d+)$/;
const accounts = new Set<string>();
const ids = new Set<string>();

for (const post of posts) {
  if (typeof post !== "string") {
    throw new Error("every entry in POSTS.json must be a string address");
  }
  const match = pattern.exec(post);
  if (!match) {
    throw new Error(`not an X status address: ${post}`);
  }
  if (match[2].startsWith("0")) {
    throw new Error(`placeholder post id not replaced: ${match[2]}`);
  }
  accounts.add(match[1].toLowerCase());
  if (ids.has(match[2])) {
    throw new Error(`duplicate post id: ${match[2]}`);
  }
  ids.add(match[2]);
}

if (accounts.size !== 1) {
  throw new Error("all posts must belong to one X account");
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "POSTS.json"), raw);

const account = [...accounts][0];
console.log(
  `accepted ${posts.length} post(s) from @${account}: ${[...ids].join(", ")}`,
);
