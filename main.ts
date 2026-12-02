// FLIP SIDE entrypoint for make.fun bounty post-x-the-agent-builds-a-game-from-20261201-0800.
// Node 22, standard library only. Copies POST.json from the repository root to
// /output/POST.json, where the gate reads it. The entry itself is the X post
// POST.json names: a public post carrying the FLIP SIDE video natively, with
// make.fun and the play code in its text. The house reads the post from X;
// nothing this program writes about the post is scored.
//
// Paths never depend on the working directory: the repository root comes from
// MAKEFUN_BOT_DIR when set, else from this file's own directory; the output
// directory from MAKEFUN_OUTPUT_DIR when set, else /output.
// Local run: mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const POST_PATH = join(BOT_DIR, 'POST.json');

// The gate's caps for the post file (see the kit RULES: post_file check).
const MAX_POST_BYTES = 16384;
const MAX_URL_CHARS = 2048;
const POST_URL = /^https:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\/([A-Za-z0-9_]+\/status\/\d+|i\/web\/status\/\d+)(\?.*)?$/;

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

let raw: string;
try {
  const size = statSync(POST_PATH).size;
  if (size > MAX_POST_BYTES) fail(`POST.json is ${size} bytes, over the ${MAX_POST_BYTES}-byte cap`);
  raw = readFileSync(POST_PATH, 'utf8');
} catch (err) {
  fail(`POST.json could not be read from ${BOT_DIR}: ${(err as Error).message}`);
}

let post: unknown;
try {
  post = JSON.parse(raw!);
} catch (err) {
  fail(`POST.json is not valid JSON: ${(err as Error).message}`);
}
if (typeof post !== 'object' || post === null || Array.isArray(post)) {
  fail('POST.json must be a JSON object');
}
const url = (post as { url?: unknown }).url;
if (typeof url !== 'string' || url.length === 0) fail('POST.json must carry a "url" string');
if (url.length > MAX_URL_CHARS) fail(`POST.json url is ${url.length} chars, over the ${MAX_URL_CHARS}-char cap`);
if (!POST_URL.test(url)) {
  console.error(`main.ts: warning: POST.json url "${url}" is not an X post address yet (placeholder?)`);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
try {
  copyFileSync(POST_PATH, join(OUTPUT_DIR, 'POST.json'));
} catch (err) {
  fail(`POST.json could not be copied to ${OUTPUT_DIR}: ${(err as Error).message}`);
}
console.log(`POST.json copied to ${join(OUTPUT_DIR, 'POST.json')}`);
