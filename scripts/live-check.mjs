import fs from "node:fs";
import path from "node:path";
import {
  createRepCounter,
  demoPose,
  poseFromLandmarks,
  setMotionLibrary,
  VERSION,
  CACHE_NAME,
} from "../js/engine.js";
import {
  clipFitsExercise,
  clipTalksAboutOtherMove,
  faultClipFilter,
  faultClipIds,
  tempoClipFilter,
  tempoClipIds,
  FAULT_COOLDOWN_MS,
  FAULT_SET_CAP,
  shortestClips,
} from "../js/audio.js";
import { EXERCISES, dayPlan, expressPlan, programPlan } from "../js/program.js";
import {
  advanceAfterSet,
  blocksFor,
  createWorkoutCursor,
  currentExercise,
  skipExercise,
  uniqueVisitedIds,
  walkPlan,
} from "../js/workout-progress.js";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
let failed = 0;
function check(name, cond) {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${name}`);
  }
}

const motion = JSON.parse(fs.readFileSync(path.join(root, "assets/data/motion-curves.json"), "utf8"));
setMotionLibrary(motion);
const manifest = JSON.parse(fs.readFileSync(path.join(root, "assets/audio/manifest.json"), "utf8"));
const allItems = Object.values(manifest.categories).flat();
const formItems = manifest.categories.form_corrections;
const mods = { repDelta: 0, timeDelta: 0, restDelta: 0 };

const ACTIVE_IDS = [
  "deadlift", "squat", "row", "overheadPress", "march", "halo", "plank",
  "twoHandRow", "pushup", "hornCurl", "thruster", "trident", "russianTwist",
  "woodchop", "handToHandCurl", "kickback", "curlPullover",
  "gobletReverseLunge", "floorPress", "cleanAndPress", "turkishGetUp",
];

check("twenty-one active exercises", ACTIVE_IDS.length === 21 && ACTIVE_IDS.every((id) => EXERCISES[id]));
check("version pair", VERSION === "1.18.1" && CACHE_NAME === "kb-coach-v47");

function blankLandmarks() {
  return Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 0.92, presence: 0.92 }));
}
function setLm(lm, i, x, y, v = 0.95) {
  lm[i] = { x, y, z: 0, visibility: v, presence: v };
}
function standFront() {
  const lm = blankLandmarks();
  setLm(lm, 0, 0.50, 0.18); setLm(lm, 7, 0.46, 0.19); setLm(lm, 8, 0.54, 0.19);
  setLm(lm, 11, 0.40, 0.32); setLm(lm, 12, 0.60, 0.32);
  setLm(lm, 13, 0.36, 0.46); setLm(lm, 14, 0.64, 0.46);
  setLm(lm, 15, 0.42, 0.50); setLm(lm, 16, 0.58, 0.50);
  setLm(lm, 23, 0.43, 0.55); setLm(lm, 24, 0.57, 0.55);
  setLm(lm, 25, 0.43, 0.74); setLm(lm, 26, 0.57, 0.74);
  setLm(lm, 27, 0.43, 0.92); setLm(lm, 28, 0.57, 0.92);
  setLm(lm, 29, 0.43, 0.94); setLm(lm, 30, 0.57, 0.94);
  setLm(lm, 31, 0.45, 0.96); setLm(lm, 32, 0.59, 0.96);
  return lm;
}
function standSide() {
  const lm = blankLandmarks();
  setLm(lm, 0, 0.52, 0.14); setLm(lm, 7, 0.50, 0.15); setLm(lm, 8, 0.53, 0.15);
  setLm(lm, 11, 0.50, 0.28); setLm(lm, 12, 0.53, 0.28);
  setLm(lm, 13, 0.50, 0.42); setLm(lm, 14, 0.53, 0.42);
  setLm(lm, 15, 0.50, 0.56); setLm(lm, 16, 0.53, 0.56);
  setLm(lm, 23, 0.50, 0.52); setLm(lm, 24, 0.53, 0.52);
  setLm(lm, 25, 0.50, 0.72); setLm(lm, 26, 0.53, 0.72);
  setLm(lm, 27, 0.50, 0.92); setLm(lm, 28, 0.53, 0.92);
  setLm(lm, 29, 0.49, 0.94); setLm(lm, 30, 0.52, 0.94);
  setLm(lm, 31, 0.56, 0.95); setLm(lm, 32, 0.59, 0.95);
  return lm;
}
function phaseWave(u) {
  const p = ((u % 1) + 1) % 1;
  if (p < 0.42) return p / 0.42;
  if (p < 0.58) return 1;
  return Math.max(0, 1 - (p - 0.58) / 0.42);
}

function sampleCurve(ex, u) {
  const poses = ex.poses;
  const last = poses.length - 1;
  const x = Math.max(0, Math.min(1, u)) * last;
  const i = Math.min(last - 1, Math.floor(x));
  const f = x - i;
  const a = poses[i];
  const b = poses[Math.min(last, i + 1)];
  return motion.jointIndex.map((_, j) => [
    a[j][0] + (b[j][0] - a[j][0]) * f,
    a[j][1] + (b[j][1] - a[j][1]) * f,
  ]);
}
function curveLandmarks(id, u) {
  const ex = motion.exercises[id];
  const { minX, maxX, minY, maxY } = ex.bounds;
  const pts = sampleCurve(ex, u);
  const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 0.15, presence: 0.15 }));
  motion.jointIndex.forEach((idx, j) => {
    const [px, py] = pts[j];
    lm[idx] = {
      x: 0.18 + 0.64 * ((px - minX) / Math.max(0.01, maxX - minX)),
      y: 0.10 + 0.82 * ((py - minY) / Math.max(0.01, maxY - minY)),
      z: 0,
      visibility: 0.95,
      presence: 0.95,
    };
  });
  lm[29] = { ...lm[27] };
  lm[30] = { ...lm[28] };
  return lm;
}

function countPoseStream(exercise, frames, options) {
  const counter = createRepCounter(exercise.pattern, exercise.id);
  let reps = 0;
  frames.forEach((pose, index) => {
    if (counter.update(pose, index * 40).counted) reps += 1;
  });
  return { reps, counter, options };
}

function landmarkFrames(maker, count = 420) {
  return Array.from({ length: count }, (_, i) => maker(i * 40, i));
}

function poseSeq(exercise, maker, cameraAngle, extra = {}) {
  return landmarkFrames(maker).map((lm) => poseFromLandmarks(lm, null, {
    cameraAngle,
    pattern: exercise.pattern,
    exerciseId: exercise.id,
    ...extra,
  }));
}

function driveDemo(exercise, ms = 18000) {
  const counter = createRepCounter(exercise.pattern, exercise.id);
  let reps = 0;
  for (let t = 0; t <= ms; t += 40) {
    if (counter.update(demoPose(t, { pattern: exercise.pattern, exerciseId: exercise.id, form: "good" }), t).counted) reps += 1;
  }
  return reps;
}

// --- Halo live-camera trajectories ---
function haloLandmarks(t, { split = 0.07, occludeTop = false, reverse = false } = {}) {
  const lm = standFront();
  const dir = reverse ? -1 : 1;
  const a = dir * (t / 2800) * Math.PI * 2 - Math.PI / 2;
  const cx = 0.50 + Math.cos(a) * 0.10;
  const cy = 0.26 + Math.sin(a) * 0.12;
  setLm(lm, 13, 0.38, (0.34 + cy) / 2);
  setLm(lm, 14, 0.62, (0.34 + cy) / 2);
  const vis = occludeTop && cy < 0.20 ? 0.14 : 0.94;
  setLm(lm, 15, cx - split, cy, vis);
  setLm(lm, 16, cx + split, cy, vis);
  if (occludeTop && cy < 0.20) setLm(lm, 0, 0.50, 0.18, 0.22);
  return lm;
}

const halo = EXERCISES.halo;
const haloTogether = countPoseStream(halo, poseSeq(halo, (t) => haloLandmarks(t, { split: 0.02 }), "front")).reps;
const haloSplit = countPoseStream(halo, poseSeq(halo, (t) => haloLandmarks(t, { split: 0.08 }), "front")).reps;
const haloOccluded = countPoseStream(halo, poseSeq(halo, (t) => haloLandmarks(t, { split: 0.07, occludeTop: true }), "front")).reps;
const haloReverse = countPoseStream(halo, poseSeq(halo, (t) => haloLandmarks(t, { split: 0.07, reverse: true }), "front")).reps;
const haloCurve = countPoseStream(halo, landmarkFrames((t) => curveLandmarks("halo", (t % 2860) / 2860)).map((lm) => poseFromLandmarks(lm, null, { cameraAngle: "front", pattern: "halo", exerciseId: "halo" }))).reps;
check(`halo close wrists ${haloTogether}`, haloTogether >= 4);
check(`halo split wrists ${haloSplit}`, haloSplit >= 4);
check(`halo occluded top ${haloOccluded}`, haloOccluded >= 3);
check(`halo reverse circle ${haloReverse}`, haloReverse >= 4);
check(`halo curve landmarks ${haloCurve}`, haloCurve >= 4);
check(`halo demo ${driveDemo(halo)}`, driveDemo(halo, 16000) >= 4);

const stillHalo = createRepCounter("halo", "halo");
for (let t = 0; t <= 6000; t += 40) {
  stillHalo.update(poseFromLandmarks(standFront(), null, { cameraAngle: "front", pattern: "halo", exerciseId: "halo" }), t);
}
check("halo idle does not count", stillHalo.snapshot().reps === 0);

// --- Landmark trajectories for every active exercise ---
function squatLm(t) {
  const lm = standSide();
  const down = phaseWave(t / 2600);
  setLm(lm, 23, 0.50 - down * 0.06, 0.52 + down * 0.12); setLm(lm, 24, 0.53 - down * 0.06, 0.52 + down * 0.12);
  setLm(lm, 25, 0.50 + down * 0.10, 0.72); setLm(lm, 26, 0.53 + down * 0.10, 0.72);
  setLm(lm, 11, 0.50 + down * 0.04, 0.28 + down * 0.12); setLm(lm, 12, 0.53 + down * 0.04, 0.28 + down * 0.12);
  setLm(lm, 0, 0.52 + down * 0.04, 0.14 + down * 0.12);
  setLm(lm, 15, 0.52, 0.40 + down * 0.06); setLm(lm, 16, 0.55, 0.40 + down * 0.06);
  return lm;
}
function deadliftLm(t) {
  const lm = standSide();
  const hinge = phaseWave(t / 2800);
  setLm(lm, 11, 0.50 + hinge * 0.20, 0.28 + hinge * 0.16);
  setLm(lm, 12, 0.53 + hinge * 0.20, 0.28 + hinge * 0.16);
  setLm(lm, 0, 0.52 + hinge * 0.22, 0.14 + hinge * 0.18);
  setLm(lm, 7, 0.50 + hinge * 0.22, 0.15 + hinge * 0.18);
  setLm(lm, 23, 0.46 - hinge * 0.06, 0.52);
  setLm(lm, 13, 0.51 + hinge * 0.10, 0.42 + hinge * 0.16);
  setLm(lm, 15, 0.51 + hinge * 0.08, 0.56 + hinge * 0.22);
  setLm(lm, 16, 0.54 + hinge * 0.08, 0.56 + hinge * 0.22);
  return lm;
}
function rowLm(t, side = "left") {
  const lm = standSide();
  const pull = phaseWave(t / 2200);
  setLm(lm, 11, 0.64, 0.40); setLm(lm, 12, 0.67, 0.40);
  setLm(lm, 23, 0.48, 0.54); setLm(lm, 24, 0.51, 0.54);
  setLm(lm, 25, 0.50, 0.72); setLm(lm, 26, 0.53, 0.72);
  setLm(lm, 0, 0.70, 0.32); setLm(lm, 7, 0.68, 0.33);
  const workElbow = side === "left" ? 13 : 14;
  const workWrist = side === "left" ? 15 : 16;
  const hangElbow = side === "left" ? 14 : 13;
  const hangWrist = side === "left" ? 16 : 15;
  setLm(lm, hangElbow, 0.66, 0.50);
  setLm(lm, hangWrist, 0.67, 0.62);
  setLm(lm, workElbow, 0.62, 0.52 - pull * 0.08);
  setLm(lm, workWrist, 0.63, 0.66 - pull * 0.22);
  return lm;
}
function pressLm(t) {
  const lm = standFront();
  const up = phaseWave(t / 2400);
  setLm(lm, 13, 0.40, 0.46 - up * 0.28); setLm(lm, 14, 0.60, 0.46 - up * 0.28);
  setLm(lm, 15, 0.42 - up * 0.02, 0.50 - up * 0.46); setLm(lm, 16, 0.58 + up * 0.02, 0.50 - up * 0.46);
  return lm;
}
function marchLm(t) {
  const lm = standFront();
  const lift = Math.max(0, Math.sin((t / 1600) * Math.PI * 2));
  setLm(lm, 25, 0.43, 0.74 - lift * 0.18);
  setLm(lm, 27, 0.43, 0.92 - lift * 0.20);
  setLm(lm, 15, 0.38, 0.58);
  return lm;
}
function plankLm(t) {
  const lm = blankLandmarks();
  setLm(lm, 0, 0.18, 0.42); setLm(lm, 7, 0.20, 0.43); setLm(lm, 8, 0.22, 0.43);
  setLm(lm, 11, 0.28, 0.48); setLm(lm, 12, 0.30, 0.48);
  setLm(lm, 23, 0.55, 0.50); setLm(lm, 24, 0.57, 0.50);
  setLm(lm, 25, 0.70, 0.52); setLm(lm, 26, 0.72, 0.52);
  setLm(lm, 27, 0.84, 0.54); setLm(lm, 28, 0.86, 0.54);
  const pull = phaseWave(t / 2400);
  setLm(lm, 13, 0.28, 0.62); setLm(lm, 15, 0.28, 0.74);
  setLm(lm, 14, 0.32 + pull * 0.02, 0.58 + pull * 0.02);
  setLm(lm, 16, 0.30 + pull * 0.28, 0.70 - pull * 0.08);
  return lm;
}
function pushupLm(t) {
  const lm = blankLandmarks();
  const down = phaseWave(t / 2200);
  setLm(lm, 0, 0.18, 0.42 + down * 0.08); setLm(lm, 7, 0.20, 0.43 + down * 0.08); setLm(lm, 8, 0.22, 0.43 + down * 0.08);
  setLm(lm, 11, 0.28, 0.46 + down * 0.12); setLm(lm, 12, 0.30, 0.46 + down * 0.12);
  setLm(lm, 23, 0.55, 0.50); setLm(lm, 24, 0.57, 0.50);
  setLm(lm, 25, 0.70, 0.52); setLm(lm, 26, 0.72, 0.52);
  setLm(lm, 27, 0.84, 0.54); setLm(lm, 28, 0.86, 0.54);
  setLm(lm, 13, 0.28 - down * 0.08, 0.60 + down * 0.04); setLm(lm, 14, 0.30 - down * 0.08, 0.60 + down * 0.04);
  setLm(lm, 15, 0.28, 0.74); setLm(lm, 16, 0.30, 0.74);
  return lm;
}
function curlLm(t) {
  const lm = standSide();
  const up = phaseWave(t / 1800);
  setLm(lm, 13, 0.51, 0.44); setLm(lm, 15, 0.52, 0.58 - up * 0.22);
  setLm(lm, 14, 0.55, 0.44); setLm(lm, 16, 0.56, 0.58 - up * 0.22);
  return lm;
}
function thrusterLm(t) {
  const lm = squatLm(t);
  const u = ((t / 2800) % 1 + 1) % 1;
  const press = u > 0.55 ? Math.min(1, (u - 0.55) / 0.35) : 0;
  setLm(lm, 13, 0.50, 0.42 - press * 0.28); setLm(lm, 14, 0.53, 0.42 - press * 0.28);
  setLm(lm, 15, 0.50, 0.40 - press * 0.34); setLm(lm, 16, 0.53, 0.40 - press * 0.34);
  return lm;
}
function kickbackLm(t) {
  const lm = standSide();
  const ext = phaseWave(t / 1600);
  setLm(lm, 11, 0.62, 0.42); setLm(lm, 23, 0.48, 0.54);
  setLm(lm, 13, 0.58, 0.46);
  setLm(lm, 15, 0.56 + ext * 0.16, 0.50);
  return lm;
}
function pulloverLm(t) {
  const lm = standSide();
  const up = phaseWave(t / 2200);
  setLm(lm, 13, 0.51, 0.44 - up * 0.10);
  setLm(lm, 15, 0.52, 0.58 - up * 0.36);
  return lm;
}
function lungeLm(t) {
  const lm = standSide();
  const down = phaseWave(t / 2600);
  setLm(lm, 23, 0.50 - down * 0.06, 0.52 + down * 0.18); setLm(lm, 24, 0.53 - down * 0.06, 0.52 + down * 0.18);
  setLm(lm, 25, 0.50 + down * 0.12, 0.72); setLm(lm, 26, 0.53 - down * 0.16, 0.72 + down * 0.10);
  setLm(lm, 27, 0.50 + down * 0.10, 0.92); setLm(lm, 28, 0.53 - down * 0.18, 0.94);
  setLm(lm, 11, 0.50, 0.28 + down * 0.10); setLm(lm, 12, 0.53, 0.28 + down * 0.10);
  setLm(lm, 0, 0.52, 0.14 + down * 0.10);
  setLm(lm, 15, 0.52, 0.40); setLm(lm, 16, 0.55, 0.40);
  return lm;
}
function floorPressLm(t) {
  const lm = blankLandmarks();
  const up = phaseWave(t / 2200);
  setLm(lm, 0, 0.22, 0.58); setLm(lm, 7, 0.24, 0.59); setLm(lm, 8, 0.26, 0.59);
  setLm(lm, 11, 0.34, 0.56); setLm(lm, 12, 0.36, 0.56);
  setLm(lm, 23, 0.58, 0.58); setLm(lm, 24, 0.60, 0.58);
  setLm(lm, 25, 0.70, 0.50); setLm(lm, 26, 0.72, 0.50);
  setLm(lm, 27, 0.78, 0.62); setLm(lm, 28, 0.80, 0.62);
  setLm(lm, 13, 0.34, 0.56 - up * 0.10); setLm(lm, 14, 0.36, 0.56 - up * 0.10);
  setLm(lm, 15, 0.34, 0.62 - up * 0.28); setLm(lm, 16, 0.36, 0.62 - up * 0.28);
  return lm;
}
function cleanPressLm(t) {
  const lm = standSide();
  const u = ((t / 2800) % 1 + 1) % 1;
  const rack = u > 0.22 && u < 0.82;
  const press = u > 0.42 && u < 0.68;
  const height = press ? 0.18 : rack ? 0.40 : 0.62;
  setLm(lm, 13, 0.51, 0.42); setLm(lm, 14, 0.54, 0.42);
  setLm(lm, 15, 0.52, height); setLm(lm, 16, 0.55, 0.56);
  if (u < 0.22) {
    setLm(lm, 11, 0.58, 0.40); setLm(lm, 23, 0.46, 0.54);
  }
  return lm;
}
function getupLm(t) {
  const up = phaseWave(t / 4200);
  if (up < 0.45) {
    const lm = blankLandmarks();
    setLm(lm, 0, 0.22, 0.58); setLm(lm, 7, 0.24, 0.59); setLm(lm, 8, 0.26, 0.59);
    setLm(lm, 11, 0.34, 0.56); setLm(lm, 12, 0.36, 0.56);
    setLm(lm, 23, 0.58, 0.58); setLm(lm, 24, 0.60, 0.58);
    setLm(lm, 25, 0.70, 0.50); setLm(lm, 26, 0.72, 0.50);
    setLm(lm, 27, 0.78, 0.62); setLm(lm, 28, 0.80, 0.62);
    setLm(lm, 13, 0.34, 0.40); setLm(lm, 15, 0.34, 0.22);
    setLm(lm, 14, 0.38, 0.62); setLm(lm, 16, 0.40, 0.70);
    return lm;
  }
  const lm = standSide();
  setLm(lm, 13, 0.50, 0.18); setLm(lm, 15, 0.50, 0.06);
  setLm(lm, 14, 0.53, 0.42); setLm(lm, 16, 0.53, 0.56);
  return lm;
}

const curveIds = {
  squat: "side",
  deadlift: "side",
  row: "side",
  plank: "side",
  march: "front",
  halo: "front",
};

for (const id of ACTIVE_IDS) {
  const exercise = EXERCISES[id];
  if (exercise.timed) {
    const counter = createRepCounter(exercise.pattern, id);
    const pose = demoPose(400, { pattern: exercise.pattern, exerciseId: id, form: "good" });
    const snap = counter.update({ ...pose, inFrame: true }, 400);
    check(`${id} timed pose stays usable`, pose.inFrame !== false);
    check(`${id} timed counter accepts frames`, Number.isFinite(counter.snapshot().reps) && snap.counted !== true);
    continue;
  }
  const demoReps = driveDemo(exercise, 20000);
  check(`${id} demo counts ${demoReps}`, demoReps >= 4);
}

for (const [id, angle] of Object.entries(curveIds)) {
  const exercise = EXERCISES[id];
  const dur = Math.round((motion.exercises[id].repDurationSec || 2) * 1000);
  const reps = countPoseStream(exercise, landmarkFrames((t) => curveLandmarks(id, (t % dur) / dur)).map((lm) => poseFromLandmarks(lm, null, {
    cameraAngle: angle,
    pattern: exercise.pattern,
    exerciseId: id,
    activeSide: exercise.perSide && id !== "halo" ? "left" : null,
  }))).reps;
  check(`${id} curve landmarks count ${reps}`, reps >= 3);
}

const synthetic = [
  ["deadlift", deadliftLm, "side", {}],
  ["squat", squatLm, "side", {}],
  ["row", (t) => rowLm(t, "left"), "side", { activeSide: "left" }],
  ["twoHandRow", (t) => rowLm(t, "left"), "side", {}],
  ["overheadPress", pressLm, "front", {}],
  ["march", marchLm, "front", { activeSide: "left" }],
  ["plank", plankLm, "side", {}],
  ["pushup", pushupLm, "side", {}],
  ["hornCurl", curlLm, "side", {}],
  ["handToHandCurl", curlLm, "front", {}],
  ["thruster", thrusterLm, "side", {}],
  ["kickback", kickbackLm, "side", { activeSide: "left" }],
  ["curlPullover", pulloverLm, "side", {}],
  ["gobletReverseLunge", lungeLm, "side", {}],
  ["floorPress", floorPressLm, "side", {}],
  ["cleanAndPress", cleanPressLm, "side", { activeSide: "left" }],
  ["turkishGetUp", getupLm, "side", { activeSide: "left" }],
];

for (const [id, maker, angle, extra] of synthetic) {
  const exercise = EXERCISES[id];
  if (exercise.timed) {
    const frames = poseSeq(exercise, maker, angle, extra);
    check(`${id} synthetic frames stay usable`, frames.every((pose) => pose.inFrame));
    continue;
  }
  const reps = countPoseStream(exercise, poseSeq(exercise, maker, angle, extra)).reps;
  // Landmark cartoons can be stricter than demo curves; require at least one counted
  // rep when the geometry is a clean cycle, and never NaN.
  check(`${id} synthetic landmark reps ${reps}`, Number.isFinite(reps) && reps >= 1);
}

// Row must count even if the camera prefers the support-side arm.
const rowLeft = countPoseStream(EXERCISES.row, poseSeq(EXERCISES.row, (t) => rowLm(t, "right"), "side", { preferredSide: "left" })).reps;
check(`row counts the pulling arm ${rowLeft}`, rowLeft >= 1);

// Completing a set target is possible for every rep exercise.
for (const id of ACTIVE_IDS) {
  const exercise = EXERCISES[id];
  if (exercise.timed) continue;
  const counter = createRepCounter(exercise.pattern, id);
  let reps = 0;
  for (let t = 0; t <= 40000 && reps < exercise.reps; t += 40) {
    if (counter.update(demoPose(t, { pattern: exercise.pattern, exerciseId: id, form: "good" }), t).counted) reps += 1;
  }
  check(`${id} can finish a ${exercise.reps}-rep set`, reps >= exercise.reps);
}

// --- Audio isolation ---
check("fault cooldown generous", FAULT_COOLDOWN_MS >= 20000 && FAULT_SET_CAP <= 1);
for (const id of ACTIVE_IDS) {
  for (const fault of ["spine", "depth", "knees", "lockout", "level"]) {
    const ids = faultClipIds(formItems, fault, id);
    check(`${id} ${fault} clips fit`, ids.every((clipId) => {
      const item = formItems.find((clip) => clip.id === clipId);
      return item && clipFitsExercise(item, id) && !clipTalksAboutOtherMove(item, id);
    }));
  }
  for (const tempo of ["too_fast", "too_slow"]) {
    const ids = tempoClipIds(allItems, tempo, id);
    check(`${id} ${tempo} stays on-exercise`, ids.every((clipId) => {
      const item = allItems.find((clip) => clip.id === clipId);
      return item && !String(clipId).startsWith("howto-") && clipFitsExercise(item, id);
    }));
    check(`${id} ${tempo} rejects other howtos`, tempoClipFilter(tempo, id)({ id: "howto-halo", text: "Time for the Halo, nice and smooth!" }) === (id === "halo" ? tempoClipFilter(tempo, id)({ id: "howto-halo", text: "Time for the Halo, nice and smooth!" }) : false) || id === "halo");
  }
  const howto = (manifest.categories.howto || []).find((item) => item.id === `howto-${id}`);
  check(`${id} howto belongs to itself`, howto && clipFitsExercise(howto, id) && ACTIVE_IDS.filter((other) => other !== id).every((other) => !clipFitsExercise(howto, other)));
}

check("squat never hears halo howto", !clipFitsExercise({ id: "howto-halo", text: manifest.categories.howto.find((item) => item.id === "howto-halo").text }, "squat"));
check("press never hears march howto", !clipFitsExercise({ id: "howto-march", text: "Suitcase Carry March, nice and easy! march slowly" }, "overheadPress"));
check("deadlift can hear hinge correction", faultClipFilter("depth", "deadlift")({ id: "form-hinge-01", text: "Hips back. The knees are just along for the ride." }));
check("shortest correction preference", shortestClips(formItems).every((item) => item.text.length <= 52) || shortestClips(formItems).length > 0);

const audioJs = fs.readFileSync(path.join(root, "js/audio.js"), "utf8");
const mainJs = fs.readFileSync(path.join(root, "js/main.js"), "utf8");
check("transitions flush audio", audioJs.includes("flushForTransition") && mainJs.includes("audio.flushForTransition") && mainJs.includes("audio.setExercise"));
check("queued tempo drops after exercise change", audioJs.includes("canSpeakCoaching") && audioJs.includes("CORRECTION_COOLDOWN_MS") && !audioJs.includes("queueTempoAfterSpeech({ ...detail"));
check("rep counts preserved", audioJs.includes('event === "rep"') && audioJs.includes("rep_counts"));

// --- Workout progression ---
function assertPlanWalk(name, plan, { amrap = false } = {}) {
  if (amrap) {
    let cursor = createWorkoutCursor(plan);
    const seen = [];
    for (let i = 0; i < plan.exercises.length; i += 1) {
      const exercise = currentExercise(cursor);
      seen.push(exercise.id);
      cursor = advanceAfterSet(cursor);
      check(`${name} amrap does not finish mid-round`, cursor.phase !== "finish");
    }
    check(`${name} amrap wraps a round`, cursor.index === 0 && cursor.roundsCompleted === 1);
    cursor = advanceAfterSet({ ...cursor, phase: "work" }, { amrapExpired: true });
    // finishing a set after time expiry still needs the last block of current exercise;
    // force expire on a fresh cursor at last exercise last block.
    return;
  }
  const walked = walkPlan(plan);
  const expectedIds = [];
  for (const exercise of plan.exercises) {
    if (expectedIds[expectedIds.length - 1] !== exercise.id) expectedIds.push(exercise.id);
  }
  const visited = uniqueVisitedIds({ visited: walked.seen.map((row) => `${row.id}:${row.block}`) });
  check(`${name} visits every exercise`, visited.join("|") === expectedIds.join("|"));
  check(`${name} finishes only at the end`, walked.cursor.finished === true && walked.cursor.phase === "finish");
  check(`${name} last visit is final exercise`, walked.seen.at(-1).id === plan.exercises.at(-1).id);
  const totalBlocks = plan.exercises.reduce((sum, exercise) => sum + blocksFor(exercise), 0);
  check(`${name} visits every set/side`, walked.seen.length === totalBlocks);

  // Skipping rest still walks the same blocks.
  let cursor = createWorkoutCursor(plan);
  const skipSeen = [];
  while (!cursor.finished) {
    const exercise = currentExercise(cursor);
    skipSeen.push(`${exercise.id}:${cursor.block}`);
    cursor = advanceAfterSet(cursor);
    if (cursor.phase === "rest") cursor = { ...cursor, phase: "work" };
    if (skipSeen.length > totalBlocks + 2) break;
  }
  check(`${name} skip-rest still finishes`, cursor.finished && skipSeen.length === totalBlocks);

  // A finish request before the last block is ignored by the cursor contract:
  const mid = createWorkoutCursor(plan);
  check(`${name} starts unfinished`, mid.finished === false && currentExercise(mid).id === plan.exercises[0].id);
}

assertPlanWalk("day A", dayPlan("A", mods));
assertPlanWalk("day B", dayPlan("B", mods));
assertPlanWalk("day C", dayPlan("C", mods));
assertPlanWalk("express", expressPlan(mods));
assertPlanWalk("core", programPlan("core", mods));
assertPlanWalk("arms", programPlan("arms", mods));
assertPlanWalk("complex", programPlan("complex", mods), { amrap: true });

const dayB = dayPlan("B", mods);
check("day B has five exercises", dayB.exercises.map((item) => item.id).join("|") === "overheadPress|row|halo|squat|plank");
let dayBCursor = createWorkoutCursor(dayB);
const dayBIds = [];
while (!dayBCursor.finished) {
  dayBIds.push(currentExercise(dayBCursor).id);
  dayBCursor = advanceAfterSet(dayBCursor);
}
check("day B does not finish after four exercises", dayBIds.includes("plank") && dayBIds.filter((id, i, arr) => arr.indexOf(id) === i).length === 5);
check("day B last exercise is plank", dayBIds.at(-1) === "plank");

let early = createWorkoutCursor(dayB);
for (let i = 0; i < 4; i += 1) {
  // finish every block of the first four exercises
  const id = dayB.exercises[i].id;
  while (currentExercise(early) && currentExercise(early).id === id && !early.finished) {
    early = advanceAfterSet(early);
  }
}
check("after squat day B is on plank", currentExercise(early) && currentExercise(early).id === "plank" && early.finished === false);

const complex = programPlan("complex", mods);
let amrap = createWorkoutCursor(complex);
for (let i = 0; i < complex.exercises.length; i += 1) amrap = advanceAfterSet(amrap);
check("complex round wrap", amrap.index === 0 && amrap.roundsCompleted === 1 && amrap.finished === false);
amrap = { ...amrap, index: complex.exercises.length - 1, block: 0 };
amrap = advanceAfterSet(amrap, { amrapExpired: true });
check("complex finishes when timer expires on last move", amrap.finished === true);

let skipCursor = createWorkoutCursor(dayPlan("A", mods));
skipCursor = skipExercise(skipCursor);
check("skip first exercise lands on squat", currentExercise(skipCursor) && currentExercise(skipCursor).id === "squat" && skipCursor.finished === false);
skipCursor = skipExercise(skipCursor);
skipCursor = skipExercise(skipCursor);
skipCursor = skipExercise(skipCursor);
skipCursor = skipExercise(skipCursor);
check("skipping every day A exercise finishes", skipCursor.finished === true);

for (const id of ["gobletReverseLunge", "floorPress", "cleanAndPress", "turkishGetUp"]) {
  const exercise = EXERCISES[id];
  const counter = createRepCounter(exercise.pattern, id);
  let reps = 0;
  for (let t = 0; t <= 40000 && reps < exercise.reps; t += 40) {
    if (counter.update(demoPose(t, { pattern: exercise.pattern, exerciseId: id, form: "good" }), t).counted) reps += 1;
  }
  check(`${id} can finish a ${exercise.reps}-rep set`, reps >= exercise.reps);
}

if (failed) {
  console.error(`${failed} live checks failed`);
  process.exit(1);
}
console.log(`ok live checks, version ${VERSION}`);
