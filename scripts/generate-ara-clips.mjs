#!/usr/bin/env node
/**
 * Generate Ara MP3 clips into assets/audio and point manifest.json at them.
 *
 *   XAI_API_KEY=... node scripts/generate-ara-clips.mjs
 *
 * Options:
 *   --dry-run         Rewrite manifest.json from the catalog. No API calls.
 *   --force           Regenerate clips that already exist.
 *   --only id,id      Generate a subset.
 *   --concurrency N   Parallel requests (default 2, max 4).
 *
 * The key is read from the environment only. It is never printed.
 */

import fs from "node:fs";
import path from "node:path";
import { buildManifest, allClips, validateCatalog } from "./ara-catalog.mjs";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const manifestPath = path.join(root, "assets", "audio", "manifest.json");
const audioRoot = path.join(root, "assets", "audio");

const args = process.argv.slice(2);
const dry = args.includes("--dry-run");
const force = args.includes("--force");
const onlyFlag = args.find((arg) => arg.startsWith("--only="));
const only = new Set(
  (onlyFlag ? onlyFlag.slice("--only=".length) : "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean),
);
const concFlag = args.find((arg) => arg.startsWith("--concurrency="));
const concurrency = Math.min(4, Math.max(1, Number(concFlag ? concFlag.slice("--concurrency=".length) : 2) || 2));

const report = validateCatalog();
if (report.errors.length) {
  console.error(report.errors.join("\n"));
  process.exit(1);
}

let previous = null;
if (fs.existsSync(manifestPath)) {
  previous = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
}
const manifest = buildManifest(previous);
fs.mkdirSync(audioRoot, { recursive: true });
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

if (dry) {
  console.log(`Wrote manifest with ${manifest.clipCount} clips. No audio requested.`);
  process.exit(0);
}

const key = process.env.XAI_API_KEY;
if (!key) {
  console.error("Set XAI_API_KEY in the environment, then re-run.\n  XAI_API_KEY=... node scripts/generate-ara-clips.mjs");
  process.exit(1);
}

function redact(text) {
  return String(text || "").replaceAll(key, "[key]").slice(0, 400);
}

async function synthesize(text) {
  const response = await fetch("https://api.x.ai/v1/tts", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text,
      voice_id: "ara",
      language: "en",
      speed: 1.04,
      output_format: {
        codec: "mp3",
        sample_rate: 24000,
        bit_rate: 96000,
      },
    }),
  });
  if (!response.ok) {
    throw new Error(`TTS ${response.status}: ${redact(await response.text())}`);
  }
  const type = response.headers.get("content-type") || "";
  if (type.includes("json") || type.includes("text")) {
    throw new Error(`TTS returned ${type}, expected audio.`);
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  const head = bytes.subarray(0, 3).toString("utf8");
  const looksLikeMp3 = head === "ID3" || bytes[0] === 0xff;
  if (!looksLikeMp3 || bytes.length < 400) {
    throw new Error(`TTS returned ${bytes.length} bytes that do not look like an MP3.`);
  }
  return bytes;
}

function findClip(id) {
  for (const items of Object.values(manifest.categories)) {
    const found = items.find((item) => item.id === id);
    if (found) return found;
  }
  return null;
}

const clips = allClips().filter((clip) => {
  if (only.size && !only.has(clip.id)) return false;
  const current = findClip(clip.id);
  const relative = `${clip.category}/${clip.id}.mp3`;
  const absolute = path.join(audioRoot, relative);
  if (!force && current && current.file && fs.existsSync(absolute)) return false;
  return true;
});

console.log(`Ara catalog: ${manifest.clipCount} lines. Generating ${clips.length} clip${clips.length === 1 ? "" : "s"}.`);

let done = 0;
let failed = 0;
const queue = clips.slice();

async function worker() {
  while (queue.length) {
    const clip = queue.shift();
    if (!clip) return;
    const relative = `${clip.category}/${clip.id}.mp3`;
    const absolute = path.join(audioRoot, relative);
    try {
      const bytes = await synthesize(clip.text);
      fs.mkdirSync(path.dirname(absolute), { recursive: true });
      fs.writeFileSync(absolute, bytes);
      const item = findClip(clip.id);
      if (item) item.file = relative;
      fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
      done += 1;
      console.log(`  ${done}/${clips.length}  ${relative}`);
    } catch (error) {
      failed += 1;
      console.error(`  failed ${clip.id}: ${redact(error.message)}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 120));
  }
}

await Promise.all(Array.from({ length: concurrency }, () => worker()));
console.log(failed ? `Finished with ${done} written and ${failed} failed. Re-run to resume.` : `Finished. ${done} clips written.`);
process.exit(failed ? 1 : 0);
