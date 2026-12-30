import fs from "node:fs";
import path from "node:path";
import {
  assessForm,
  applyDifficulty,
  buildEntry,
  buildIcs,
  consecutiveRhythm,
  createBagStore,
  createRepCounter,
  classifyTempo,
  bannerCopy,
  faultFlashCopy,
  liveSetIndex,
  repHudModel,
  setHudModel,
  encouragementMoment,
  TEMPO_BOUNDS,
  demoPose,
  encodeB64,
  decodeB64,
  evaluateMilestones,
  formatSummary,
  framePause,
  frameAwayMs,
  freshState,
  handHold,
  createCalibration,
  updateCalibration,
  finishCalibration,
  createCalibMemory,
  needsAngleCalibration,
  rememberAngleCalibration,
  calibrationPillSpec,
  calibrationStanceLine,
  calibrationWaitCopy,
  calibrationAngleTitle,
  calibrationMovePrompt,
  calibrationSuccessCopy,
  calibrationSetupTitle,
  calibrationHint,
  calibrationReadyTitle,
  calibrationChecklistSpec,
  calibrationBodySeen,
  calibrationLookingCopy,
  calibrationLostHint,
  calibrationVisibility,
  CALIB_ALL_LOCK_MS,
  CALIB_DROPOUT_MS,
  CALIB_SUCCESS_MS,
  CALIB_LOOK_MS,
  completeLowerBody,
  framingParts,
  bodyCoverage,
  createFaultTracker,
  uprightForHandRaise,
  mergeRemoteList,
  momentumPhase,
  normalizeState,
  parseRepo,
  parseToken,
  poseFromLandmarks,
  setMotionLibrary,
  programWeek,
  weekKey,
  VERSION,
  CACHE_NAME,
  restStanceBadge,
  sideHudLabel,
  sideCueCopy,
  sideSwitchPrompt,
  sideUpNextCopy,
  repQualityTone,
  emptyFormLog,
  noteFormFault,
  noteFormRep,
  buildFormRecap,
  bellWeightLb,
  landmarkDrawAlpha,
  BELL_WEIGHTS_LB,
} from "../js/engine.js";
import { dayPlan, expressPlan, formatDose, EXERCISES, singleExercisePlan, programPlan, PROGRAMS, DAYS, EXERCISE_GUIDES, PRACTICE_IDS } from "../js/program.js";
import { buildManifest, validateCatalog } from "./ara-catalog.mjs";
import { clipFitsExercise, faultClipFilter, faultClipIds, tempoClipFilter, tempoClipIds, tempoFallbackText, clipsAvoidingRecent, createRecentClipRing, clipMentionsFeet, FAULT_COOLDOWN_MS, TEMPO_COOLDOWN_MS } from "../js/audio.js";
import { demoSequence, livePlayback, liveLoop, usesAnatomicalDemo, VIDEO_DEMO_IDS, usesVideoDemo, videoDemoSrc, videoPosterSrc, usesSideVideoDemo, holdPlayback, DEMO_HOLD_MS, GUIDE_HOLD_MS } from "../js/demo-stage.js";
import { createLandmarkSmoother } from "../js/pose.js";
import { videoFitBox, projectLandmark, overlayMirrorForVideo, easeOutBack, easeOutCubic, calibSnapJointIds } from "../js/overlay.js";
import { syncWorkout, syncWorkouts } from "../js/sync.js";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
let failed = 0;
function check(name, cond) {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${name}`);
  }
}

const catalog = validateCatalog();
check("catalog range", catalog.errors.length === 0);
if (catalog.errors.length) console.error(catalog.errors.join("\n"));

const manifest = JSON.parse(fs.readFileSync(path.join(root, "assets/audio/manifest.json"), "utf8"));
const built = buildManifest(manifest);
check("manifest count", manifest.clipCount === built.clipCount && manifest.clipCount === 166);
check("manifest voice", manifest.voice === "ara");

let mp3Count = 0;
const mp3Missing = [];
for (const [category, items] of Object.entries(manifest.categories || {})) {
  for (const item of items || []) {
    const expected = `${category}/${item.id}.mp3`;
    const filePath = item.file ? path.join(root, "assets/audio", item.file) : "";
    let ok = item.file === expected && fs.existsSync(filePath);
    if (ok) {
      const buf = fs.readFileSync(filePath);
      ok = buf.length > 400 && (buf[0] === 0xff || buf.subarray(0, 3).toString() === "ID3");
    }
    if (ok) mp3Count += 1;
    else mp3Missing.push(item.id || expected);
  }
}
check(`mp3 files ${mp3Count}`, mp3Count === 166 && mp3Missing.length === 0);
if (mp3Missing.length) console.error(mp3Missing.join(","));

const motionPath = path.join(root, "assets/data/motion-curves.json");
const motion = JSON.parse(fs.readFileSync(motionPath, "utf8"));
const motionBytes = fs.statSync(motionPath).size;
check("motion size", motionBytes >= 50000 && motionBytes <= 150000);
check("motion exercises", ["swing", "deadlift", "squat", "row", "march", "halo", "plank"].every((id) => motion.exercises[id] && motion.exercises[id].poses.length === 41) && !motion.exercises.gorilla);
check("raw curves not shipped", !fs.existsSync(path.join(root, "trained-motion-curves.json")));
setMotionLibrary(motion);

const day = dayPlan("A", { repDelta: 0, timeDelta: 0, restDelta: 0 });
check("day title", day.name === "Core, Pull, Lift & Legs");
check("day dose", formatDose(day.exercises[0]) === "3 × 8");
check("overhead press dose", formatDose(day.exercises[3]) === "3 × 8" && day.exercises[3].id === "overheadPress");
check("march dose", formatDose(day.exercises[4]) === "3 × 30s/side");
check("no weight copy", !/\b\d+\s*lbs?\b/i.test(JSON.stringify(day)) && !JSON.stringify(day).match(/road to june/i));

const express = expressPlan({ repDelta: 0, timeDelta: 0, restDelta: 0 });
check("express", express.exercises.length === 4 && express.name === "10-Min Express");

const counter = createRepCounter("swing");
let clean = 0;
let reps = 0;
for (let t = 0; t <= 24000; t += 40) {
  const result = counter.update(demoPose(t, { pattern: "swing", form: "good" }), t);
  if (result.counted) {
    reps += 1;
    if (result.clean) clean += 1;
  }
}
check(`swing reps ${reps}`, reps >= 10 && reps <= 16);
check("swing clean", clean === reps);

const dirty = createRepCounter("swing");
let badReps = 0;
let badClean = 0;
for (let t = 0; t <= 24000; t += 40) {
  const result = dirty.update(demoPose(t, { pattern: "swing", form: "bad" }), t);
  if (result.counted) {
    badReps += 1;
    if (result.clean) badClean += 1;
  }
}
check(`bad reps ${badReps}`, badReps >= 9);
check("bad not clean", badClean < badReps);

const idle = createRepCounter("hinge");
for (let t = 0; t <= 4000; t += 50) idle.update(demoPose(0, { pin: { hipAngle: 170, spineAngle: 172, inFrame: true, kneeAngle: 170, wristHeight: 0 } }), t);
check("no phantom reps", idle.snapshot().reps === 0);

const squat = createRepCounter("squat");
let squats = 0;
for (let t = 0; t <= 18000; t += 40) {
  if (squat.update(demoPose(t, { pattern: "squat", exerciseId: "squat", form: "good" }), t).counted) squats += 1;
}
check(`squat reps ${squats}`, squats >= 4);

const press = createRepCounter("press", "overheadPress");
let presses = 0;
for (let t = 0; t <= 18000; t += 40) {
  if (press.update(demoPose(t, { pattern: "press", exerciseId: "overheadPress", form: "good" }), t).counted) presses += 1;
}
check(`overhead press reps ${presses}`, presses >= 4);

for (const [pattern, id] of [["lunge", "gobletReverseLunge"], ["floorPress", "floorPress"], ["cleanPress", "cleanAndPress"], ["getup", "turkishGetUp"]]) {
  const counter = createRepCounter(pattern, id);
  let reps = 0;
  for (let t = 0; t <= 24000; t += 40) {
    if (counter.update(demoPose(t, { pattern, exerciseId: id, form: "good" }), t).counted) reps += 1;
  }
  check(`${id} demo reps ${reps}`, reps >= 3);
}

const plank = createRepCounter("plank", "plank");
const plankPose = (elbow) => ({ inFrame: true, elbowAngle: elbow, elbowAngleWorking: elbow, spineAngle: 170, spineAngleMidline: 170, shoulderLevel: 0.01, torsoFromHorizontal: 80 });
plank.update(plankPose(172), 0);
plank.update(plankPose(130), 400);
const plankCount = plank.update(plankPose(172), 1000);
check("plank real pull counts", plankCount.counted === true && plank.snapshot().reps === 1);
const plankOld = createRepCounter("plank", "plank");
plankOld.update(plankPose(172), 0);
plankOld.update(plankPose(150), 400);
check("plank shallow pull waits", plankOld.snapshot().reps === 0);

function hingePose(hip, extra = {}) {
  return {
    inFrame: true,
    hipAngle: hip,
    kneeAngle: 164,
    spineAngle: extra.spineAngle ?? 172,
    spineAngleMidline: extra.spineAngle ?? 172,
    kneeCave: 0,
    kneeForward: 0.05,
    shoulderLevel: 0.01,
    torsoFromHorizontal: hip > 150 ? 86 : 48,
    wristHeight: extra.wristHeight ?? 0.12,
    ...extra,
  };
}

function squatPose(knee) {
  return {
    inFrame: true,
    hipAngle: knee > 150 ? 168 : 118,
    kneeAngle: knee,
    spineAngle: 172,
    spineAngleMidline: 172,
    kneeCave: 0,
    kneeForward: 0.05,
    shoulderLevel: 0.01,
    torsoFromHorizontal: 80,
    wristHeight: 0.2,
  };
}

function countedResult(counter, frames) {
  let last = null;
  let counted = null;
  for (const frame of frames) {
    last = counter.update(frame.pose, frame.now);
    if (last.counted) counted = last;
  }
  return counted || last;
}

function driveHinge(counter, start, duration, extra = {}) {
  return countedResult(counter, [
    { pose: hingePose(170, extra), now: start },
    { pose: hingePose(138, extra), now: start + duration * 0.18 },
    { pose: hingePose(96, extra), now: start + duration * 0.4 },
    { pose: hingePose(140, extra), now: start + duration * 0.68 },
    { pose: hingePose(170, extra), now: start + duration },
  ]);
}

function driveSquat(counter, start, duration) {
  return countedResult(counter, [
    { pose: squatPose(170), now: start },
    { pose: squatPose(132), now: start + duration * 0.18 },
    { pose: squatPose(96), now: start + duration * 0.4 },
    { pose: squatPose(140), now: start + duration * 0.68 },
    { pose: squatPose(170), now: start + duration },
  ]);
}

function driveSwing(counter, start, duration) {
  return countedResult(counter, [
    { pose: hingePose(170, { wristHeight: 0.1 }), now: start },
    { pose: hingePose(138, { wristHeight: 0.12 }), now: start + duration * 0.18 },
    { pose: hingePose(96, { wristHeight: 0.18 }), now: start + duration * 0.4 },
    { pose: hingePose(150, { wristHeight: 0.55 }), now: start + duration * 0.62 },
    { pose: hingePose(170, { wristHeight: 0.72 }), now: start + duration * 0.78 },
    { pose: hingePose(168, { wristHeight: 0.5 }), now: start + duration },
  ]);
}

check("tempo bounds present", TEMPO_BOUNDS.deadlift.tooFastBelow === 1100 && TEMPO_BOUNDS.swing.tooSlowAbove === 2400 && TEMPO_BOUNDS.overheadPress.tooFastBelow === 1000 && TEMPO_BOUNDS.plank.tooSlowAbove == null && TEMPO_BOUNDS.march.tooSlowAbove == null);
check("classify tempo windows", classifyTempo(900, "deadlift") === "too_fast" && classifyTempo(1600, "deadlift") === "good" && classifyTempo(2400, "deadlift") === "good" && classifyTempo(6000, "deadlift") === "too_slow" && classifyTempo(700, "swing") === "too_fast" && classifyTempo(1600, "swing") === "good" && classifyTempo(2500, "swing") === "too_slow" && classifyTempo(900, "overheadPress") === "too_fast" && classifyTempo(1600, "overheadPress") === "good" && classifyTempo(2400, "overheadPress") === "good" && classifyTempo(7000, "plank") === "good" && classifyTempo(7000, "march") === "good");
check("banner tempo copy", bannerCopy({ tempo: "too_fast", exerciseId: "deadlift" }) === "Slow it down — control the rep" && bannerCopy({ tempo: "too_fast", exerciseId: "swing" }) === "Let the bell float — don't rush" && bannerCopy({ tempo: "too_slow", exerciseId: "swing" }) === "Snap the hips faster" && bannerCopy({ tempo: "too_slow", exerciseId: "squat" }) === "Keep a steady pace" && bannerCopy({ fault: "spine", tempo: "too_fast", exerciseId: "deadlift" }) === "Keep back flat");

const rushedDeadlift = createRepCounter("hinge", "deadlift");
const rushedDeadliftRep = driveHinge(rushedDeadlift, 0, 900);
check("rushed deadlift too_fast", rushedDeadliftRep.counted === true && rushedDeadliftRep.tempo === "too_fast" && rushedDeadliftRep.lastRepMs < 1100 && rushedDeadliftRep.tempoCue === false);
const rushedDeadliftAgain = driveHinge(rushedDeadlift, 900, 900);
check("rushed deadlift sustained cue", rushedDeadliftAgain.counted === true && rushedDeadliftAgain.tempo === "too_fast" && rushedDeadliftAgain.tempoCue === true);

const rushedSquat = createRepCounter("squat", "squat");
const rushedSquatRep = driveSquat(rushedSquat, 0, 900);
check("rushed squat too_fast", rushedSquatRep.counted === true && rushedSquatRep.tempo === "too_fast" && rushedSquatRep.lastRepMs < 1100 && rushedSquatRep.tempoCue === false);

const steadyDeadlift = createRepCounter("hinge", "deadlift");
const steadyDeadliftRep = driveHinge(steadyDeadlift, 0, 2400);
check("steady deadlift good tempo", steadyDeadliftRep.counted === true && steadyDeadliftRep.tempo === "good" && steadyDeadliftRep.lastRepMs >= 1100 && steadyDeadliftRep.lastRepMs <= 5500 && steadyDeadliftRep.tempoCue === false);

const sluggishSwing = createRepCounter("swing", "swing");
const sluggishSwingRep = driveSwing(sluggishSwing, 0, 4200);
check("sluggish swing too_slow", sluggishSwingRep.counted === true && sluggishSwingRep.tempo === "too_slow" && sluggishSwingRep.lastRepMs > 2400);

const crispSwing = createRepCounter("swing", "swing");
const crispSwingRep = driveSwing(crispSwing, 0, 1800);
check("crisp swing good tempo", crispSwingRep.counted === true && crispSwingRep.tempo === "good" && crispSwingRep.lastRepMs >= 750 && crispSwingRep.lastRepMs <= 2400);

const franticSwing = createRepCounter("swing", "swing");
const franticSwingRep = driveSwing(franticSwing, 0, 600);
check("frantic swing too_fast", franticSwingRep.counted === true && franticSwingRep.tempo === "too_fast" && franticSwingRep.lastRepMs < 750);

const pausedHinge = createRepCounter("hinge", "deadlift");
pausedHinge.update(hingePose(170), 0);
pausedHinge.update(hingePose(138), 200);
pausedHinge.update(hingePose(96), 400);
pausedHinge.hold();
pausedHinge.update(hingePose(96), 8000);
pausedHinge.update(hingePose(140), 8300);
const pausedFinish = pausedHinge.update(hingePose(170), 8600);
check("pause does not false too_slow", pausedFinish.tempo !== "too_slow" && pausedHinge.snapshot().tempo !== "too_slow");

const outOfFrameHinge = createRepCounter("hinge", "deadlift");
outOfFrameHinge.update(hingePose(170), 0);
outOfFrameHinge.update(hingePose(138), 180);
outOfFrameHinge.update({ ...hingePose(96), inFrame: false }, 400);
outOfFrameHinge.update(hingePose(96), 7000);
outOfFrameHinge.update(hingePose(140), 7300);
const outFinish = outOfFrameHinge.update(hingePose(170), 7600);
check("out of frame does not false too_slow", outFinish.tempo !== "too_slow");

const faultedRush = createRepCounter("hinge", "deadlift");
const faultedRushRep = driveHinge(faultedRush, 0, 900, { spineAngle: 128 });
check("safety fault beats tempo cue", faultedRushRep.counted === true && faultedRushRep.tempo === "too_fast" && faultedRushRep.tempoCue === false);

const formItems = manifest.categories.form_corrections;
const allItems = Object.values(manifest.categories).flat();
check("deadlift depth skips plank clips", faultClipIds(formItems, "depth", "deadlift").every((id) => !id.includes("plank")) && faultClipIds(formItems, "depth", "deadlift").some((id) => id.includes("hinge")));
check("plank depth stays on plank", faultClipIds(formItems, "depth", "plank").every((id) => id.includes("plank") || id.includes("reset")) && !faultClipIds(formItems, "depth", "plank").some((id) => id.includes("hinge")));
check("plank level skips carry", faultClipIds(formItems, "level", "plank").every((id) => (id.includes("plank") || id.includes("reset")) && !id.includes("carry")));
check("march level uses carry not plank", faultClipIds(formItems, "level", "march").every((id) => (id.includes("carry") || id.includes("brace") || id.includes("spine-04")) && !id.includes("plank")) && faultClipIds(formItems, "level", "march").some((id) => id.includes("carry")));
check("march knees never map to feet clips", faultClipIds(formItems, "knees", "march").length === 0 && !faultClipFilter("knees", "march")({ id: "form-knee-02", text: "Knees track over the midfoot." }));
check("deadlift knees stay on knee cues", faultClipIds(formItems, "knees", "deadlift").every((id) => id.includes("knee") || id.includes("hinge-01")) && !faultClipIds(formItems, "knees", "deadlift").some((id) => /carry|plank|rest-/.test(id)));
check("deadlift never gets plank or carry", formItems.filter((item) => clipFitsExercise(item, "deadlift")).every((item) => !item.id.includes("plank") && !item.id.includes("carry")));
check("swing lock prefers float clip", faultClipIds(formItems, "lockout", "swing").includes("form-lock-03") && !faultClipIds(formItems, "lockout", "deadlift").includes("form-lock-03"));
check("swing knees can use swing cue", faultClipFilter("knees", "swing")({ id: "form-knee-03" }) === true && faultClipFilter("knees", "squat")({ id: "form-knee-03" }) === false);
check("tempo clips stay exercise scoped", tempoClipIds(allItems, "too_fast", "deadlift").length > 0 && tempoClipIds(allItems, "too_fast", "deadlift").every((id) => !id.includes("plank") && !id.includes("carry") && id !== "enc-groove-03" && id !== "warm-05" && id !== "rep-10b" && id !== "banter-04") && tempoClipIds(allItems, "too_slow", "deadlift").every((id) => id !== "enc-groove-03") && tempoClipFilter("too_fast", "halo")({ id: "warm-05", text: "Slow circle. No shrugging." }) === false && tempoClipFilter("too_slow", "deadlift")({ id: "enc-groove-03", text: "Tempo's honest. Keep it." }) === false);
check("tempo fallback copy", tempoFallbackText("too_fast", "deadlift").includes("Slow it down") && tempoFallbackText("too_slow", "swing").includes("Snap the hips"));

const rowClean = assessForm({ spineAngle: 112, spineAngleMidline: 150, elbowAngle: 80, elbowAngleWorking: 80, hipAngle: 110, kneeAngle: 160, torsoFromHorizontal: 40, kneeCave: 0, kneeForward: 0, shoulderLevel: 0.01 }, "row", { exerciseId: "row", phase: "bottom", reachedDepth: true });
check("row midline stays green", rowClean.spine === "pass" && rowClean.primary == null);
const rowRound = assessForm({ spineAngle: 170, spineAngleMidline: 128, elbowAngle: 80, elbowAngleWorking: 80, hipAngle: 110, kneeAngle: 160, torsoFromHorizontal: 40, kneeCave: 0, kneeForward: 0, shoulderLevel: 0.01 }, "row", { exerciseId: "row", phase: "bottom", reachedDepth: true });
check("row midline flags rounding", rowRound.primary === "spine");

const march = createRepCounter("march", "march");
const marchPose = (standing, lifted) => ({ inFrame: true, kneeAngle: standing, kneeAngleLift: lifted, spineAngle: 170, spineAngleMidline: 172, shoulderLevel: 0.01, torsoFromHorizontal: 84 });
march.update(marchPose(172, 168), 0);
march.update(marchPose(172, 120), 200);
const marchCount = march.update(marchPose(172, 170), 700);
check("march uses lifted knee", marchCount.counted === true);

let curveReps = 0;
const curveSwing = createRepCounter("swing", "swing");
for (let t = 0; t <= 12000; t += 40) {
  if (curveSwing.update(demoPose(t, { pattern: "swing", exerciseId: "swing", form: "good" }), t).counted) curveReps += 1;
}
check(`curve swing reps ${curveReps}`, curveReps >= 5);
const curveSample = demoPose(400, { pattern: "swing", exerciseId: "swing", form: "good" });
check("curve drives demo joints", Array.isArray(curveSample.demoJoints) && curveSample.demoJoints.length === motion.jointIndex.length);

const halo = createRepCounter("halo", "halo");
let haloReps = 0;
for (let t = 0; t <= 16000; t += 40) {
  if (halo.update(demoPose(t, { pattern: "halo", exerciseId: "halo", form: "good" }), t).counted) haloReps += 1;
}
check(`halo curve reps ${haloReps}`, haloReps >= 4);
check("halo curve present", Array.isArray(motion.exercises.halo.curves.haloAngleAppUnwrapped));

let plankFaults = 0;
for (let t = 0; t <= 4370; t += 40) {
  const pose = demoPose(t, { pattern: "plank", exerciseId: "plank", form: "good" });
  if (assessForm(pose, "plank", { exerciseId: "plank", phase: "bottom", reachedDepth: true }).primary) plankFaults += 1;
}
check("plank coach curve stays green", plankFaults === 0);
check("halo audio fallback", fs.readFileSync(path.join(root, "js/audio.js"), "utf8").includes("speakText(clip.text"));

let hand = { since: null, fired: false };
const uprightHand = { handRaised: true, inFrame: true, bodyLocked: true, uprightForHand: true, hipAngle: 170, kneeAngle: 168, torsoFromHorizontal: 86, handPrompt: true };
hand = handHold(hand, uprightHand, 1000);
check("hand not yet", hand.justFired === false);
hand = handHold(hand, uprightHand, 1000 + 749);
check("hand still short", hand.justFired === false);
hand = handHold(hand, uprightHand, 1000 + 750);
check("hand fires", hand.justFired === true);
hand = handHold(hand, uprightHand, 1000 + 900);
check("hand once", hand.justFired === false);
hand = handHold({ ...hand, coolUntil: 1000 + 750 + 1500 }, uprightHand, 1000 + 900);
check("hand cooldown", hand.justFired === false && hand.progress === 0);
hand = handHold(hand, { ...uprightHand, handRaised: false }, 4000);
check("hand resets", hand.since == null);
check("framing empty", framingParts(null).full === false);
const kneesOnly = Array.from({ length: 33 }, (_, i) => ({
  x: 0.5,
  y: i >= 27 ? 1.18 : i >= 25 ? 0.78 : i >= 23 ? 0.58 : i >= 11 ? 0.32 : 0.16,
  visibility: i >= 27 ? 0.08 : 0.92,
}));
const kneesFrame = framingParts(kneesOnly);
check("framing ignores missing ankles", kneesFrame.full === true && kneesFrame.knees === true && kneesFrame.ankles === false);
const filled = completeLowerBody(kneesOnly);
check("synthesized ankles sit below knees", filled[27].synthesized === true && filled[27].y > kneesOnly[25].y && filled[28].y > kneesOnly[26].y);
const kneesPose = poseFromLandmarks(kneesOnly);
check("body lock without ankles", kneesPose.bodyLocked === true && kneesPose.inFrame === true && kneesPose.landmarks[27].synthesized === true);
const calib = updateCalibration(createCalibration(), { inFrame: false, landmarks: null, cameraAngle: "side" }, 0);
check("calib waits for frame", calib.step === "lock" && calib.pills.head === "wait");
const tallPose = {
  inFrame: true,
  cameraAngle: "side",
  workingSide: "left",
  spineAngle: 172,
  spineAngleMidline: 172,
  hipAngle: 170,
  kneeAngle: 168,
  torsoFromHorizontal: 86,
  landmarks: Array.from({ length: 33 }, (_, i) => ({ x: 0.5, y: i === 0 ? 0.12 : i >= 27 ? 0.92 : i >= 25 ? 0.72 : i >= 23 ? 0.52 : i >= 11 ? 0.32 : 0.16, visibility: 0.95 })),
};
let calibHold = createCalibration("side");
for (let t = 0; t <= 7200; t += 50) calibHold = updateCalibration(calibHold, tallPose, t);
check("calib finishes", calibHold.step === "ready" && !!calibHold.baseline && calibHold.baseline.samples >= 8);
check("calib median", finishCalibration(calibHold.frames).height > 0.5);

let frame = { paused: false, awaySince: null, backSince: null };
frame = framePause(frame, false, 0);
check("not paused immediately", frame.paused === false);
frame = framePause(frame, false, 1999);
check("under two seconds", frame.paused === false);
frame = framePause(frame, false, 2000);
check("pauses at two seconds", frame.paused === true);
frame = framePause(frame, true, 2100);
check("waits to resume", frame.paused === true);
frame = framePause(frame, true, 2500);
check("resumes after return", frame.paused === false);

const mods = applyDifficulty({ repDelta: 0, timeDelta: 0, restDelta: 0 }, "easy");
check("easy reps", mods.repDelta === 2 && mods.timeDelta === 5);
const tough = applyDifficulty(mods, "tough");
check("tough rest", tough.restDelta === 10 && tough.repDelta === 2);
check("phase labels", momentumPhase(5, 12).id === "groove" && momentumPhase(9, 12).id === "final");

const good = assessForm(demoPose(800, { pattern: "swing", form: "good", pin: { hipAngle: 105, spineAngle: 172, kneeAngle: 164, torsoFromHorizontal: 48, kneeCave: 0, kneeForward: 0 } }), "swing", { phase: "bottom", reachedDepth: true });
check("good spine", good.spine === "pass" && good.depth === "pass" && good.lockout === "pending" && good.primary == null);
const rounded = assessForm(demoPose(800, { pin: { hipAngle: 105, spineAngle: 128, kneeAngle: 164, torsoFromHorizontal: 48, kneeCave: 0, kneeForward: 0, inFrame: true } }), "swing", { phase: "bottom", reachedDepth: true });
check("rounded spine", rounded.primary === "spine" && rounded.spine === "fail");

check("repo", parseRepo("crscott2/kettlebell-log") === "crscott2/kettlebell-log");
check("bad repo", parseRepo("../etc/passwd") == null && parseRepo("nope") == null);
check("token", parseToken(`github_pat_${"a".repeat(20)}`) && parseToken("short") == null);

const entry = buildEntry({
  id: "w_test",
  date: "2026-12-18",
  program: "Day A",
  duration: 1200,
  totalReps: 40,
  cleanPct: 90,
  difficulty: "right",
  prs: ["First session"],
  weeklyCount: 1,
});
check("entry fields", ["date", "program", "duration", "totalReps", "cleanPct", "difficulty", "prs", "weeklyCount"].every((key) => key in entry));
const merged = mergeRemoteList([{ id: "w_test", totalReps: 1 }], entry);
check("idempotent sync", merged.ok && merged.list.length === 1 && merged.list[0].totalReps === 40);
const older = { id: "w_old", date: "2026-12-17", program: "Day B", duration: 900, totalReps: 20, cleanPct: 80, difficulty: "easy", prs: [], weeklyCount: 1 };
const newer = { ...entry, id: "w_new", totalReps: 44 };
const batchMerge = mergeRemoteList([older, { id: "w_test", totalReps: 1 }], [entry, newer]);
check("batch merge order", batchMerge.ok && batchMerge.list.map((item) => item.id).join(",") === "w_old,w_test,w_new" && batchMerge.list[1].totalReps === 40 && batchMerge.list[2].totalReps === 44);
const batchUpdate = mergeRemoteList(batchMerge.list, [{ ...newer, totalReps: 48 }, { id: "w_third", date: "2026-12-19", program: "Day A", duration: 800, totalReps: 18, cleanPct: 70, difficulty: null, prs: [], weeklyCount: 2 }]);
check("batch merge update", batchUpdate.ok && batchUpdate.list.length === 4 && batchUpdate.list[2].id === "w_new" && batchUpdate.list[2].totalReps === 48 && batchUpdate.list[3].id === "w_third");
check("merge rejects object", mergeRemoteList({ id: "nope" }, entry).ok === false);
check("summary text", formatSummary(entry).includes("Clean: 90%") && !formatSummary(entry).includes("github_pat"));

const ics = buildIcs({ days: ["MO", "WE", "FR"], time: "07:00", now: new Date(2026, 11, 18, 12, 0, 0) });
check("ics", ics.includes("BEGIN:VCALENDAR") && ics.includes("RRULE:FREQ=WEEKLY") && ics.includes("SUMMARY:Kettlebell Coach"));

const encoded = encodeB64("héllo kettlebell");
check("b64", decodeB64(encoded) === "héllo kettlebell");

const angle = poseFromLandmarks([
  { x: 0.6, y: 0.2, visibility: 0.9 },
  ...Array.from({ length: 6 }, () => ({ x: 0.5, y: 0.2, visibility: 0.2 })),
  { x: 0.58, y: 0.24, visibility: 0.9 },
  { x: 0.62, y: 0.24, visibility: 0.2 },
  { x: 0.2, y: 0.2, visibility: 0.1 },
  { x: 0.2, y: 0.2, visibility: 0.1 },
  { x: 0.55, y: 0.35, visibility: 0.95 },
  { x: 0.7, y: 0.35, visibility: 0.2 },
  { x: 0.55, y: 0.5, visibility: 0.9 },
  { x: 0.7, y: 0.5, visibility: 0.2 },
  { x: 0.58, y: 0.62, visibility: 0.9 },
  { x: 0.72, y: 0.62, visibility: 0.2 },
  { x: 0.4, y: 0.55, visibility: 0.95 },
  { x: 0.7, y: 0.55, visibility: 0.2 },
  { x: 0.5, y: 0.75, visibility: 0.95 },
  { x: 0.72, y: 0.75, visibility: 0.2 },
  { x: 0.48, y: 0.92, visibility: 0.95 },
  { x: 0.74, y: 0.92, visibility: 0.2 },
]);
check("landmarks parsed", angle && typeof angle.hipAngle === "number");

let bag = createBagStore({}, () => 0.1);
const items = [{ id: "a" }, { id: "b" }, { id: "c" }];
const seen = [];
for (let i = 0; i < 3; i += 1) seen.push(bag.next("demo", items).id);
check("bag unique", new Set(seen).size === 3);
const again = bag.next("demo", items).id;
check("bag reshuffle", seen.includes(again));

const state = freshState(new Date(2026, 11, 18));
state.stats.sessions = 1;
state.stats.cleanReps = 50;
state.stats.cleanSwings = 100;
const unlocked = evaluateMilestones(normalizeState(state), { rhythmWeeks: 3, weekMet: true });
check("milestones", unlocked.newly.some((item) => item.id === "first_workout") && unlocked.unlockedThemes.includes("gold") && unlocked.unlockedThemes.includes("violet"));
check("week math", programWeek("2026-12-18", new Date(2026, 11, 18)) === 1);
check("week math later", programWeek("2026-12-18", new Date(2026, 11, 25)) === 2);
check("week key stable", weekKey(new Date(2026, 11, 18)) === weekKey(new Date(2026, 11, 18)));
const rhythmLogs = [
  { weekKey: weekKey(new Date(2026, 11, 7)), id: "1", date: "2026-12-07" },
  { weekKey: weekKey(new Date(2026, 11, 8)), id: "2", date: "2026-12-08" },
  { weekKey: weekKey(new Date(2026, 11, 9)), id: "3", date: "2026-12-09" },
  { weekKey: weekKey(new Date(2026, 10, 24)), id: "4", date: "2026-11-24" },
  { weekKey: weekKey(new Date(2026, 10, 25)), id: "5", date: "2026-11-25" },
  { weekKey: weekKey(new Date(2026, 10, 26)), id: "6", date: "2026-11-26" },
];
check("rhythm run", consecutiveRhythm(rhythmLogs, 3, new Date(2026, 11, 18)) >= 1);

const banned = [];
for (const file of fs.readdirSync(path.join(root, "js"))) {
  const text = fs.readFileSync(path.join(root, "js", file), "utf8");
  if (/innerHTML|insertAdjacentHTML|document\.write|eval\(|new Function/.test(text)) banned.push(file);
  if (/github_pat_[A-Za-z0-9]{8,}|ghp_[A-Za-z0-9]{8,}|XAI_API_KEY\s*=\s*['"][^'"]+['"]/.test(text)) banned.push(`${file} secret`);
  if (/Road to June|20 lb/i.test(text)) banned.push(`${file} copy`);
}
check(`source hygiene ${banned.join(",")}`, banned.length === 0);

const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
check("version", VERSION === "1.18.1" && CACHE_NAME === "kb-coach-v47" && html.includes(VERSION) && sw.includes(CACHE_NAME) && sw.includes("./js/demo-anatomy.js") && sw.includes("./js/demo-stage.js") && sw.includes("./js/overlay.js") && sw.includes("./js/workout-progress.js") && sw.includes("./js/rolodex.js") && sw.includes("./assets/demos/deadlift-1.webp") && sw.includes("./assets/demos/deadlift-mid.webp") && sw.includes("./assets/demos/deadlift-a.webp") && sw.includes("./assets/demos/warmup-4.webp") && !sw.includes("swing-1.webp") && !sw.includes("skeleton-swing.jpg") && sw.includes("isVideo") && sw.includes("response.status === 200") && !sw.includes('"kb-coach-v46"') && !sw.includes('"kb-coach-v45"') && !sw.includes('"kb-coach-v44"') && !sw.includes('"kb-coach-v43"') && !sw.includes('"kb-coach-v42"') && !sw.includes('"kb-coach-v41"') && !sw.includes('"kb-coach-v40"') && !sw.includes('"kb-coach-v39"') && !sw.includes('"kb-coach-v38"') && !sw.includes('"kb-coach-v37"') && !sw.includes('"kb-coach-v36"') && !sw.includes('"kb-coach-v35"') && !sw.includes('"kb-coach-v34"') && !sw.includes('"kb-coach-v33"') && !sw.includes('"kb-coach-v32"') && !sw.includes('"kb-coach-v31"') && !sw.includes('"kb-coach-v30"') && !sw.includes('"kb-coach-v29"') && !sw.includes('"kb-coach-v28"') && !sw.includes('"kb-coach-v27"') && !sw.includes('"kb-coach-v26"') && !sw.includes('"kb-coach-v25"') && !sw.includes('"kb-coach-v24"') && !sw.includes('"kb-coach-v23"') && !sw.includes('"kb-coach-v22"') && !sw.includes('"kb-coach-v21"') && !sw.includes('"kb-coach-v20"') && !sw.includes('"kb-coach-v19"') && !sw.includes('"kb-coach-v18"') && !sw.includes('"kb-coach-v17"') && !sw.includes('"kb-coach-v16"') && !sw.includes('"kb-coach-v15"') && !sw.includes('"kb-coach-v14"') && !sw.includes('"kb-coach-v13"') && !sw.includes('"kb-coach-v12"') && !sw.includes('"kb-coach-v11"') && !sw.includes('"kb-coach-v10"') && !sw.includes('"kb-coach-v9"') && !sw.includes('"kb-coach-v8"') && !sw.includes('"kb-coach-v7"') && !sw.includes('"kb-coach-v6"') && !sw.includes('"kb-coach-v5"') && !sw.includes('"kb-coach-v4"') && !sw.includes('"kb-coach-v3"') && !sw.includes('"kb-coach-v2"') && !/"kb-coach-v1"/.test(sw));
check("csp", html.includes("https://cdn.jsdelivr.net") && html.includes("https://api.github.com") && html.includes("https://storage.googleapis.com") && !html.includes("unsafe-inline"));
const manifestJson = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
const css = fs.readFileSync(path.join(root, "css/styles.css"), "utf8");
const mainJs = fs.readFileSync(path.join(root, "js/main.js"), "utf8");
check("standalone landscape", manifestJson.display === "standalone" && manifestJson.orientation === "landscape" && String(manifestJson.background_color).toLowerCase() === "#1a1c1e" && String(manifestJson.theme_color).toLowerCase() === "#1a1c1e");
check("brand icons", html.includes("assets/apple-touch-icon.png?v=1.18.1") && html.includes("assets/favicon-32.png?v=1.18.1") && html.includes("assets/favicon-64.png?v=1.18.1") && mainJs.includes("assets/icon-192.png?v=") && !mainJs.includes("lockIcon") && ["assets/icon-192.png", "assets/icon-512.png", "assets/apple-touch-icon.png", "assets/favicon-32.png", "assets/favicon-64.png", "assets/icon-192-maskable.png", "assets/icon-512-maskable.png"].every((rel) => fs.existsSync(path.join(root, rel))) && sw.includes("./assets/apple-touch-icon.png") && sw.includes("./assets/favicon-32.png") && !sw.includes("./assets/favicon.svg"));
check("sync now ui", mainJs.includes("Sync Now") && mainJs.includes("syncWorkouts") && mainJs.includes("No local workouts to sync yet.") && mainJs.includes("Already up to date.") && mainJs.includes("Saved on this device. Sync failed:"));
const autoSyncFresh = freshState();
const autoSyncLegacy = normalizeState({ version: 1, settings: { audioMode: "full" } });
const autoSyncOff = normalizeState({ version: 1, settings: { autoSync: false } });
const autoSyncReloaded = normalizeState(JSON.parse(JSON.stringify(autoSyncOff)));
check("auto-sync default", autoSyncFresh.settings.autoSync === true && autoSyncLegacy.settings.autoSync === true && autoSyncOff.settings.autoSync === false && autoSyncReloaded.settings.autoSync === false && autoSyncReloaded.settings.audioMode === "full" && mainJs.includes("Auto-sync workouts") && mainJs.includes("state.settings.autoSync") && mainJs.includes("Auto-sync is off — use Sync Now in Settings") && mainJs.includes("Saved on this device. Auto-sync is off — tap Sync Now to push.") && mainJs.includes('status: "paused"') && mainJs.includes("pushSummary({ manual: true })"));
check("ios headers", html.includes('apple-mobile-web-app-capable" content="yes"') && html.includes('apple-mobile-web-app-status-bar-style" content="black-translucent"') && html.includes("viewport-fit=cover"));
check("tv bleed", css.includes("#090B0F") && css.includes("100dvh") && css.includes("100vw") && css.includes("safe-area-inset-top") && css.includes("overflow: hidden"));
check("overlay hud", css.includes(".stage.has-overlay") && css.includes("white-space: nowrap") && css.includes("backdrop-filter: blur(14px)") && css.includes(".cue-banner {\n  display: none;"));
check("tutorials", ["deadlift", "squat", "row", "overheadPress", "march", "halo", "plank"].every((id) => EXERCISES[id].tutorial && EXERCISES[id].tutorial.steps.length === 4 && EXERCISES[id].tutorial.titles && EXERCISES[id].tutorial.titles.length === 4 && EXERCISES[id].tutorial.watch && EXERCISES[id].howto && EXERCISES[id].howto.length === 4) && EXERCISES.deadlift.tutorial.titles.join("|") === "Stand Over the Bell|Push Hips Back|Stand Up Tall|Lower with Control" && EXERCISES.squat.tutorial.titles.join("|") === "Hold at Your Chest|Start Sitting Down|Sit Low|Stand Tall" && EXERCISES.march.tutorial.titles.join("|") === "Hold in Left Hand|Lift One Knee|Set the Foot Down|Keep Marching" && EXERCISES.overheadPress.tutorial.titles.join("|") === "Hold at Your Chest|Press Straight Up|Arms Straight Overhead|Lower with Control" && mainJs.includes("How to do it") && mainJs.includes("Full Guide") && mainJs.includes("Got it") && mainJs.includes("GUIDE_HOLD_MS") && mainJs.includes("SIDE_GUIDE_HOLD_MS") && mainJs.includes("maybeAutoOpenGuide") && mainJs.includes("Step ${step + 1} of ${DEMO_STEP_COUNT}") && mainJs.includes("guide-title-row") && css.includes(".guide-title-row") && css.includes(".guide-step") && css.includes(".guide-progress") && css.includes(".demo-arrows") && !mainJs.includes("view-toggle") && !mainJs.includes("Front view") && !mainJs.includes("guide-camera"));
check("warmup removed", !mainJs.includes("Warm-Up") && !mainJs.includes("start(\"warmup\"") && !mainJs.includes("warmupOnly") && !mainJs.includes("beginWarmup") && !mainJs.includes("warmupGate") && !programJsSafeWarmup());
function programJsSafeWarmup() {
  const programSrc = fs.readFileSync(path.join(root, "js/program.js"), "utf8");
  return /export const WARMUP|warmupPlan|WARMUP_TUTORIAL|warmupMoveAt/.test(programSrc);
}
check("wake lock", mainJs.includes("navigator.wakeLock") && mainJs.includes("keep-awake.mp4") && mainJs.includes("Full-Screen TV"));
check("sw assets", [...sw.matchAll(/"\.\/[^"]+"/g)].every((match) => {
  const rel = match[0].slice(3, -1);
  if (rel === "") return true;
  return fs.existsSync(path.join(root, rel));
}));
const poseJs = fs.readFileSync(path.join(root, "js/pose.js"), "utf8");
const startCameraSrc = poseJs.slice(poseJs.indexOf("function startCamera"), poseJs.indexOf("function setFacing"));
check("camera first", startCameraSrc.indexOf("requestStream") < startCameraSrc.indexOf("loadLandmarker") && poseJs.includes("getUserMedia") && poseJs.includes("facingMode") && poseJs.includes("enumerateDevices") && poseJs.includes("ultra") && poseJs.includes("vision_bundle.mjs") && poseJs.includes('delegate') && poseJs.includes('"CPU"') && poseJs.includes("TRACKER_ATTEMPT_MS") && poseJs.includes("cancelTrackerLoad") && poseJs.includes("landmarkerPromise = null") && poseJs.includes("finally"));
check("camera switcher", mainJs.includes("Back (Wide)") && mainJs.includes("chooseCameraFacing") && mainJs.includes("Back · Wide") && css.includes(".cam-switch") && css.includes("scaleX(-1)") && css.includes(".cam.is-mirrored") && css.includes(".cam-draw.is-mirrored"));
check("mirror live video default", freshState().settings.mirrorLiveVideo === true && normalizeState({ version: 1, settings: {} }).settings.mirrorLiveVideo === true && normalizeState({ version: 1, settings: { mirrorLiveVideo: false } }).settings.mirrorLiveVideo === false && mainJs.includes("Mirror live video") && mainJs.includes("mirrorLiveVideo") && mainJs.includes("applyLiveMirror") && mainJs.includes("mirror: false"));
check("close framing copy", mainJs.includes("4–6 ft") && mainJs.includes("head to knees") && !mainJs.includes("Head, hips, and ankles all need to be visible."));
check("no silent demo", !mainJs.includes('session.input = "demo";\n    showToast') && mainJs.includes("Try Demo Mode") && mainJs.includes("Enable Camera to Track Your Form") && mainJs.includes("Retry Tracker") && mainJs.includes("cancelTrackerLoad"));
check("honest status", mainJs.includes("Camera live · Step into view") && mainJs.includes("Body locked") && mainJs.includes("Loading tracker…") && mainJs.includes("Demo mode") && mainJs.includes("Body locked — raise a hand to start"));
check("hands free", mainJs.includes("Raise a hand to continue") && mainJs.includes("restHeadline") && mainJs.includes("calibrationWaitCopy") && mainJs.includes("calibrationSuccessCopy") && !mainJs.includes("Skip calibration") && !mainJs.includes("Start now") && css.includes(".rest-clock") && css.includes(".rest-panel"));
check("live do now", mainJs.includes("DO NOW") && css.includes(".do-now") && css.includes(".hand-ring") && css.includes("#10b981"));
check("warmup blocks", EXERCISES.overheadPress.doNow.includes("press straight up") && EXERCISES.squat.doNow.includes("Hold the bell at your chest"));
check("expand stage", css.includes(".panel-skel") && mainJs.includes("panel-skel") && mainJs.includes("form-dots") && mainJs.includes("startPanelAnim"));
check("sw update", sw.includes("skipWaiting") && sw.includes("clients.claim") && sw.includes("networkFirst") && sw.includes(".mp3") && mainJs.includes("controllerchange") && mainJs.includes("reg.update"));
const skeletonJs = fs.readFileSync(path.join(root, "js/skeleton.js"), "utf8");
const glbPath = path.join(root, "assets/models/ivory-skeleton.glb");
check("skeleton asset", fs.existsSync(path.join(root, "js/skeleton.js")) && skeletonJs.includes("createSkeletonView") && skeletonJs.includes("ivory-skeleton.glb") && skeletonJs.includes("MeshStandardMaterial") && !skeletonJs.includes("drawAnatomicalSkeleton"));
check("three vendor", ["vendor/three.module.js", "vendor/three.core.js", "vendor/addons/loaders/GLTFLoader.js", "vendor/addons/utils/BufferGeometryUtils.js", "vendor/addons/utils/SkeletonUtils.js"].every((rel) => fs.existsSync(path.join(root, rel))) && sw.includes("./vendor/three.module.js") && sw.includes("./assets/models/ivory-skeleton.glb"));
check("skeleton glb", fs.existsSync(glbPath) && fs.statSync(glbPath).size > 200000 && fs.statSync(glbPath).size < 4 * 1024 * 1024);
check("world landmarks", poseJs.includes("worldLandmarks") && mainJs.includes("createDemoStage") && mainJs.includes("showDemoStep"));
check("planted feet and grip", skeletonJs.includes("flattenPlantedFeet") && skeletonJs.includes("poseHands") && skeletonJs.includes("anchorFeetToFloor") && skeletonJs.includes("thumb_01_"));
const demoAnatomyJs = fs.readFileSync(path.join(root, "js/demo-anatomy.js"), "utf8");
check("front view faces camera", skeletonJs.includes("placeDemoCamera") && skeletonJs.includes("camera.position.set(12, 0, 0)") && skeletonJs.includes("buildDemoTargets") && demoAnatomyJs.includes("The figure faces +Z") && demoAnatomyJs.includes("circlesJoints") && demoAnatomyJs.includes("hingeWarmupJoints") && !demoAnatomyJs.includes("packFront") && !mainJs.includes("landmarksFromDemoJoints(projected"));
check("stance independent of preview", mainJs.includes("coachingCameraAngle") && mainJs.includes("cameraAngleForExercise") && mainJs.includes("cameraStanceCopy") && !mainJs.includes("cameraStanceCopy(guideViewAngle)") && !mainJs.includes("guideRefs.camera"));
const overlayJs = fs.readFileSync(path.join(root, "js/overlay.js"), "utf8");
const audioJs = fs.readFileSync(path.join(root, "js/audio.js"), "utf8");
check("live overlay", overlayJs.includes("videoFitBox") && overlayJs.includes("#FF2E3B") && overlayJs.includes("#D5DDE6") && overlayJs.includes("cover") && overlayJs.includes("29, 30, 31, 32") && overlayJs.includes("19, 20, 21, 22") && overlayJs.includes("radius = (index === 0 ? 2.7") && mainJs.includes("drawPoseOverlay") && mainJs.includes("drawLiveOverlay") && mainJs.includes("overlayTone") && css.includes("object-fit: cover") && css.includes("opacity: 1"));
const demoStageSrc = fs.readFileSync(path.join(root, "js/demo-stage.js"), "utf8");
check("demo skeleton only", mainJs.includes("drawDemoSkeleton") && mainJs.includes("createDemoStage") && mainJs.includes("How to do it") && demoStageSrc.includes("#FFD600") && css.includes("drop-shadow(0 0 7px rgba(255, 214, 0, 0.9))") && css.includes("-webkit-touch-callout: none"));
check("topbar hit targets", css.includes("z-index: 60") && css.includes("min-height: 36px") && mainJs.includes("leaveLive") && mainJs.includes("Exit workout") && mainJs.includes("gear-icon") && !mainJs.includes("points-btn") && !mainJs.includes("guide-toggle") && !mainJs.includes("audio-pill"));
check("ios audio unlock", audioJs.includes("ensurePlayer") && audioJs.includes("silent.wav") && audioJs.includes("playsinline") && audioJs.includes("preview()") && audioJs.includes("playSequence") && mainJs.includes("Test Voice") && fs.existsSync(path.join(root, "assets/audio/silent.wav")));
check("exercise tempo cues", mainJs.includes('audio.cue("fault", { fault: session.primary, exerciseId: exercise.id })') && mainJs.includes('audio.cue("tempo", { tempo: verdict, exerciseId: exercise.id })') && mainJs.includes('audio.cue("tempo", { tempo: verdict, exerciseId: current().id })') && mainJs.includes("session.counter.hold()") && audioJs.includes("event === \"tempo\"") && audioJs.includes("TEMPO_COOLDOWN_MS") && audioJs.includes("FAULT_COOLDOWN_MS") && audioJs.includes("faultClipFilter") && audioJs.includes("tempoClipFilter") && FAULT_COOLDOWN_MS >= 20000 && TEMPO_COOLDOWN_MS >= 20000);
check("quiet start", !mainJs.includes('audio.cue("calibrate")') && mainJs.includes("Raise a hand to open How to do it") && mainJs.includes("speakTutorial"));
check("voice commands", mainJs.includes("SpeechRecognition") && mainJs.includes("webkitSpeechRecognition") && mainJs.includes('"help"') && mainJs.includes('"done"') && css.includes(".voice-hint") && css.includes(".exit-btn") && mainJs.includes("rec.abort()") && mainJs.includes("pagehide") && mainJs.includes("beforeunload") && mainJs.includes("haltSpeechRecognition") && mainJs.includes("canListenForVoice") && mainJs.includes("state.settings.voiceCommands === true") && mainJs.includes("Mic commands (“help” / “done”)") && mainJs.includes("iOS Safari can hold the microphone open") && mainJs.includes("if (!canListenForVoice())") && !mainJs.includes("function voiceCommandsEnabled() {\n  return true;\n}"));
const freshMic = freshState();
const legacyMic = normalizeState({ version: 1, settings: { audioMode: "full", voiceCommands: true } });
const optedInMic = normalizeState({ version: 1, settings: { audioMode: "short", voiceCommands: true, micDefaultOffMigrated: true } });
const storageJs = fs.readFileSync(path.join(root, "js/storage.js"), "utf8");
check("mic default off", freshMic.settings.voiceCommands === false && freshMic.settings.audioMode === "full" && freshMic.settings.micDefaultOffMigrated === true && legacyMic.settings.voiceCommands === false && legacyMic.settings.micDefaultOffMigrated === true && legacyMic.settings.audioMode === "full" && optedInMic.settings.voiceCommands === true && optedInMic.settings.audioMode === "short" && storageJs.includes("micDefaultOffMigrated") && storageJs.includes("savedMicDefaultMigrated") && css.includes(".voice-hint.is-off"));
const memoryStore = new Map();
globalThis.localStorage = {
  getItem: (key) => (memoryStore.has(key) ? memoryStore.get(key) : null),
  setItem: (key, value) => { memoryStore.set(key, String(value)); },
  removeItem: (key) => { memoryStore.delete(key); },
};
const { loadState, saveState } = await import("../js/storage.js");
memoryStore.set("kb-coach-state-v1", JSON.stringify({ version: 1, settings: { audioMode: "short", micDefaultOffMigrated: true } }));
const loadedLegacySync = loadState();
const loadedLegacyAutoSync = loadedLegacySync.settings.autoSync;
const savedLegacyRaw = JSON.parse(memoryStore.get("kb-coach-state-v1"));
loadedLegacySync.settings.autoSync = false;
const savedOff = saveState(loadedLegacySync);
const reloadedOff = loadState();
check("auto-sync persist", storageJs.includes("savedAutoSyncDefined") && loadedLegacyAutoSync === true && savedLegacyRaw.settings.autoSync === true && savedOff.settings.autoSync === false && reloadedOff.settings.autoSync === false && reloadedOff.settings.audioMode === "short");
check("landscape home", css.includes("overflow-y: auto") && css.includes("-webkit-overflow-scrolling: touch") && css.includes("@media (orientation: landscape) and (max-height: 540px)") && css.includes(".workout-grid") && mainJs.includes("workout-grid") && mainJs.includes("START WORKOUT"));
check("camera setup collapse", mainJs.includes("cameraSetupOpen") && mainJs.includes("Camera Setup") && mainJs.includes("cam-toggle") && css.includes(".cam-card.is-collapsed") && css.includes("grid-template-rows: 0fr"));
check("rotate overlay", mainJs.includes("Rotate Your Phone") && mainJs.includes("Turn to landscape to train.") && mainJs.includes("Continue in portrait anyway") && mainJs.includes("screen.orientation") && mainJs.includes('lock("landscape")') && css.includes("#1A1C1E") && css.includes(".rotate-overlay") && mainJs.includes("KB Coach"));
const programJs = fs.readFileSync(path.join(root, "js/program.js"), "utf8");
check("camera stance", programJs.includes("Orientation: SIDE VIEW") && programJs.includes("Orientation: FRONT VIEW") && programJs.includes("Orientation: BACK VIEW") && programJs.includes('cameraAngle: "side"') && programJs.includes('cameraAngle: "front"') && EXERCISES.deadlift.cameraAngle === "side" && EXERCISES.halo.cameraAngle === "front" && EXERCISES.march.cameraAngle === "front" && mainJs.includes("stance-pill") && css.includes(".stance-pill") && css.includes("#FFD900"));
const demoStageJs = fs.readFileSync(path.join(root, "js/demo-stage.js"), "utf8");
check("keyframe demos", ["deadlift-1.webp", "deadlift-a.webp", "deadlift-mid.webp", "deadlift-b.webp", "deadlift-2.webp", "squat-1.webp", "squat-mid.webp", "squat-b.webp", "squat-2.webp", "row-1.webp", "row-mid.webp", "row-b.webp", "row-2.webp", "march-1.webp", "march-a.webp", "march-2.webp", "march-b.webp", "march-mid.webp", "halo-1.webp", "halo-mid.webp", "halo-2.webp", "halo-b.webp", "plank-1.webp", "plank-a.webp", "plank-mid.webp", "plank-2.webp", "warmup-1.webp", "warmup-2.webp", "warmup-3.webp", "warmup-4.webp"].every((file) => fs.existsSync(path.join(root, "assets/demos", file)) && sw.includes(`./assets/demos/${file}`)) && ["swing-1.webp", "swing-a.webp", "swing-mid.webp", "swing-2.webp"].every((file) => fs.existsSync(path.join(root, "assets/demos", file)) && !sw.includes(`./assets/demos/${file}`)) && fs.readdirSync(path.join(root, "assets/demos")).filter((file) => file.endsWith(".webp")).length === 34 && demoStageJs.includes("DEMO_HOLD_MS = 1700") && demoStageJs.includes("GUIDE_HOLD_MS = 4000") && demoStageJs.includes("DEMO_STEP_COUNT = 4") && demoStageJs.includes("LIVE_LOOPS") && demoStageJs.includes("holdMs: 300") && demoStageJs.includes("#FFD600") && demoStageJs.includes("#22C55E") && demoStageJs.includes("warmup-4.webp") && demoStageJs.includes("deadlift-mid.webp") && demoStageJs.includes("deadlift-a.webp") && mainJs.includes("assets/demos/deadlift-2.webp") && mainJs.includes("showLiveFrame") && mainJs.includes("cam-check-hud") && css.includes(".cam-check-hud") && css.includes("rgba(15, 18, 22, 0.72)") && css.includes("backdrop-filter: blur(8px)") && css.includes("aspect-ratio: 1 / 1"));
check("start yellow", css.includes(".start-btn") && css.includes("background: #FFD900") && css.includes("color: #1A1C1E") && mainJs.includes('svgIcon("M8 5l12 7-12 7z", "#1A1C1E")'));
check("home full and short", mainJs.includes("START WORKOUT") && mainJs.includes("10-Min Express") && mainJs.includes("UP NEXT") && !mainJs.includes("Warm-Up") && !mainJs.includes("warmup-btn"));
const menuLaunchFresh = freshState();
const menuLaunchLegacy = normalizeState({ version: 1, settings: { audioMode: "full" } });
const menuLaunchOn = normalizeState({ version: 1, settings: { menuExerciseLaunch: true } });
check("menu exercise launch default off", menuLaunchFresh.settings.menuExerciseLaunch === false && menuLaunchLegacy.settings.menuExerciseLaunch === false && menuLaunchOn.settings.menuExerciseLaunch === true && mainJs.includes("Tap exercises to start") && mainJs.includes("menuExerciseLaunch") && mainJs.includes("singleExercisePlan") && singleExercisePlan("squat", {}).exercises.length === 1 && singleExercisePlan("squat", {}).exercises[0].id === "squat");

function blankLandmarks(fill = 0.05) {
  return Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: fill, presence: fill }));
}
function setLm(list, index, x, y, vis) {
  list[index] = { x, y, z: 0, visibility: vis, presence: vis };
}
function sideDeadliftLandmarks({ hinged = false, farVis = 0.05, wristAboveHead = false } = {}) {
  const lm = blankLandmarks(farVis);
  const near = 0.93;
  if (!hinged) {
    setLm(lm, 0, 0.42, 0.16, near);
    setLm(lm, 7, 0.40, 0.18, near);
    setLm(lm, 8, 0.46, 0.18, farVis);
    setLm(lm, 11, 0.44, 0.30, near);
    setLm(lm, 12, 0.50, 0.30, farVis);
    setLm(lm, 13, 0.43, 0.43, near);
    setLm(lm, 14, 0.52, 0.43, farVis);
    setLm(lm, 15, 0.42, wristAboveHead ? 0.10 : 0.56, near);
    setLm(lm, 16, 0.54, 0.56, farVis);
    setLm(lm, 23, 0.46, 0.52, near);
    setLm(lm, 24, 0.52, 0.52, farVis);
    setLm(lm, 25, 0.47, 0.72, near);
    setLm(lm, 26, 0.53, 0.72, farVis);
    setLm(lm, 27, 0.46, 0.90, near);
    setLm(lm, 28, 0.54, 0.90, farVis);
  } else {
    setLm(lm, 0, 0.24, 0.46, near);
    setLm(lm, 7, 0.23, 0.47, near);
    setLm(lm, 8, 0.30, 0.47, farVis);
    setLm(lm, 11, 0.26, 0.50, near);
    setLm(lm, 12, 0.34, 0.50, farVis);
    setLm(lm, 13, 0.25, 0.58, near);
    setLm(lm, 14, 0.36, 0.58, farVis);
    setLm(lm, 15, 0.24, wristAboveHead ? 0.40 : 0.70, near);
    setLm(lm, 16, 0.38, 0.70, farVis);
    setLm(lm, 23, 0.48, 0.54, near);
    setLm(lm, 24, 0.54, 0.54, farVis);
    setLm(lm, 25, 0.47, 0.72, near);
    setLm(lm, 26, 0.54, 0.72, farVis);
    setLm(lm, 27, 0.46, 0.90, near);
    setLm(lm, 28, 0.55, 0.90, farVis);
  }
  return lm;
}

const hingedSide = sideDeadliftLandmarks({ hinged: true, farVis: 0.05, wristAboveHead: true });
const hingedCoverage = bodyCoverage(hingedSide, "side");
const hingedPose = poseFromLandmarks(hingedSide, null, { cameraAngle: "side", handPrompt: true });
check("side hinge stays in frame", hingedCoverage.inFrame === true && hingedPose.inFrame === true && hingedPose.bodyLocked === true);
check("side hinge far knee ignored", framingParts(hingedSide, "side").knees === true && framingParts(hingedSide, "front").knees === false);
check("hinge never raises hand", hingedPose.handRaised === false && uprightForHandRaise(hingedPose) === false);
let hingeHand = { since: null, fired: false };
hingeHand = handHold(hingeHand, hingedPose, 1000);
hingeHand = handHold(hingeHand, hingedPose, 2000);
check("hinge never handHold", hingeHand.justFired === false && hingeHand.progress === 0);
let hingeFrame = { paused: false, awaySince: null, backSince: null };
for (let t = 0; t <= 4000; t += 200) hingeFrame = framePause(hingeFrame, hingedPose.inFrame, t, frameAwayMs("work", "down"));
check("hinge never framePause", hingeFrame.paused === false);
const deadliftCounter = createRepCounter("hinge", "deadlift");
const standPose = poseFromLandmarks(sideDeadliftLandmarks({ hinged: false }), null, { cameraAngle: "side", handPrompt: false });
const hingePoseLive = poseFromLandmarks(sideDeadliftLandmarks({ hinged: true }), null, { cameraAngle: "side", handPrompt: false });
deadliftCounter.update(standPose, 0);
deadliftCounter.update(hingePoseLive, 400);
deadliftCounter.update(hingePoseLive, 900);
const countedHinge = deadliftCounter.update(standPose, 1600);
deadliftCounter.update(standPose, 2200);
check("side hinge counts rep", countedHinge.counted === true && deadliftCounter.snapshot().reps === 1 && standPose.inFrame === true && hingePoseLive.inFrame === true);

function runCalib(angle, poseAt, untilMs, stepMs = 40) {
  let state = createCalibration(angle);
  for (let t = 0; t <= untilMs; t += stepMs) state = updateCalibration(state, poseAt(t), t);
  return state;
}

const sideStandCalib = poseFromLandmarks(sideDeadliftLandmarks({ hinged: false }), null, { cameraAngle: "side", handPrompt: false });
let stanceWait = createCalibration("side");
stanceWait.step = "stance";
stanceWait = updateCalibration(stanceWait, sideStandCalib, 800);
check("calibration waits for hand raise", stanceWait.step === "stance" && stanceWait.progress === 0);
const sideHingeCalib = poseFromLandmarks(sideDeadliftLandmarks({ hinged: true }), null, { cameraAngle: "side", handPrompt: false });
let sideLock = createCalibration("side");
for (let t = 0; t <= 400; t += 40) sideLock = updateCalibration(sideLock, sideStandCalib, t);
check("side pills seek then lock", sideLock.pills.head === "seek" || sideLock.pills.head === "lock");
for (let t = 440; t <= 900; t += 40) sideLock = updateCalibration(sideLock, sideStandCalib, t);
check("side pills lock", sideLock.pills.head === "lock" && sideLock.pills.shoulder === "lock" && sideLock.pills.hip === "lock" && sideLock.pills.knee === "lock");
check("side still locking before move", sideLock.step === "lock");
for (let t = 940; t <= 3600; t += 40) sideLock = updateCalibration(sideLock, sideStandCalib, t);
check("side enters hinge check", sideLock.step === "move");
check("side stance copy", calibrationStanceLine("side").includes("SIDE") && calibrationStanceLine("side").includes("sideways") && calibrationMovePrompt("side").includes("hip hinge") && calibrationPillSpec("side").map((item) => item.label).join("|") === "Head|Shoulder|Hip|Knee");
let sideHinge = sideLock;
sideHinge = updateCalibration(sideHinge, sideHingeCalib, 3660);
sideHinge = updateCalibration(sideHinge, sideHingeCalib, 3740);
check("side hinge fills progress", sideHinge.dipped === true && sideHinge.progress > 0.5);
sideHinge = updateCalibration(sideHinge, sideStandCalib, 3820);
sideHinge = updateCalibration(sideHinge, sideStandCalib, 3900);
check("side hinge check completion", sideHinge.step === "ready" && sideHinge.successCopy === "Your side-view tracking is set.");
const sideHold = runCalib("side", () => sideStandCalib, 7200);
check("side tall hold completes", sideHold.step === "ready");

function frontStandLandmarks({ kneeLift = false, handUp = false } = {}) {
  const lm = blankLandmarks(0.08);
  setLm(lm, 0, 0.50, 0.16, 0.95);
  setLm(lm, 7, 0.46, 0.18, 0.92);
  setLm(lm, 8, 0.54, 0.18, 0.92);
  setLm(lm, 11, 0.40, 0.30, 0.95);
  setLm(lm, 12, 0.60, 0.30, 0.95);
  setLm(lm, 13, 0.36, 0.44, 0.92);
  setLm(lm, 14, 0.64, 0.44, 0.92);
  setLm(lm, 15, 0.34, handUp ? 0.18 : 0.56, 0.92);
  setLm(lm, 16, 0.66, 0.56, 0.92);
  setLm(lm, 23, 0.44, 0.54, 0.95);
  setLm(lm, 24, 0.56, 0.54, 0.95);
  setLm(lm, 25, 0.44, kneeLift ? 0.58 : 0.74, 0.95);
  setLm(lm, 26, 0.56, 0.74, 0.95);
  setLm(lm, 27, 0.44, kneeLift ? 0.70 : 0.92, 0.9);
  setLm(lm, 28, 0.56, 0.92, 0.9);
  return lm;
}
const frontStand = poseFromLandmarks(frontStandLandmarks(), null, { cameraAngle: "front", handPrompt: false });
const frontKnee = poseFromLandmarks(frontStandLandmarks({ kneeLift: true }), null, { cameraAngle: "front", handPrompt: false });
const frontHand = poseFromLandmarks(frontStandLandmarks({ handUp: true }), null, { cameraAngle: "front", handPrompt: false });
let frontLock = createCalibration("front");
for (let t = 0; t <= 900; t += 40) frontLock = updateCalibration(frontLock, frontStand, t);
check("front pills lock", frontLock.pills.head === "lock" && frontLock.pills.shoulders === "lock" && frontLock.pills.hips === "lock" && frontLock.pills.knees === "lock");
for (let t = 940; t <= 3600; t += 40) frontLock = updateCalibration(frontLock, frontStand, t);
check("front enters move check", frontLock.step === "move");
check("front stance copy", calibrationStanceLine("front").includes("FRONT") && calibrationStanceLine("front").includes("facing the camera") && calibrationMovePrompt("front").includes("Lift one knee") && calibrationPillSpec("front").map((item) => item.label).join("|") === "Head|Both Shoulders|Both Hips|Both Knees");
let frontMove = frontLock;
for (let t = 3640; t <= 4200; t += 40) frontMove = updateCalibration(frontMove, frontKnee, t);
check("front knee check completion", frontMove.step === "ready" && frontMove.successCopy === "Your front-view tracking is set.");
let frontHandMove = frontLock;
for (let t = 3640; t <= 4200; t += 40) frontHandMove = updateCalibration(frontHandMove, frontHand, t);
check("front hand check completion", frontHandMove.step === "ready");
check("front hold copy", calibrationSuccessCopy("front") === "Your front-view tracking is set." && calibrationReadyTitle() === "Calibrated — you're ready" && calibrationSetupTitle("front") === "Camera setup · Front view" && calibrationSetupTitle("side") === "Camera setup · Side view" && calibrationChecklistSpec().map((item) => item.label).join("|") === "Head & shoulders|Hips & knees|Hold still|Movement test");

let memory = createCalibMemory();
check("side needs calib first", needsAngleCalibration(memory, "side") && needsAngleCalibration(memory, "front"));
memory = rememberAngleCalibration(memory, "side");
check("side remembered front still needed", !needsAngleCalibration(memory, "side") && needsAngleCalibration(memory, "front"));
memory = rememberAngleCalibration(memory, "front");
check("both angles remembered", !needsAngleCalibration(memory, "side") && !needsAngleCalibration(memory, "front"));
check("angle switch recalibrates", needsAngleCalibration(rememberAngleCalibration(createCalibMemory(), "side"), "front") === true);
check("calib hud markup", mainJs.includes("calib-hud") && mainJs.includes("stanceCalibration") && mainJs.includes("calibrationWaitCopy") && mainJs.includes("paintCalibHud") && mainJs.includes("needsAngleCalibration") && !mainJs.includes("calib-ghost") && !mainJs.includes("buildCalibGhost") && mainJs.includes("calibrationChecklistSpec") && mainJs.includes("Continues automatically in") && !mainJs.includes("calib-flash") && !mainJs.includes("Continue →") && !css.includes(".calib-ghost") && css.includes(".calib-row") && css.includes("#FFD600") && css.includes("#1A1C1E") && overlayJs.includes("calibrating") && overlayJs.includes("drawCalibSnapOverlay") && overlayJs.includes("#FFD600") && calibrationWaitCopy() === "Raise a hand to begin" && calibrationAngleTitle("front").includes("facing the camera") && calibrationAngleTitle("side").includes("sideways") && CALIB_ALL_LOCK_MS === 3000 && CALIB_DROPOUT_MS === 500 && CALIB_SUCCESS_MS === 3000);
check("calib hints stay on body", calibrationHint(null, "front") === "Looking for you..." && calibrationHint({ inFrame: true, cameraAngle: "front", landmarks: frontStandLandmarks() }, "front").includes("camera") && !/feet|foot|ankle/i.test(calibrationHint({ inFrame: true, cameraAngle: "side", landmarks: sideDeadliftLandmarks({ hinged: false }) }, "side")));
check("looking for you then lost hint", calibrationLookingCopy() === "Looking for you..." && calibrationHint(null, "side", null, 0) === "Looking for you..." && calibrationHint(null, "side", null, CALIB_LOOK_MS) === calibrationLostHint() && /head-to-knees/.test(calibrationLostHint()) && /light/.test(calibrationLostHint()) && /hip height/.test(calibrationLostHint()));
const weakFront = frontStandLandmarks();
for (const index of [11, 12, 23, 24, 25, 26]) weakFront[index] = { ...weakFront[index], visibility: 0.32, presence: 0.32 };
const weakFrontPose = poseFromLandmarks(weakFront, null, { cameraAngle: "front", handPrompt: false });
check("loose front gating accepts modest confidence", calibrationVisibility(weakFrontPose, "front").shoulders && calibrationVisibility(weakFrontPose, "front").hips && calibrationVisibility(weakFrontPose, "front").knees && calibrationBodySeen(weakFrontPose, "front"));
const swappedSide = sideDeadliftLandmarks({ hinged: false }).map((item, index) => {
  if (index === 11 || index === 23 || index === 25) return { ...item, visibility: 0.12, presence: 0.12 };
  if (index === 12 || index === 24 || index === 26) return { ...item, visibility: 0.9, presence: 0.9 };
  return item;
});
const swappedSidePose = poseFromLandmarks(swappedSide, null, { cameraAngle: "side", handPrompt: false, preferredSide: "left" });
check("side gating accepts the visible side", calibrationVisibility({ ...swappedSidePose, workingSide: "left" }, "side").shoulder && calibrationVisibility({ ...swappedSidePose, workingSide: "left" }, "side").hip && calibrationVisibility({ ...swappedSidePose, workingSide: "left" }, "side").knee && calibrationBodySeen({ ...swappedSidePose, workingSide: "left" }, "side"));
let dropout = createCalibration("side");
for (let t = 0; t <= 500; t += 40) dropout = updateCalibration(dropout, sideStandCalib, t);
const lockedHead = dropout.pills.head === "lock";
const lostPose = { ...sideStandCalib, landmarks: sideStandCalib.landmarks.map((item, index) => index === 0 || index === 7 || index === 8 ? { ...item, visibility: 0.05, presence: 0.05 } : item) };
dropout = updateCalibration(dropout, lostPose, 540);
dropout = updateCalibration(dropout, lostPose, 900);
check("calib dropout grace", lockedHead && dropout.pills.head === "lock");
dropout = updateCalibration(dropout, lostPose, 1100);
check("calib dropout clears after grace", dropout.pills.head === "wait");
let peak = createCalibration("side");
for (let t = 0; t <= 900; t += 40) peak = updateCalibration(peak, sideStandCalib, t);
const peakAfterLock = peak.progress;
peak = updateCalibration(peak, lostPose, 1500);
check("calib progress never drops", peak.progress >= peakAfterLock);

const cleanSpine = { inFrame: true, hipAngle: 105, spineAngle: 172, spineAngleMidline: 172, kneeAngle: 164, torsoFromHorizontal: 48, kneeCave: 0, kneeForward: 0.05, shoulderLevel: 0.01, jointVis: { spine: 0.92, knees: 0.9, hip: 0.9, elbow: 0.9, level: 0.9 } };
const noisyJump = { ...cleanSpine, kneeAngle: 72, kneeCave: 0.2, jointVis: { spine: 0.92, knees: 0.18, hip: 0.9, elbow: 0.9, level: 0.9 } };
const noisyForm = assessForm(noisyJump, "hinge", { exerciseId: "deadlift", phase: "bottom", reachedDepth: true });
check("low confidence leg jump is not a fault", noisyForm.knees !== "fail" && noisyForm.primary !== "knees");
const tracker = createFaultTracker();
let cue = false;
for (const t of [0, 40]) {
  const step = tracker.update(assessForm(noisyJump, "hinge", { exerciseId: "deadlift", phase: "bottom", reachedDepth: true }).primary, t);
  if (step.fired) cue = true;
}
check("two frame glitch never cues Ara", cue === false && tracker.snapshot().tone !== "bad");
tracker.update(null, 80);
const roundedLive = { ...cleanSpine, spineAngle: 128, spineAngleMidline: 128 };
let sustained = null;
for (let t = 100; t <= 700; t += 50) {
  sustained = tracker.update(assessForm(roundedLive, "hinge", { exerciseId: "deadlift", phase: "bottom", reachedDepth: true }).primary, t);
}
check("brief rounding never cues before 1s", !sustained || sustained.tone !== "bad");
for (let t = 750; t <= 1700; t += 50) {
  sustained = tracker.update(assessForm(roundedLive, "hinge", { exerciseId: "deadlift", phase: "bottom", reachedDepth: true }).primary, t);
}
check("sustained rounding triggers fault", sustained && sustained.tone === "bad" && sustained.primary === "spine");
const restRound = assessForm(roundedLive, "hinge", { exerciseId: "deadlift", phase: "top", reachedDepth: false });
check("rounding ignored outside working phase", restRound.primary !== "spine" && restRound.spine !== "fail");
const headTurn = assessForm({ ...cleanSpine, spineAngle: 146, spineAngleMidline: 146, torsoFromHorizontal: 86, headAlign: 120, neckOffset: 0.5 }, "hinge", { exerciseId: "deadlift", phase: "up", reachedDepth: true });
check("head turn alone is not rounding", headTurn.primary !== "spine");

const smoother = createLandmarkSmoother();
const stable = blankLandmarks(0.9);
setLm(stable, 25, 0.50, 0.75, 0.92);
smoother.apply(stable);
const teleported = blankLandmarks(0.9);
setLm(teleported, 25, 0.08, 0.18, 0.18);
const damped = smoother.apply(teleported);
check("smoother clamps low-confidence teleport", Math.hypot(damped[25].x - 0.50, damped[25].y - 0.75) < 0.08);
check("overlay visibility floor", fs.readFileSync(path.join(root, "js/overlay.js"), "utf8").includes("options.minVis ?? 0.45") && mainJs.includes("handPromptActive") && mainJs.includes("frameAwayMs") && mainJs.includes("calibDone"));
const coverBox = videoFitBox(1280, 720, 400, 400, "cover");
const containBox = videoFitBox(1280, 720, 400, 300, "contain");
const mirrored = projectLandmark({ x: 0.25, y: 0.4 }, coverBox, 400, 400, true);
const plain = projectLandmark({ x: 0.25, y: 0.4 }, coverBox, 400, 400, false);
check("overlay cover fit crops wide video", coverBox.w > 400 && Math.abs(coverBox.h - 400) < 0.01 && coverBox.x < 0);
check("overlay contain fit letterboxes", Math.abs(containBox.w - 400) < 0.01 && containBox.h < 300);
check("overlay mirror flips x", Math.abs((mirrored.x + plain.x) - (coverBox.x * 2 + coverBox.w)) < 0.01 && mirrored.y === plain.y);
check("css mirror keeps camera space", overlayMirrorForVideo({ cssMirrored: true, facing: "user" }) === false && overlayMirrorForVideo({ cssMirrored: false, facing: "user" }) === true && overlayMirrorForVideo({ cssMirrored: false, facing: "environment" }) === false);
check("snap easing overshoots then settles", Math.abs(easeOutBack(0)) < 1e-9 && Math.abs(easeOutBack(1) - 1) < 1e-9 && easeOutBack(0.7) > 1 && easeOutCubic(0.7) < 1);
check("calib snap joints stay tidy", calibSnapJointIds("front").join(",") === "0,11,12,13,14,15,16,23,24,25,26,27,28" && calibSnapJointIds("side", "left").join(",") === "0,11,13,15,23,25,27" && !overlayJs.includes("calib-ghost"));
check("pose loop keeps detecting", poseJs.includes("videoHasFrame") && poseJs.includes("detectForVideo") && poseJs.includes("minPoseDetectionConfidence: 0.35") && poseJs.includes("now - lastDetectAt >= 32") && poseJs.includes("requestAnimationFrame(loop)"));

const recentRing = createRecentClipRing(12);
const pool = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }];
const played = [];
for (let i = 0; i < 8; i += 1) {
  const available = clipsAvoidingRecent(pool, recentRing.ids(), recentRing.last());
  const pick = available.find((item) => item.id !== recentRing.last()) || available[0];
  played.push(pick.id);
  recentRing.push(pick.id);
}
check("anti-repeat ring avoids back-to-back clips", played.every((id, index) => index === 0 || id !== played[index - 1]));
check("anti-repeat ring holds recent history", recentRing.ids().length === 8 && clipsAvoidingRecent(pool, ["a", "b", "c"], "c").every((item) => item.id === "d"));
check("single clip pool may replay", clipsAvoidingRecent([{ id: "only" }], ["only"], "only")[0].id === "only");
check("feet clip detector", clipMentionsFeet({ id: "rep-02b", text: "Two. Quiet feet." }) && clipMentionsFeet({ id: "rest-07", text: "Reset the feet before the next one." }) && clipMentionsFeet({ id: "form-knee-02", text: "Knees track over the midfoot." }));
check("rep counts skip feet clips", audioJs.includes("item.rep === rep && !clipMentionsFeet(item)"));
check("tempo source of truth", mainJs.includes("session.tempoCue || ((snap.tempo") === false && mainJs.includes("liveTempoVerdict") && mainJs.includes("TEMPO_CUE_TTL_MS") && audioJs.includes("queueTempoAfterSpeech"));

function plantedStandLandmarks(jitter = 0) {
  const lm = blankLandmarks(0.08);
  const vis = 0.94;
  setLm(lm, 0, 0.50, 0.16, vis);
  setLm(lm, 7, 0.47, 0.18, vis);
  setLm(lm, 8, 0.53, 0.18, vis);
  setLm(lm, 11, 0.42, 0.30, vis);
  setLm(lm, 12, 0.58, 0.30, vis);
  setLm(lm, 13, 0.40, 0.44, vis);
  setLm(lm, 14, 0.60, 0.44, vis);
  setLm(lm, 15, 0.40, 0.56, vis);
  setLm(lm, 16, 0.60, 0.56, vis);
  setLm(lm, 23, 0.45, 0.52, vis);
  setLm(lm, 24, 0.55, 0.52, vis);
  setLm(lm, 25, 0.45, 0.72, vis);
  setLm(lm, 26, 0.55, 0.72, vis);
  setLm(lm, 27, 0.45 + jitter, 0.92, vis);
  setLm(lm, 28, 0.55 - jitter, 0.92, vis);
  return lm;
}
const plantedPose = poseFromLandmarks(plantedStandLandmarks(0.012), null, { cameraAngle: "front" });
const plantedForm = assessForm(plantedPose, "hinge", { exerciseId: "deadlift", phase: "top", reachedDepth: false });
check("planted feet jitter is not a knees fault", plantedForm.knees !== "fail" && plantedForm.primary !== "knees");
const marchPlanted = assessForm(poseFromLandmarks(plantedStandLandmarks(0.02), null, { cameraAngle: "front" }), "march", { exerciseId: "march", phase: "top" });
check("march never fires knees or feet-moving fault", marchPlanted.knees !== "fail" && marchPlanted.primary !== "knees");
const cavePose = { ...cleanSpine, kneeCave: 0.12, jointVis: { spine: 0.92, knees: 0.9, hip: 0.9, elbow: 0.9, level: 0.9 } };
check("clear knee cave still fails", assessForm(cavePose, "hinge", { exerciseId: "deadlift", phase: "bottom", reachedDepth: true }).knees === "fail");
const kneeTracker = createFaultTracker();
let kneeFired = false;
for (let t = 0; t <= 400; t += 40) {
  if (kneeTracker.update("knees", t).fired) kneeFired = true;
}
check("brief knee jitter never persists 600ms", kneeFired === false);
const kneeHoldTracker = createFaultTracker();
let kneeHeld = null;
for (let t = 0; t <= 1200; t += 40) kneeHeld = kneeHoldTracker.update("knees", t);
check("sustained knees fault waits 600ms", kneeHeld && kneeHeld.tone === "bad" && kneeHeld.primary === "knees");

check("march suitcase copy", EXERCISES.march.tutorial.steps.length === 4 && EXERCISES.march.tutorial.steps[0].includes("ONE kettlebell") && EXERCISES.march.tutorial.steps[0].includes("suitcase") && EXERCISES.march.tutorial.steps[1].includes("one knee") && EXERCISES.march.tutorial.steps[2].includes("one knee at a time") && EXERCISES.march.tutorial.steps[3].includes("Switch hands") && EXERCISES.march.tutorial.steps[3].includes("Start on your left, then switch to your right for each set"));
check("march demo titles", demoSequence("march").map((step) => step.title).join("|") === "Hold the Suitcase|Lift Left Knee|Set It Down Soft|Lift Right Knee");
check("march svg emphasis", demoStageJs.includes('case "march:1"') && demoStageJs.includes("lineArrow(64, 74, 62, 50") && demoStageJs.includes("lineArrow(36, 74, 38, 50") && demoStageJs.includes("guideLine(30, 26, 70, 26, EMERALD") && demoStageJs.includes("lineArrow(74, 46, 74, 70"));

const hud0 = repHudModel({ shown: 0, target: 10 });
const hud6 = repHudModel({ shown: 6, target: 10 });
const hudHold = repHudModel({ timed: true, secondsLeft: 12, secondsTotal: 30 });
const sets1 = setHudModel({ set: 1, sets: 3 });
const sets2 = setHudModel({ set: liveSetIndex({ perSide: false, sets: 3 }, 1), sets: 3 });
check("rep hud model", hud0.label === "0 / 10" && hud0.segments.filter(Boolean).length === 0 && hud6.label === "6 / 10" && hud6.segments.filter(Boolean).length === 6 && hudHold.kind === "timed" && hudHold.ratio > 0.5);
check("set hud model", sets1.label === "SET 1 OF 3" && sets1.pills.join("|") === "active|upcoming|upcoming" && sets2.label === "SET 2 OF 3" && sets2.pills.join("|") === "done|active|upcoming");
check("encouragement spacing", encouragementMoment(5, 10) === "groove" && encouragementMoment(8, 10) === "final" && encouragementMoment(3, 10) == null && encouragementMoment(6, 10) == null);
check("fault flash copy", faultFlashCopy("spine", null, "deadlift") === "Keep back flat" && faultFlashCopy("spine", null, "overheadPress") === "Press straight up" && faultFlashCopy("spine", null, "hornCurl") === "Keep elbows tucked" && faultFlashCopy("spine", null, "plank") === "Keep hips steady" && faultFlashCopy("depth", null, "squat") === "Sit lower" && faultFlashCopy("level", null, "march") === "Stay level");
check("live hud markup", mainJs.includes("rep-segs") && mainJs.includes("set-pills") && mainJs.includes("paintProgressHud") && css.includes(".rep-segs") && css.includes(".set-pills") && css.includes(".hold-ring") && mainJs.includes("doNow.classList.add(\"is-hidden\")"));

const syncJs = fs.readFileSync(path.join(root, "js/sync.js"), "utf8");
check("sync token stays in memory", !syncJs.includes("localStorage") && !syncJs.includes("console.") && syncJs.includes("syncWorkouts"));

const creds = { repo: "crscott2/kettlebell-log", token: "a".repeat(24) };
const originalFetch = globalThis.fetch;
function jsonResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

{
  const calls = [];
  globalThis.fetch = async (url, opts = {}) => {
    calls.push({ url: String(url), method: opts.method || "GET", body: opts.body || null, auth: opts.headers && opts.headers.Authorization });
    if ((opts.method || "GET") === "GET") return jsonResponse(404, { message: "Not Found" });
    return jsonResponse(201, { content: { sha: "newsha" } });
  };
  const created = await syncWorkouts([older, entry], creds);
  const put = calls.find((call) => call.method === "PUT");
  const putBody = put ? JSON.parse(put.body) : {};
  const written = putBody.content ? JSON.parse(decodeB64(putBody.content)) : [];
  check("batch create missing file", created.ok && created.count === 2 && created.unchanged === false && calls.length === 2 && calls[0].method === "GET" && put && !putBody.sha && written.map((item) => item.id).join(",") === "w_old,w_test");
  check("batch create hides token", calls.every((call) => call.auth === `Bearer ${creds.token}`) && !JSON.stringify(created).includes(creds.token));
}

{
  const calls = [];
  const remote = [older];
  globalThis.fetch = async (url, opts = {}) => {
    calls.push({ url: String(url), method: opts.method || "GET", body: opts.body || null });
    if ((opts.method || "GET") === "GET") {
      return jsonResponse(200, { sha: "abc123", content: encodeB64(`${JSON.stringify(remote, null, 2)}\n`) });
    }
    return jsonResponse(200, { content: { sha: "def456" } });
  };
  const mergedRemote = await syncWorkouts([entry, newer], creds);
  const put = calls.find((call) => call.method === "PUT");
  const putBody = put ? JSON.parse(put.body) : {};
  const written = putBody.content ? JSON.parse(decodeB64(putBody.content)) : [];
  check("batch merge remote", mergedRemote.ok && calls.filter((call) => call.method === "GET").length === 1 && calls.filter((call) => call.method === "PUT").length === 1 && putBody.sha === "abc123" && written.map((item) => item.id).join(",") === "w_old,w_test,w_new");
}

{
  const calls = [];
  globalThis.fetch = async (url, opts = {}) => {
    calls.push({ method: opts.method || "GET" });
    if ((opts.method || "GET") === "GET") {
      return jsonResponse(200, { sha: "abc123", content: encodeB64(`${JSON.stringify([entry], null, 2)}\n`) });
    }
    return jsonResponse(200, {});
  };
  const unchanged = await syncWorkout(entry, creds);
  check("single sync unchanged", unchanged.ok && unchanged.unchanged === true && calls.length === 1 && calls[0].method === "GET");
}

{
  const bad = await syncWorkouts([entry], { repo: "nope", token: "short" });
  check("batch rejects bad creds", bad.ok === false && /repo and token/i.test(bad.error));
}

globalThis.fetch = originalFetch;

check("rest stance badge", restStanceBadge("side") === "Orientation: SIDE VIEW" && restStanceBadge("front") === "Orientation: FRONT VIEW" && restStanceBadge("back") === "Orientation: BACK VIEW" && mainJs.includes("restStanceBadge") && mainJs.includes("session.restLeft <= 5000") && css.includes(".rest-stance"));
check("side hud labels", sideHudLabel(EXERCISES.row, 0) === "LEFT HAND" && sideHudLabel(EXERCISES.row, 1) === "RIGHT HAND" && sideHudLabel(EXERCISES.halo, 0) === "CIRCLE LEFT" && sideHudLabel(EXERCISES.woodchop, 1) === "START RIGHT" && sideHudLabel(EXERCISES.deadlift, 0) === "" && sideCueCopy(EXERCISES.row, 0) === "Kettlebell in LEFT hand" && sideSwitchPrompt(EXERCISES.row) === "SWITCH TO RIGHT HAND — move kettlebell to your right hand, then raise a hand" && sideSwitchPrompt(EXERCISES.halo) === "SWITCH DIRECTION — circle toward your RIGHT, then raise a hand" && sideSwitchPrompt(EXERCISES.woodchop) === "SWITCH SIDES — start high on your RIGHT, then raise a hand" && sideUpNextCopy(EXERCISES.row) === "Switch to RIGHT hand" && sideUpNextCopy(EXERCISES.halo) === "Circle RIGHT" && sideUpNextCopy(EXERCISES.woodchop) === "Start RIGHT" && EXERCISES.row.perSide && EXERCISES.march.perSide && EXERCISES.halo.perSide && EXERCISES.plank.perSide === false && mainJs.includes("side-pill") && css.includes(".side-pill") && mainJs.includes("SET ${") === false);
check("rep quality tone", repQualityTone({ counted: true, clean: true, tempo: "good" }) === "good" && repQualityTone({ counted: true, clean: false, tempo: "good" }) === "amber" && repQualityTone({ counted: true, clean: true, tempo: "too_fast" }) === "amber" && mainJs.includes("rep-quality") && css.includes("#FFB020"));
const leakLog = emptyFormLog();
noteFormFault(leakLog, EXERCISES.deadlift, "spine");
noteFormFault(leakLog, EXERCISES.deadlift, "spine");
noteFormRep(leakLog, EXERCISES.deadlift, true);
noteFormRep(leakLog, EXERCISES.squat, true);
noteFormRep(leakLog, EXERCISES.squat, true);
const leakRecap = buildFormRecap({ cleanPct: 82, formLog: leakLog });
const cleanRecap = buildFormRecap({ cleanPct: 100, formLog: emptyFormLog() });
check("form recap", leakRecap.topFormLeak.includes("back flat") && leakRecap.cleanestExercise === "Goblet Squat" && cleanRecap.topFormLeak === "Clean session — no major form leaks" && mainJs.includes("Workout Complete") && mainJs.includes("Just Right") && mainJs.includes("How did that feel?"));
const weighted = buildEntry({ ...entry, topFormLeak: leakRecap.topFormLeak, cleanestExercise: leakRecap.cleanestExercise, formScore: 82, exerciseSummary: leakRecap.exerciseSummary, faultCounts: leakRecap.faultCounts, bellWeightLb: 35 });
check("sync recap fields", weighted.topFormLeak === leakRecap.topFormLeak && weighted.cleanestExercise === "Goblet Squat" && weighted.bellWeightLb === 35 && formatSummary(weighted).includes("Form leak:") && formatSummary(entry).includes("Clean: 90%"));
check("bell weight setting", BELL_WEIGHTS_LB.join(",") === "15,20,25,30,35,40,44,53" && bellWeightLb({ weight: 35, weightUnit: "lb" }) === 35 && bellWeightLb({ weight: null }) == null && freshState().settings.weight == null && freshState().settings.repChime === true && mainJs.includes("Optional bell weight") && mainJs.includes("Save custom lb") && mainJs.includes("None") && mainJs.includes("bellWeightLb(state.settings)"));
check("rep chime toggle", mainJs.includes("Rep chime: On") && audioJs.includes("rep-final") && audioJs.includes("setRepChime") && audioJs.includes("latencyHint"));
check("occlusion fade", landmarkDrawAlpha(0.9) > 0.8 && landmarkDrawAlpha(0.2) > 0 && landmarkDrawAlpha(0.2) < 0.4 && landmarkDrawAlpha(0.02) === 0 && overlayJs.includes("landmarkDrawAlpha") && overlayJs.includes("#FF2E3B") && overlayJs.includes("faultPulse"));
const swingPlay = livePlayback(0, "swing");
const swingLater = livePlayback(liveLoop("swing").frames[0].holdMs + 10, "swing");
check("smooth live playback", swingPlay.index === 0 && swingLater.index === 1 && typeof swingPlay.blend === "number" && demoStageJs.includes("preloadExerciseFrames") && demoStageJs.includes("showLivePlayback") && demoStageJs.includes("is-blend") && css.includes(".demo-stage.is-blend") && css.includes("radial-gradient(ellipse at 50% 38%") && mainJs.includes("showLivePlayback"));
check("home recap polish", css.includes("font-variant-numeric: tabular-nums") && css.includes("--spring") && css.includes("inset 0 1px 0 rgba(255, 255, 255, 0.1)"));

const foundation = programPlan("foundation", { repDelta: 0, timeDelta: 0, restDelta: 0 }, "A");
const complex = programPlan("complex", { repDelta: 0, timeDelta: 0, restDelta: 0 });
const core = programPlan("core", { repDelta: 0, timeDelta: 0, restDelta: 0 });
const arms = programPlan("arms", { repDelta: 0, timeDelta: 0, restDelta: 0 });
check("program picker catalog", PROGRAMS.map((item) => item.id).join("|") === "foundation|complex|core|arms" && PROGRAMS[0].badge === "Stage 1 · Full Body · Form First");
check("foundation overhead press", foundation.exercises.map((item) => item.id).join("|") === "deadlift|squat|row|overheadPress|march" && foundation.programId === "foundation" && formatDose(foundation.exercises[0]) === "3 × 8");
check("complex amrap", complex.amrap === true && complex.durationSec === 1200 && complex.exercises.map((item) => item.id).join("|") === "twoHandRow|squat|pushup|hornCurl|thruster" && complex.exercises.every((item) => item.reps === 10 && item.sets === 1) && complex.note.includes("as many clean rounds as you can"));
check("core circuit", core.circuit === true && core.rounds === 3 && core.homeExercises.map((item) => item.id).join("|") === "trident|russianTwist|halo|woodchop" && core.exercises.length === 12 && core.note.includes("off-days"));
check("arms finisher", arms.circuit === true && arms.homeExercises.map((item) => item.id).join("|") === "handToHandCurl|hornCurl|kickback|curlPullover" && arms.exercises.length === 12 && arms.note.includes("grip stays fresh"));
check("new exercise tutorials", ["twoHandRow", "pushup", "hornCurl", "thruster", "trident", "russianTwist", "woodchop", "handToHandCurl", "kickback", "curlPullover", "gobletReverseLunge", "floorPress", "cleanAndPress", "turkishGetUp"].every((id) => EXERCISES[id] && EXERCISES[id].tutorial && EXERCISES[id].tutorial.steps.length === 4 && EXERCISES[id].howto.length === 4));
check("exercise guide toggles", PRACTICE_IDS.every((id) => EXERCISE_GUIDES[id] && EXERCISE_GUIDES[id].cues && EXERCISE_GUIDES[id].cues.length === 4 && EXERCISE_GUIDES[id].easier && EXERCISE_GUIDES[id].easier.name && EXERCISE_GUIDES[id].easier.steps && EXERCISE_GUIDES[id].easier.steps.length === 4) && EXERCISE_GUIDES.squat.easier.name === "Box Squat" && mainJs.includes("How to") && mainJs.includes("Form cues") && mainJs.includes("Easier version") && mainJs.includes("createRolodex") && css.includes(".guide-tab.is-on:before") && css.includes("prefers-reduced-motion"));
check("plank pull-through both directions", EXERCISES.plank.tutorial.steps.join(" ").includes("under the supporting arm") && EXERCISES.plank.tutorial.steps.join(" ").includes("back the other way") && EXERCISES.plank.doNow.includes("under your torso"));
check("soft locks", programJs.includes("Unlocks after 6 Foundation workouts") && programJs.includes("Tap to try anyway") && mainJs.includes("SOFT_LOCK_COPY") && mainJs.includes("is-soft-lock"));
check("pushup scale cue", EXERCISES.pushup.tutorial.watch.includes("Drop to your knees if you want an easier option"));
check("unilateral pills", EXERCISES.woodchop.perSide && EXERCISES.handToHandCurl.perSide === false && EXERCISES.handToHandCurl.seconds === 30 && EXERCISES.plank.perSide === false && EXERCISES.plank.reps === 8 && EXERCISES.kickback.perSide && EXERCISES.halo.perSide && EXERCISES.handToHandCurl.tutorial.steps.join(" ").includes("Alternate hands each rep") && EXERCISES.plank.tutorial.steps.join(" ").includes("Alternate hands each rep"));
check("hand-to-hand curl pass at top", EXERCISES.handToHandCurl.detail.includes("chest height") && EXERCISES.handToHandCurl.guide.b.tag.includes("chest height") && EXERCISES.handToHandCurl.tutorial.steps.join(" ").includes("top of the curl") && EXERCISES.handToHandCurl.tutorial.steps.join(" ").includes("in front of your chest") && EXERCISES.handToHandCurl.doNow.includes("chest height") && EXERCISES.handToHandCurl.phases.bottom.includes("chest height") && EXERCISES.handToHandCurl.howto.join(" ").includes("Pass at chest height") && demoSequence("handToHandCurl")[2].title === "Pass at Chest Height" && !JSON.stringify(EXERCISES.handToHandCurl).includes("at the bottom") && !JSON.stringify(EXERCISES.handToHandCurl).includes("Lower fully before you pass") && !JSON.stringify(EXERCISES.handToHandCurl).includes("Lower and pass") && !JSON.stringify(EXERCISES.handToHandCurl).includes("Lower all the way"));
check("camera views", EXERCISES.twoHandRow.cameraAngle === "side" && EXERCISES.russianTwist.cameraAngle === "front" && EXERCISES.trident.cameraAngle === "front" && EXERCISES.woodchop.cameraAngle === "front" && EXERCISES.kickback.cameraAngle === "side");
check("reuse studio frames", demoSequence("twoHandRow")[0].file === "row-1.webp" && liveLoop("twoHandRow").frames[0].file === "row-1.webp");
check("anatomical demos", ["pushup", "hornCurl", "thruster", "trident", "russianTwist", "woodchop", "handToHandCurl", "kickback", "curlPullover"].every((id) => usesAnatomicalDemo(id) && demoSequence(id).length === 4 && demoSequence(id).every((step) => step.anatomy && step.title) && liveLoop(id).anatomy));
check("iron trident copy", EXERCISES.trident.name === "Iron Trident" && EXERCISES.trident.detail.includes("wide V") && EXERCISES.trident.tutorial.steps.join(" ").includes("outside the right leg") && EXERCISES.trident.tutorial.steps.join(" ").includes("between the legs") && EXERCISES.trident.tutorial.steps.join(" ").includes("outside the left leg") && !JSON.stringify(EXERCISES.trident).includes("Press the bell"));
check("program home ui", mainJs.includes("workout-card") && mainJs.includes("UP NEXT") && mainJs.includes("selectedProgram") && mainJs.includes("programPlan") && css.includes(".workout-card") && css.includes("#FFD600") && mainJs.includes("START WORKOUT") && mainJs.includes("Practice One Exercise") && !mainJs.includes("Warm-Up"));
check("home card thumbs", ["deadlift","squat","row","overheadPress","march","halo","plank","twoHandRow","pushup","hornCurl","thruster","trident","russianTwist","woodchop","handToHandCurl","kickback","curlPullover","gobletReverseLunge","floorPress","cleanAndPress","turkishGetUp"].every((id) => fs.existsSync(path.join(root, "assets/thumbs", `${id}.webp`)) && fs.statSync(path.join(root, "assets/thumbs", `${id}.webp`)).size > 4000 && sw.includes(`./assets/thumbs/${id}.webp`)) && mainJs.includes("workout-card-thumb") && mainJs.includes("workout-card-meta") && mainJs.includes("~") && mainJs.includes("5 moves") && mainJs.includes("10 min · 4 moves") && mainJs.includes("5-move circuit") && mainJs.includes("9 min · 4 moves") && mainJs.includes("21 exercises") && !mainJs.includes("workout-card-video") && css.includes(".workout-card-thumb") && css.includes(".workout-card-meta") && mainJs.includes("videoPosterSrc") && mainJs.includes("poster:") && demoStageJs.includes("videoPosterSrc") && demoStageJs.includes('setAttribute("poster"'));
const programEntry = buildEntry({ ...entry, programId: "complex", programName: "Full-Body KB Complex (20-Min AMRAP)", roundsCompleted: 4 });
check("program sync fields", programEntry.programId === "complex" && programEntry.programName.includes("AMRAP") && programEntry.roundsCompleted === 4 && formatSummary(programEntry).includes("Rounds: 4"));
const pushupCounter = createRepCounter("pushup", "pushup");
let pushups = 0;
for (let t = 0; t <= 18000; t += 40) {
  if (pushupCounter.update(demoPose(t, { pattern: "pushup", exerciseId: "pushup", form: "good" }), t).counted) pushups += 1;
}
check(`pushup demo reps ${pushups}`, pushups >= 4);
const curlCounter = createRepCounter("curl", "hornCurl");
let curls = 0;
for (let t = 0; t <= 18000; t += 40) {
  if (curlCounter.update(demoPose(t, { pattern: "curl", exerciseId: "hornCurl", form: "good" }), t).counted) curls += 1;
}
check(`curl demo reps ${curls}`, curls >= 4);
check("express still works", express.exercises.length === 4 && express.name === "10-Min Express" && express.exercises.map((item) => item.id).join("|") === "overheadPress|squat|march|row" && mainJs.includes("10-Min Express"));
const dayB = dayPlan("B", { repDelta: 0, timeDelta: 0, restDelta: 0 });
const dayC = dayPlan("C", { repDelta: 0, timeDelta: 0, restDelta: 0 });
check("foundation days stay balanced", DAYS.map((day) => day.ids.join(",")).join("|") === "deadlift,squat,row,overheadPress,march|overheadPress,row,halo,squat,plank|deadlift,squat,row,march,halo" && dayB.exercises.every((item) => item && item.id && EXERCISES[item.id]) && dayC.exercises.every((item) => item && item.id && EXERCISES[item.id]) && dayB.exercises.length === 5 && dayC.exercises.length === 5);
check("no active swing program refs", !EXERCISES.swing && DAYS.every((day) => !day.ids.includes("swing")) && !express.exercises.some((item) => item.id === "swing") && !complex.exercises.some((item) => item.id === "swing") && !programJs.includes('id: "swing"') && mainJs.includes("`Day ${day.id}`") && mainJs.includes("Foundation · Day") && mainJs.includes("Suggested") && css.includes(".day-switch"));
const videoSizes = { "hinges.mp4": 580536, "shoulders.mp4": 172938, "sweeps.mp4": 940820, "pry.mp4": 390491, "deadlift.mp4": 534446, "squat.mp4": 517603, "row.mp4": 136182, "overheadPress.mp4": 105287, "march.mp4": 135050, "halo.mp4": 183630, "plank.mp4": 796810, "twoHandRow.mp4": 162016, "pushup.mp4": 391672, "hornCurl.mp4": 147816, "thruster.mp4": 292476, "trident.mp4": 515518, "russianTwist.mp4": 630681, "woodchop.mp4": 483577, "handToHandCurl.mp4": 222144, "kickback.mp4": 86144, "curlPullover.mp4": 232656, "gobletReverseLunge.mp4": 828557, "floorPress.mp4": 192717, "cleanAndPress.mp4": 530487, "turkishGetUp.mp4": 1055957 };
const videoDemoIds = ["hinges", "shoulders", "sweeps", "pry", "deadlift", "squat", "row", "overheadPress", "march", "halo", "plank", "twoHandRow", "pushup", "hornCurl", "thruster", "trident", "russianTwist", "woodchop", "handToHandCurl", "kickback", "curlPullover", "gobletReverseLunge", "floorPress", "cleanAndPress", "turkishGetUp"];
check("batch 1 video demos", ["hinges", "shoulders", "sweeps", "pry", "deadlift", "squat", "row", "overheadPress", "march", "halo", "plank"].every((id) => usesVideoDemo(id) && fs.existsSync(path.join(root, "assets/videos", `${id}.mp4`)) && fs.statSync(path.join(root, "assets/videos", `${id}.mp4`)).size === videoSizes[`${id}.mp4`]) && demoStageJs.includes("VIDEO_DEMO_IDS") && demoStageJs.includes("video.play()") && demoStageJs.includes("playsinline") && demoStageJs.includes("webkit-playsinline") && demoStageJs.includes("disablepictureinpicture") && demoStageJs.includes('preload = "auto"') && mainJs.includes("currentVideoDemoId") && mainJs.includes("exercise.id") && css.includes(".demo-video") && css.includes("object-fit: contain") && css.includes("aspect-ratio: 1 / 1") && !sw.includes("assets/videos/") && Object.keys(videoSizes).every((file) => !sw.includes(`./assets/videos/${file}`)));
check("guide video starts with Ara", demoStageJs.includes("resumeDemoVideo") && demoStageJs.includes("loadeddata") && demoStageJs.includes("canplay") && demoStageJs.includes('video.addEventListener("pause"') && demoStageJs.includes("defaultMuted") && demoStageJs.includes("bindTapPlayRetry") && demoStageJs.includes("demoVideoVisible") && demoStageJs.includes('setAttribute("playsInline"') && mainJs.includes("resumeGuideVideo") && mainJs.includes("startGuideAnim()") && mainJs.indexOf("startGuideAnim()") < mainJs.indexOf("speakTutorial()") && audioJs.includes("decodeAudioData") && audioJs.includes("playViaContext") && audioJs.includes("playViaElement") && audioJs.includes("clipBuffers"));
check("ios mp4 range passthrough", sw.includes("function isVideo") && sw.includes('url.pathname.endsWith(".mp4")') && sw.includes('request.destination === "video"') && sw.includes("if (isVideo(event.request, url)) return;") && sw.includes("response.status === 200"));
check("batch 2 video demos", [...VIDEO_DEMO_IDS].join("|") === videoDemoIds.join("|") && videoDemoIds.every((id) => usesVideoDemo(id) && fs.existsSync(path.join(root, "assets/videos", `${id}.mp4`)) && fs.statSync(path.join(root, "assets/videos", `${id}.mp4`)).size === videoSizes[`${id}.mp4`] && fs.statSync(path.join(root, "assets/videos", `${id}.mp4`)).size > 0) && fs.existsSync(path.join(root, "assets/videos/overheadPress.mp4")) && fs.statSync(path.join(root, "assets/videos/overheadPress.mp4")).size > 0 && fs.readdirSync(path.join(root, "assets/videos")).filter((file) => file.endsWith(".mp4")).length === 36);
const sideVideoIds = ["row", "march", "kickback", "woodchop", "halo"];
const sideVideoSizes = { "row-left.mp4": 156125, "row-right.mp4": 136182, "march-left.mp4": 128992, "march-right.mp4": 135050, "kickback-left.mp4": 96823, "kickback-right.mp4": 86144, "woodchop-left.mp4": 483577, "woodchop-right.mp4": 457985, "halo-left.mp4": 183630, "halo-right.mp4": 179297 };
check("side video demos", sideVideoIds.every((id) => usesSideVideoDemo(id) && videoDemoSrc(id, "left") === `assets/videos/${id}-left.mp4?v=${VERSION}` && videoDemoSrc(id, "right") === `assets/videos/${id}-right.mp4?v=${VERSION}` && videoDemoSrc(id) === `assets/videos/${id}.mp4?v=${VERSION}`) && videoDemoSrc("handToHandCurl") === `assets/videos/handToHandCurl.mp4?v=${VERSION}` && Object.entries(sideVideoSizes).every(([file, size]) => fs.existsSync(path.join(root, "assets/videos", file)) && fs.statSync(path.join(root, "assets/videos", file)).size === size) && demoStageJs.includes("videoDemoSrc(exerciseId, side)") && demoStageJs.includes("usesVideoDemo(clipId)") && mainJs.includes("currentVideoDemoSide") && mainJs.includes("videoSide"));
check("dropped exercises gone", ["seatedLegRaise", "kneelingHalo", "plankPass", "offsetPushup", "kneelingHornCurl"].every((id) => !EXERCISES[id] && !programJs.includes(id) && !demoStageJs.includes(id) && !mainJs.includes(id) && !audioJs.includes(id) && !demoAnatomyJs.includes(id) && !fs.readFileSync(path.join(root, "js/engine.js"), "utf8").includes(id) && !html.includes(id) && !sw.includes(id)));
check("guide holds", DEMO_HOLD_MS === 1700 && GUIDE_HOLD_MS === 4000 && holdPlayback(3999, GUIDE_HOLD_MS).step === 0 && holdPlayback(4000, GUIDE_HOLD_MS).step === 1 && holdPlayback(1699, DEMO_HOLD_MS).step === 0 && holdPlayback(1700, DEMO_HOLD_MS).step === 1 && mainJs.includes("currentGuideHolds") && mainJs.includes("currentSideGuideHolds") && mainJs.includes("SIDE_GUIDE_HOLD_MS"));
check("side switch audio", audioJs.includes("SIDE_PROMPT_IDS") && audioJs.includes('event === "side-switch"') && audioJs.includes("switch-right-hand") && audioJs.includes("prompt-04") && mainJs.includes('audio.cue("side-switch"') && mainJs.includes("howtoClipId") && mainJs.includes("speakTutorial") && !mainJs.includes("Switch sides halfway") && !mainJs.includes("TUTORIAL_CLIPS"));
check("howto clips registered", ["deadlift", "squat", "row", "overheadPress", "march", "halo", "plank", "twoHandRow", "pushup", "hornCurl", "thruster", "trident", "russianTwist", "woodchop", "handToHandCurl", "kickback", "curlPullover", "gobletReverseLunge", "floorPress", "cleanAndPress", "turkishGetUp"].every((id) => (manifest.categories.howto || []).some((item) => item.id === `howto-${id}` && item.file === `howto/howto-${id}.mp3` && fs.existsSync(path.join(root, "assets/audio", item.file)))) && ["start-left-hand", "switch-right-hand", "switch-left-hand", "switch-halo-right", "switch-woodchop-right"].every((id) => (manifest.categories.prompts || []).some((item) => item.id === id && item.file === `prompts/${id}.mp3`)));
check("squat and press skip hinge cues", faultClipIds(formItems, "depth", "squat").every((id) => !/hinge-|spine-02|lock-01/.test(id)) && faultClipIds(formItems, "spine", "overheadPress").every((id) => !/hinge-|spine-02|lock-01/.test(id)) && faultClipIds(formItems, "spine", "deadlift").some((id) => id.includes("spine-02")));
const jargon = /\b(hinge|braced?|lockout|neutral spine|chest proud|posterior chain|anti-rotation|AMRAP|V-sit|sternum|lats|midfoot|horns|trunk)\b|ribs down|crown up/i;
const spoken = Object.values(EXERCISES).map((exercise) => [
  exercise.name,
  exercise.detail,
  ...(exercise.checks || []).map((check) => check.label),
  exercise.guide && exercise.guide.a && exercise.guide.a.kicker,
  exercise.guide && exercise.guide.a && exercise.guide.a.tag,
  exercise.guide && exercise.guide.b && exercise.guide.b.kicker,
  exercise.guide && exercise.guide.b && exercise.guide.b.tag,
  exercise.tutorial && exercise.tutorial.camera,
  ...((exercise.tutorial && exercise.tutorial.titles) || []),
  ...((exercise.tutorial && exercise.tutorial.steps) || []),
  exercise.tutorial && exercise.tutorial.watch,
  ...Object.values(exercise.cues || {}),
  ...(exercise.howto || []),
  exercise.doNow,
  ...Object.values(exercise.phases || {}),
].join(" ")).join("\n");
check("beginner exercise copy", !jargon.test(spoken) && EXERCISES.halo.tutorial.steps.join(" ").includes("upside down") && EXERCISES.halo.tutorial.steps.join(" ").includes("both hands on the sides of the handle") && EXERCISES.plank.tutorial.steps.join(" ").includes("just outside your hand") && EXERCISES.woodchop.tutorial.steps.join(" ").includes("both knees on the floor") && EXERCISES.kickback.tutorial.steps.join(" ").includes("upper arm still") && EXERCISES.plank.tutorial.camera === "Orientation: SIDE VIEW" && EXERCISES.pushup.tutorial.camera === "Orientation: SIDE VIEW" && EXERCISES.trident.tutorial.camera === "Orientation: FRONT VIEW" && mainJs.includes("20 min · As many clean rounds as you can") && !mainJs.includes("AMRAP density"));
check("per-side guide copy", ["row", "march", "kickback", "woodchop", "halo"].every((id) => JSON.stringify(EXERCISES[id]).includes("Start on your left, then switch to your right for each set") && !JSON.stringify(EXERCISES[id]).includes("Switch sides halfway")));
check("no gorilla leftovers", !EXERCISES.gorilla && !programJs.includes("gorilla") && !demoStageJs.includes("gorilla") && !mainJs.includes("gorilla") && !audioJs.includes("gorilla") && !skeletonJs.includes("gorilla") && !demoAnatomyJs.includes("gorilla") && !fs.readFileSync(path.join(root, "js/engine.js"), "utf8").includes("gorilla") && !JSON.stringify(motion).includes("gorilla") && !sw.includes("gorilla") && fs.readdirSync(path.join(root, "assets/demos")).every((file) => !file.includes("gorilla")));
check("skeleton attribution", fs.readFileSync(path.join(root, "README.md"), "utf8").includes("CC BY-SA 4.0") && fs.readFileSync(path.join(root, "README.md"), "utf8").includes("Charleeh/ecorche") && fs.readFileSync(path.join(root, "README.md"), "utf8").includes("BodyParts3D") && fs.readFileSync(path.join(root, "README.md"), "utf8").includes("Z-Anatomy") && mainJs.includes("CC BY-SA 4.0") && mainJs.includes("https://creativecommons.org/licenses/by-sa/4.0/") && mainJs.includes("Charleeh/ecorche") && css.includes(".credits-copy a"));

console.log(failed ? `${failed} failed` : `ok ${catalog.count} ara lines, version ${VERSION}`);
process.exit(failed ? 1 : 0);
