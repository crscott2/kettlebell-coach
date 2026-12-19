#!/usr/bin/env node
/**
 * Distill the raw coach pose extraction into the lean runtime file the app loads.
 * The 3 MB per-frame source is not shipped.
 *
 *   node scripts/distill-motion-curves.mjs /path/to/trained-motion-curves.json
 */

import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const source = process.argv[2];
if (!source) {
  console.error("Pass the trained-motion-curves.json path.");
  process.exit(1);
}

const raw = JSON.parse(fs.readFileSync(source, "utf8"));
const jointIndex = [0, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 31, 32];
const curveNames = [
  "hipAngle",
  "kneeAngle",
  "kneeAngleLift",
  "elbowAngle",
  "elbowAngleWorking",
  "spineAngle",
  "spineAngleMidline",
  "torsoFromHorizontal",
  "wristHeight",
  "shoulderLevel",
  "kneeCave",
  "kneeForward",
  "phaseHint",
  "haloAngleMidUnwrapped",
  "haloAngleAppUnwrapped",
];

function round(value, digits) {
  const scale = 10 ** digits;
  return Math.round(Number(value) * scale) / scale;
}

const exercises = {};
for (const [id, exercise] of Object.entries(raw.exercises || {})) {
  const poses = (exercise.bodyNormalizedResampled || []).map((pose) =>
    jointIndex.map((index) => {
      const point = pose[index] || [0, 0];
      return [round(point[0], 3), round(point[1], 3)];
    }),
  );
  if (poses.length !== 41) {
    console.error(`${id} has ${poses.length} poses, expected 41`);
    process.exit(1);
  }
  const curves = {};
  for (const name of curveNames) {
    const values = exercise.curvesResampled && exercise.curvesResampled[name];
    if (!Array.isArray(values) || values.length !== 41 || values.some((value) => value == null || !Number.isFinite(Number(value)))) continue;
    curves[name] = values.map((value) => round(value, 2));
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const pose of poses) {
    for (const [x, y] of pose) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  }
  const suggested = (raw.calibratedThresholds && raw.calibratedThresholds[id] && raw.calibratedThresholds[id].suggested) || {};
  const thresholds = {};
  for (const [key, value] of Object.entries(suggested)) {
    if (typeof value === "number") thresholds[key] = value;
  }
  exercises[id] = {
    name: exercise.name,
    pattern: exercise.pattern,
    repDurationSec: exercise.tempo.repDurationSec,
    bottomAtU: exercise.tempo.bottomAtU ?? null,
    phases: exercise.phases,
    bounds: { minX: round(minX, 3), maxX: round(maxX, 3), minY: round(minY, 3), maxY: round(maxY, 3) },
    poses,
    curves,
    thresholds,
  };
}

const out = {
  version: 1,
  samples: 41,
  jointIndex,
  exercises,
};
const dest = path.join(root, "assets", "data", "motion-curves.json");
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, JSON.stringify(out));
const bytes = fs.statSync(dest).size;
console.log(`wrote ${dest} (${bytes} bytes, ${Object.keys(exercises).length} exercises)`);
if (bytes > 160000) {
  console.error("distilled file is larger than the runtime budget");
  process.exit(1);
}
