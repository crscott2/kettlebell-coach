/**
 * Pure coaching logic. No DOM, no network, no secrets.
 * Imported by the app and by scripts/self-check.mjs.
 */

import { textbookDemoJoints, demoJointBounds } from "./demo-anatomy.js";

export const VERSION = "1.18.1";
export const CACHE_NAME = "kb-coach-v47";
export const TEMPO_CUE_TTL_MS = 2200;

const PATTERN_EXERCISE = {
  swing: "swing",
  hinge: "deadlift",
  squat: "squat",
  row: "row",
  march: "march",
  halo: "halo",
  plank: "plank",
  pushup: "pushup",
  curl: "hornCurl",
  thruster: "thruster",
  press: "overheadPress",
  trident: "trident",
  twist: "russianTwist",
  chop: "woodchop",
  kickback: "kickback",
  pullover: "curlPullover",
  lunge: "gobletReverseLunge",
  floorPress: "floorPress",
  cleanPress: "cleanAndPress",
  getup: "turkishGetUp",
};

let motionLibrary = null;

export function setMotionLibrary(data) {
  motionLibrary = data && data.exercises ? data : null;
}

export function motionLibraryReady() {
  return !!motionLibrary;
}

function exerciseCurve(options = {}) {
  if (!motionLibrary) return null;
  const id = options.exerciseId || PATTERN_EXERCISE[options.pattern || "hinge"];
  return motionLibrary.exercises[id] || null;
}

function thresholdBag(pattern, exerciseId) {
  const curve = exerciseCurve({ pattern, exerciseId });
  return (curve && curve.thresholds) || {};
}

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

function sampleSeries(values, u) {
  if (!values || !values.length) return 0;
  const last = values.length - 1;
  const x = clamp(u, 0, 1) * last;
  const index = Math.min(last - 1, Math.floor(x));
  const frac = x - index;
  const i0 = Math.max(0, index - 1);
  const i1 = index;
  const i2 = Math.min(last, index + 1);
  const i3 = Math.min(last, index + 2);
  const a = values[i1];
  const b = values[i2];
  if (Array.isArray(a)) {
    return a.map((point, joint) => [
      catmull(values[i0][joint][0], point[0], b[joint][0], values[i3][joint][0], frac),
      catmull(values[i0][joint][1], point[1], b[joint][1], values[i3][joint][1], frac),
    ]);
  }
  return catmull(values[i0], a, b, values[i3], frac);
}

export const THEMES = [
  { id: "emerald", name: "Emerald Default", good: "#10B981", rgb: "16, 185, 129", unlock: null },
  { id: "cyan", name: "Cyan Pulse", good: "#22D3EE", rgb: "34, 211, 238", unlock: "first_workout" },
  { id: "gold", name: "Solar Gold", good: "#F5B942", rgb: "245, 185, 66", unlock: "clean_50" },
  { id: "violet", name: "Ultraviolet", good: "#A78BFA", rgb: "167, 139, 250", unlock: "swings_100" },
];

export const MILESTONES = [
  { id: "first_workout", label: "First session", theme: "cyan", test: (s) => s.stats.sessions >= 1 },
  { id: "clean_50", label: "50 clean reps", theme: "gold", test: (s) => s.stats.cleanReps >= 50 },
  { id: "swings_100", label: "100 clean swings", theme: "violet", test: (s) => s.stats.cleanSwings >= 100 },
  { id: "rhythm_3", label: "3-week rhythm", theme: "violet", test: (s) => s.rhythmWeeks >= 3 },
  { id: "sessions_10", label: "10 sessions", test: (s) => s.stats.sessions >= 10 },
  { id: "express_5", label: "5 express sessions", test: (s) => s.stats.expressSessions >= 5 },
  { id: "clean_250", label: "250 clean reps", test: (s) => s.stats.cleanReps >= 250 },
  { id: "sessions_25", label: "25 sessions", test: (s) => s.stats.sessions >= 25 },
  { id: "perfect_set", label: "Fully clean set", test: (s) => s.stats.perfectSets >= 1 },
  { id: "week_complete", label: "Week goal met", test: (s) => s.weekMet === true },
  { id: "phase_2", label: "Volume phase", test: (s) => s.stats.daySessions >= 4 },
  { id: "clean_run_10", label: "10 clean reps in a row", test: (s) => s.stats.bestCleanStreak >= 10 },
];

export function freshState(now = new Date()) {
  return {
    version: 1,
    startedOn: localISODate(now),
    settings: {
      audioMode: "full",
      demo: false,
      weight: null,
      weightUnit: "lb",
      sessionsPerWeek: 3,
      reminderDays: ["MO", "WE", "FR"],
      reminderTime: "07:00",
      theme: "emerald",
      tvMode: "auto",
      cameraFacing: "environment",
      cameraFeed: true,
      showPoints: true,
      mirrorLiveVideo: true,
      voiceCommands: false,
      micDefaultOffMigrated: true,
      autoSync: true,
      menuExerciseLaunch: false,
      repChime: true,
    },
    modifiers: { repDelta: 0, timeDelta: 0, restDelta: 0 },
    logs: [],
    stats: {
      sessions: 0,
      daySessions: 0,
      expressSessions: 0,
      cleanReps: 0,
      cleanSwings: 0,
      bestCleanStreak: 0,
      bestSessionCleanPct: 0,
      bestSwingSession: 0,
      perfectSets: 0,
    },
    milestones: {},
    unlockedThemes: ["emerald"],
  };
}

export function normalizeState(raw) {
  const base = freshState();
  if (!raw || typeof raw !== "object") return base;
  const rawSettings = raw.settings && typeof raw.settings === "object" ? raw.settings : {};
  const settings = { ...base.settings, ...rawSettings };
  if (!["full", "short", "chimes", "muted"].includes(settings.audioMode)) settings.audioMode = "full";
  if (!["auto", "tv", "phone"].includes(settings.tvMode)) settings.tvMode = "auto";
  if (!["user", "environment"].includes(settings.cameraFacing)) settings.cameraFacing = "environment";
  if (!["lb", "kg"].includes(settings.weightUnit)) settings.weightUnit = "lb";
  settings.demo = !!settings.demo;
  settings.cameraFeed = settings.cameraFeed !== false;
  settings.showPoints = settings.showPoints !== false;
  settings.mirrorLiveVideo = settings.mirrorLiveVideo !== false;
  // Existing installs never stored this flag. Keep auto-sync on unless the user turns it off.
  settings.autoSync = settings.autoSync !== false;
  settings.menuExerciseLaunch = settings.menuExerciseLaunch === true;
  settings.repChime = settings.repChime !== false;
  // Saved installs from v1.3.6–v1.3.9 never stored this flag. Force mic commands
  // off once, then honor an explicit opt-in on later loads.
  if (rawSettings.micDefaultOffMigrated === true) {
    settings.voiceCommands = rawSettings.voiceCommands === true;
    settings.micDefaultOffMigrated = true;
  } else {
    settings.voiceCommands = false;
    settings.micDefaultOffMigrated = true;
  }
  const weight = Number(settings.weight);
  settings.weight = Number.isFinite(weight) && weight > 0 && weight < 200 ? Math.round(weight * 10) / 10 : null;
  const perWeek = Number(settings.sessionsPerWeek);
  settings.sessionsPerWeek = perWeek >= 1 && perWeek <= 7 ? Math.round(perWeek) : 3;
  const days = Array.isArray(settings.reminderDays) ? settings.reminderDays.filter((d) => ["MO", "TU", "WE", "TH", "FR", "SA", "SU"].includes(d)) : [];
  settings.reminderDays = days.length ? days : ["MO", "WE", "FR"];
  if (!/^\d{2}:\d{2}$/.test(settings.reminderTime || "")) settings.reminderTime = "07:00";
  if (!THEMES.some((t) => t.id === settings.theme)) settings.theme = "emerald";
  const modifiers = { ...base.modifiers, ...(raw.modifiers || {}) };
  for (const key of ["repDelta", "timeDelta", "restDelta"]) {
    const n = Number(modifiers[key]);
    modifiers[key] = Number.isFinite(n) ? Math.round(n) : 0;
  }
  modifiers.repDelta = clamp(modifiers.repDelta, -4, 6);
  modifiers.timeDelta = clamp(modifiers.timeDelta, -10, 20);
  modifiers.restDelta = clamp(modifiers.restDelta, -15, 30);
  const logs = Array.isArray(raw.logs) ? raw.logs.filter((l) => l && typeof l === "object" && l.id && l.date).slice(-400) : [];
  const stats = { ...base.stats, ...(raw.stats || {}) };
  for (const key of Object.keys(base.stats)) {
    const n = Number(stats[key]);
    stats[key] = Number.isFinite(n) && n >= 0 ? Math.round(n) : 0;
  }
  const milestones = {};
  if (raw.milestones && typeof raw.milestones === "object") {
    for (const m of MILESTONES) milestones[m.id] = !!raw.milestones[m.id];
  }
  const unlocked = new Set(["emerald"]);
  if (Array.isArray(raw.unlockedThemes)) {
    for (const id of raw.unlockedThemes) {
      if (THEMES.some((t) => t.id === id)) unlocked.add(id);
    }
  }
  for (const milestone of MILESTONES) {
    if (milestones[milestone.id] && milestone.theme) unlocked.add(milestone.theme);
  }
  if (milestones.rhythm_3 || milestones.swings_100) unlocked.add("violet");
  const startedOn = /^\d{4}-\d{2}-\d{2}$/.test(raw.startedOn || "") ? raw.startedOn : base.startedOn;
  if (settings.theme !== "emerald" && !unlocked.has(settings.theme)) settings.theme = "emerald";
  return {
    version: 1,
    startedOn,
    settings,
    modifiers,
    logs,
    stats,
    milestones,
    unlockedThemes: [...unlocked],
  };
}

export function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function localISODate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function programWeek(startedOn, now = new Date()) {
  const [y, m, d] = String(startedOn).split("-").map(Number);
  const start = new Date(y, (m || 1) - 1, d || 1);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.round((today - start) / 86400000);
  return Math.max(1, Math.floor(Math.max(0, diff) / 7) + 1);
}

export function weekKey(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayNr = (d.getDay() + 6) % 7;
  const thursday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - dayNr + 3);
  const isoYear = thursday.getFullYear();
  const jan4 = new Date(isoYear, 0, 4);
  const jan4Day = (jan4.getDay() + 6) % 7;
  const week1Monday = new Date(isoYear, 0, 4 - jan4Day);
  const week = 1 + Math.round((thursday - week1Monday) / 86400000 / 7);
  return `${isoYear}-W${String(week).padStart(2, "0")}`;
}

export function countWeek(logs, now = new Date()) {
  const key = weekKey(now);
  return logs.reduce((n, log) => n + (log.weekKey === key ? 1 : 0), 0);
}

export function workoutStreak(logs, now = new Date()) {
  const days = new Set((logs || []).map((log) => log && log.date).filter(Boolean));
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!days.has(localISODate(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(localISODate(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function fourWeekCalendar(logs, now = new Date()) {
  const days = new Set((logs || []).map((log) => log && log.date).filter(Boolean));
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const mondayOffset = (today.getDay() + 6) % 7;
  const start = new Date(today);
  start.setDate(today.getDate() - mondayOffset - 21);
  const weeks = [];
  for (let week = 0; week < 4; week += 1) {
    const row = [];
    for (let day = 0; day < 7; day += 1) {
      const date = new Date(start);
      date.setDate(start.getDate() + week * 7 + day);
      const iso = localISODate(date);
      row.push({
        date: iso,
        done: days.has(iso),
        today: iso === localISODate(today),
        future: date > today,
      });
    }
    weeks.push(row);
  }
  return weeks;
}

export function consecutiveRhythm(logs, goal, now = new Date()) {
  const seen = [];
  for (let i = 0; i < 18; i += 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i * 7);
    const key = weekKey(d);
    if (!seen.includes(key)) seen.push(key);
  }
  const count = (key) => logs.reduce((n, log) => n + (log.weekKey === key ? 1 : 0), 0);
  let index = count(seen[0]) >= goal ? 0 : 1;
  let run = 0;
  for (let i = index; i < seen.length; i += 1) {
    if (count(seen[i]) >= goal) run += 1;
    else break;
  }
  return run;
}

export function phaseIndex(daySessions) {
  if (daySessions >= 15) return 3;
  if (daySessions >= 9) return 2;
  if (daySessions >= 4) return 1;
  return 0;
}

export const PHASES = [
  { id: "base", name: "Form & Base" },
  { id: "volume", name: "Volume" },
  { id: "single", name: "Single-Arm" },
  { id: "peak", name: "Strength Peak" },
];

export function applyDifficulty(modifiers, choice) {
  const next = { ...modifiers };
  if (choice === "easy") {
    next.repDelta = clamp(next.repDelta + 2, -4, 6);
    next.timeDelta = clamp(next.timeDelta + 5, -10, 20);
  } else if (choice === "tough") {
    next.restDelta = clamp(next.restDelta + 10, -15, 30);
  }
  return next;
}

export function describeAdjustment(choice, modifiers) {
  if (choice === "easy") {
    return `Next session adds ${modifiers.repDelta > 0 ? `+${modifiers.repDelta} reps` : "a little more work"} and a touch more time on holds.`;
  }
  if (choice === "tough") {
    return `Next session rests ${modifiers.restDelta > 0 ? `+${modifiers.restDelta}s` : "a little longer"} between sets.`;
  }
  return "Next session stays right where it is.";
}

export function momentumPhase(displayRep, target) {
  if (!target || displayRep <= 0) return { id: "warm", label: "Warm-up" };
  const p = displayRep / target;
  if (p < 0.34) return { id: "warm", label: "Warm-up" };
  if (p < 0.55) return { id: "groove", label: "Groove" };
  if (p < 0.75) return { id: "locked", label: "Locked In" };
  return { id: "final", label: "Final Push" };
}

export function displayRep(snapshot) {
  if (!snapshot) return 0;
  if (snapshot.phase && snapshot.phase !== "top") return snapshot.reps + 1;
  return snapshot.reps;
}

export function remainingReps(display, target) {
  return Math.max(0, target - display);
}

export const TEMPO_BOUNDS = {
  // Normal kettlebell reps land around 1.5–3.0 s. Only clearly rushed work
  // (well under ~1.1 s) is flagged, and only after it repeats.
  deadlift: { tooFastBelow: 1100, tooSlowAbove: 5500 },
  squat: { tooFastBelow: 1100, tooSlowAbove: 5500 },
  row: { tooFastBelow: 1000, tooSlowAbove: 5500 },
  twoHandRow: { tooFastBelow: 1000, tooSlowAbove: 5500 },
  halo: { tooFastBelow: 1000, tooSlowAbove: 5500 },
  march: { tooFastBelow: 800, tooSlowAbove: null },
  plank: { tooFastBelow: 1000, tooSlowAbove: null },
  swing: { tooFastBelow: 750, tooSlowAbove: 2400 },
  pushup: { tooFastBelow: 850, tooSlowAbove: 5500 },
  hornCurl: { tooFastBelow: 750, tooSlowAbove: 5500 },
  handToHandCurl: { tooFastBelow: 650, tooSlowAbove: null },
  thruster: { tooFastBelow: 1100, tooSlowAbove: 5500 },
  overheadPress: { tooFastBelow: 1000, tooSlowAbove: 5500 },
  trident: { tooFastBelow: 750, tooSlowAbove: null },
  russianTwist: { tooFastBelow: 650, tooSlowAbove: null },
  woodchop: { tooFastBelow: 650, tooSlowAbove: null },
  kickback: { tooFastBelow: 650, tooSlowAbove: null },
  curlPullover: { tooFastBelow: 850, tooSlowAbove: null },
  gobletReverseLunge: { tooFastBelow: 1100, tooSlowAbove: 5500 },
  floorPress: { tooFastBelow: 850, tooSlowAbove: 5500 },
  cleanAndPress: { tooFastBelow: 1100, tooSlowAbove: 6500 },
  turkishGetUp: { tooFastBelow: 2500, tooSlowAbove: null },
};

export function tempoExerciseId(pattern, exerciseId) {
  if (exerciseId && TEMPO_BOUNDS[exerciseId]) return exerciseId;
  return PATTERN_EXERCISE[pattern] || "deadlift";
}

export function classifyTempo(repMs, exerciseId) {
  const bounds = TEMPO_BOUNDS[exerciseId] || TEMPO_BOUNDS.deadlift;
  if (!Number.isFinite(repMs) || repMs <= 0) return null;
  if (bounds.tooFastBelow != null && repMs < bounds.tooFastBelow) return "too_fast";
  if (bounds.tooSlowAbove != null && repMs > bounds.tooSlowAbove) return "too_slow";
  return "good";
}

export function faultFlashCopy(fault, tempo, exerciseId) {
  const id = exerciseId || "";
  if (fault === "spine") {
    if (id === "plank" || id === "pushup") return "Keep hips steady";
    if (id === "overheadPress" || id === "thruster") return "Press straight up";
    if (id === "hornCurl" || id === "handToHandCurl") return "Keep elbows tucked";
    if (id === "squat") return "Keep chest up";
    if (id === "halo" || id === "march" || id === "woodchop" || id === "curlPullover") return "Stay tall";
    if (id === "trident" || id === "russianTwist") return "Sit tall";
    return "Keep back flat";
  }
  if (fault === "depth") {
    if (id === "squat" || id === "thruster") return "Sit lower";
    if (id === "plank" || id === "pushup") return "Reach farther";
    if (id === "row" || id === "twoHandRow") return "Pull to your hip";
    if (id === "overheadPress") return "Press straight up";
    if (id === "hornCurl" || id === "handToHandCurl") return "Curl higher";
    if (id === "halo") return "Circle closer";
    if (id === "deadlift") return "Push hips back";
    return "Finish the move";
  }
  if (fault === "knees") {
    if (id === "squat" || id === "thruster") return "Knees follow toes";
    if (id === "plank" || id === "pushup") return "Keep hips steady";
    return "Soft knees";
  }
  if (fault === "level") {
    if (id === "plank" || id === "pushup") return "Keep hips steady";
    if (id === "march" || id === "halo") return "Stay level";
    return "Stay even";
  }
  if (fault === "lockout") {
    if (id === "overheadPress" || id === "thruster") return "Press straight up";
    if (id === "hornCurl" || id === "handToHandCurl") return "Lower slowly";
    if (id === "plank" || id === "pushup") return "Press all the way up";
    return "Stand tall";
  }
  if (tempo === "too_fast") return "Slow down";
  if (tempo === "too_slow") return exerciseId === "swing" ? "Snap hips" : "Keep pace";
  return "";
}

export function liveSetIndex(exercise, block) {
  const b = Math.max(0, Number(block) || 0);
  if (exercise && exercise.perSide) return Math.floor(b / 2) + 1;
  return b + 1;
}

export function repHudModel({ shown = 0, target = 0, timed = false, secondsLeft = 0, secondsTotal = 0 } = {}) {
  if (timed) {
    const total = Math.max(1, Number(secondsTotal) || 1);
    const left = Math.max(0, Number(secondsLeft) || 0);
    const done = Math.max(0, Math.min(total, total - left));
    return {
      kind: "timed",
      label: String(Math.max(0, Math.ceil(left))),
      of: "SEC",
      filled: done,
      total,
      ratio: Math.max(0, Math.min(1, done / total)),
      segments: [],
    };
  }
  const t = Math.max(1, Math.round(Number(target) || 1));
  const s = Math.max(0, Math.min(t, Math.round(Number(shown) || 0)));
  return {
    kind: "reps",
    label: `${s} / ${t}`,
    of: `/ ${t}`,
    filled: s,
    total: t,
    ratio: s / t,
    segments: Array.from({ length: t }, (_, index) => index < s),
  };
}

export function setHudModel({ set = 1, sets = 3 } = {}) {
  const total = Math.max(1, Math.round(Number(sets) || 1));
  const current = Math.max(1, Math.min(total, Math.round(Number(set) || 1)));
  return {
    label: `SET ${current} OF ${total}`,
    current,
    total,
    pills: Array.from({ length: total }, (_, index) => {
      const n = index + 1;
      if (n < current) return "done";
      if (n === current) return "active";
      return "upcoming";
    }),
  };
}

export function encouragementMoment(shown, target) {
  const t = Math.round(Number(target) || 0);
  const s = Math.round(Number(shown) || 0);
  if (t < 2 || s <= 0) return null;
  const halfway = Math.max(1, Math.round(t / 2));
  if (s === halfway) return "groove";
  if (t >= 4 && s === t - 2) return "final";
  if (t < 4 && s === t - 1) return "final";
  return null;
}

export function bannerCopy({ fault, phase, remaining, timed, secondsLeft, tempo, exerciseId }) {
  if (fault === "spine") return faultFlashCopy("spine", null, exerciseId);
  if (fault === "depth") return faultFlashCopy("depth", null, exerciseId);
  if (fault === "knees") return faultFlashCopy("knees", null, exerciseId);
  if (fault === "level") return faultFlashCopy("level", null, exerciseId);
  if (fault === "lockout") return faultFlashCopy("lockout", null, exerciseId);
  if (tempo === "too_fast") return exerciseId === "swing" ? "Let the bell float — don't rush" : "Slow it down — control the rep";
  if (tempo === "too_slow") return exerciseId === "swing" ? "Snap the hips faster" : "Keep a steady pace";
  if (timed) {
    const s = Math.max(0, Math.ceil((secondsLeft || 0) / 1000));
    if (phase === "final") return `LOCKED IN — ${s}s LEFT, FINISH STRONG!`;
    if (phase === "locked") return "Locked in — quiet, tall, steady";
    return "Easy breath. Hold the shape.";
  }
  if (phase === "final") {
    const word = remaining === 1 ? "REP" : "REPS";
    return `LOCKED IN — ${remaining} ${word} LEFT, FINISH STRONG!`;
  }
  if (phase === "locked") return "Locked in — same shape each rep";
  if (phase === "groove") return "In the groove — same shape each rep";
  return "Smooth start — set your position";
}

export function angleFor(pattern, pose) {
  if (pattern === "squat" || pattern === "thruster" || pattern === "lunge") return pose.kneeAngle;
  if (pattern === "row" || pattern === "plank" || pattern === "pushup" || pattern === "curl" || pattern === "kickback" || pattern === "pullover" || pattern === "trident" || pattern === "floorPress") {
    return Number.isFinite(pose.elbowAngleWorking) ? pose.elbowAngleWorking : pose.elbowAngle;
  }
  if (pattern === "twist") return pose.twistAngle || 0;
  if (pattern === "chop") return pose.wristHeight || 0;
  if (pattern === "press" || pattern === "cleanPress") return pose.wristHeight || 0;
  if (pattern === "getup") return pose.torsoFromHorizontal || 0;
  if (pattern === "legraise") return pose.hipAngle;
  return pose.hipAngle;
}

function jointConfidence(pose, key) {
  const bag = pose && pose.jointVis;
  if (!bag || !Number.isFinite(bag[key])) return 1;
  return bag[key];
}

function lowConfidence(pose, key, min = 0.45) {
  return jointConfidence(pose, key) < min;
}

export function landmarkDrawAlpha(visibility, { minVis = 0.45, ghostFloor = 0.08 } = {}) {
  const vis = clamp(Number(visibility) || 0, 0, 1);
  if (vis <= ghostFloor) return 0;
  if (vis >= minVis) return Math.min(1, 0.58 + vis * 0.42);
  const t = (vis - ghostFloor) / Math.max(0.01, minVis - ghostFloor);
  return 0.12 + t * 0.28;
}

export const BELL_WEIGHTS_LB = [15, 20, 25, 30, 35, 40, 44, 53];

export function bellWeightLb(settings) {
  const weight = Number(settings && settings.weight);
  if (!Number.isFinite(weight) || weight <= 0) return null;
  const lb = settings && settings.weightUnit === "kg" ? weight * 2.2046226218 : weight;
  return Math.round(lb * 10) / 10;
}

export const FORM_LEAK_COPY = {
  spine: "Keep your back flat on the lifts and pulls",
  depth: "Finish the full move before you stand or reset",
  knees: "Let your knees follow your toes",
  lockout: "Finish each rep standing tall",
  level: "Stay even — don't lean into the kettlebell",
};

export function formLeakCopy(fault, exerciseId) {
  if (exerciseId) {
    const flash = faultFlashCopy(fault, null, exerciseId);
    if (flash) return flash;
  }
  return FORM_LEAK_COPY[fault] || "Clean up the shape before the next set";
}

export function restStanceBadge(angle) {
  if (angle === "front") return "Orientation: FRONT VIEW";
  if (angle === "back") return "Orientation: BACK VIEW";
  return "Orientation: SIDE VIEW";
}

export function sideHudLabel(exercise, block) {
  if (!exercise || !exercise.perSide) return "";
  const right = (Number(block) || 0) % 2 === 1;
  const id = exercise.id || "";
  if (id === "halo") return right ? "CIRCLE RIGHT" : "CIRCLE LEFT";
  if (id === "woodchop") return right ? "START RIGHT" : "START LEFT";
  return right ? "RIGHT HAND" : "LEFT HAND";
}

export function sideCueCopy(exercise, block) {
  if (!exercise || !exercise.perSide) return "";
  const right = (Number(block) || 0) % 2 === 1;
  const id = exercise.id || "";
  if (id === "halo") return right ? "Circle toward your RIGHT" : "Circle toward your LEFT";
  if (id === "woodchop") return right ? "Start high on your RIGHT" : "Start high on your LEFT";
  return right ? "Kettlebell in RIGHT hand" : "Kettlebell in LEFT hand";
}

export function sideSwitchPrompt(exercise) {
  const id = exercise && exercise.id;
  if (id === "halo") return "SWITCH DIRECTION — circle toward your RIGHT, then raise a hand";
  if (id === "woodchop") return "SWITCH SIDES — start high on your RIGHT, then raise a hand";
  return "SWITCH TO RIGHT HAND — move kettlebell to your right hand, then raise a hand";
}

export function sideUpNextCopy(exercise) {
  const id = exercise && exercise.id;
  if (id === "halo") return "Circle RIGHT";
  if (id === "woodchop") return "Start RIGHT";
  return "Switch to RIGHT hand";
}

export function repQualityTone(result) {
  if (!result || !result.counted) return null;
  if (result.clean && result.tempo !== "too_fast" && result.tempo !== "too_slow") return "good";
  return "amber";
}

export function emptyFormLog() {
  return {
    faults: { spine: 0, knees: 0, depth: 0, lockout: 0, level: 0 },
    exercises: {},
  };
}

export function noteFormFault(log, exercise, fault) {
  if (!log || !fault) return log;
  if (!log.faults[fault]) log.faults[fault] = 0;
  log.faults[fault] += 1;
  if (exercise && exercise.id) {
    const row = log.exercises[exercise.id] || { id: exercise.id, name: exercise.name || exercise.id, reps: 0, clean: 0, faults: { spine: 0, knees: 0, depth: 0, lockout: 0, level: 0 } };
    if (!row.faults[fault]) row.faults[fault] = 0;
    row.faults[fault] += 1;
    log.exercises[exercise.id] = row;
  }
  return log;
}

export function noteFormRep(log, exercise, clean) {
  if (!log || !exercise || !exercise.id) return log;
  const row = log.exercises[exercise.id] || { id: exercise.id, name: exercise.name || exercise.id, reps: 0, clean: 0, faults: { spine: 0, knees: 0, depth: 0, lockout: 0, level: 0 } };
  row.reps += 1;
  if (clean) row.clean += 1;
  log.exercises[exercise.id] = row;
  return log;
}

export function buildFormRecap({ cleanPct = 0, formLog } = {}) {
  const log = formLog && typeof formLog === "object" ? formLog : emptyFormLog();
  const faults = log.faults || {};
  const ranked = Object.entries(faults).filter(([, count]) => Number(count) > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const topFault = ranked.length ? ranked[0][0] : null;
  const rows = Object.values(log.exercises || {}).filter((row) => row && row.reps > 0);
  let cleanest = null;
  let leakExerciseId = null;
  if (topFault) {
    let best = 0;
    for (const row of rows) {
      const count = row.faults && row.faults[topFault] ? row.faults[topFault] : 0;
      if (count > best) {
        best = count;
        leakExerciseId = row.id;
      }
    }
  }
  for (const row of rows) {
    const pct = row.reps ? row.clean / row.reps : 0;
    if (!cleanest || pct > cleanest.pct || (pct === cleanest.pct && row.reps > cleanest.reps)) {
      cleanest = { id: row.id, name: row.name, pct, reps: row.reps, clean: row.clean };
    }
  }
  const exerciseSummary = rows.map((row) => ({
    id: row.id,
    name: row.name,
    reps: row.reps,
    clean: row.clean,
    cleanPct: row.reps ? Math.round((100 * row.clean) / row.reps) : 0,
  }));
  return {
    formScore: Math.max(0, Math.min(100, Math.round(Number(cleanPct) || 0))),
    cleanestExercise: cleanest ? cleanest.name : null,
    topFormLeak: topFault ? formLeakCopy(topFault, leakExerciseId) : "Clean session — no major form leaks",
    topFault,
    faultCounts: { ...faults },
    exerciseSummary,
  };
}

function workingRepPhase(phase) {
  return phase === "down" || phase === "bottom" || phase === "up" || phase === "lock";
}

function torsoRoundingSignal(pose, baseline) {
  const torso = Number(pose.torsoFromHorizontal);
  if (!Number.isFinite(torso)) return false;
  if (baseline && Number.isFinite(baseline.torsoFromHorizontal)) {
    return torso < baseline.torsoFromHorizontal - 16;
  }
  return torso < 58;
}

function shoulderHipCollapsed(pose) {
  if (Number.isFinite(pose.torsoSpineAngle)) return pose.torsoSpineAngle < 148;
  const torso = Number(pose.torsoFromHorizontal);
  return Number.isFinite(torso) && torso < 62;
}

export function assessForm(pose, pattern, ctx = {}) {
  const tuned = thresholdBag(pattern, ctx.exerciseId);
  const midlineSpine = pattern === "row" || pattern === "plank" || pattern === "pushup";
  const baseline = ctx.calibration || pose.calibration || null;
  const spineValue = midlineSpine && Number.isFinite(pose.spineAngleMidline) ? pose.spineAngleMidline : pose.spineAngle;
  const spineCut = baseline && Number.isFinite(baseline.spineAngle)
    ? Math.min(tuned.spineFailBelow ?? (midlineSpine ? 132 : 138), baseline.spineAngle - 24)
    : (tuned.spineFailBelow ?? (midlineSpine ? 132 : 138));
  const inWorkingPhase = workingRepPhase(ctx.phase);
  const torsoOff = torsoRoundingSignal(pose, baseline) || shoulderHipCollapsed(pose);
  const severeRound = Number.isFinite(spineValue) && spineValue < 128;
  const spineRounded = inWorkingPhase && Number.isFinite(spineValue) && (
    severeRound || (spineValue < spineCut && torsoOff)
  );
  const checks = {
    spine: spineRounded ? "fail" : "pass",
    depth: "pending",
    lockout: "pending",
    knees: "pass",
    level: "pass",
  };
  const angle = pattern === "row" || pattern === "plank"
    ? (Number.isFinite(pose.elbowAngleWorking) ? pose.elbowAngleWorking : pose.elbowAngle)
    : angleFor(pattern, pose);
  const depthCut = pattern === "squat" || pattern === "thruster" || pattern === "lunge"
    ? (tuned.depthCutKneeAngle ?? 110)
    : pattern === "row"
      ? (tuned.depthCutElbowAngle ?? 95)
      : pattern === "plank"
        ? (tuned.pullDetectElbowBelow ?? 145)
        : pattern === "pushup"
          ? 110
          : pattern === "curl" || pattern === "pullover"
            ? 80
            : pattern === "kickback"
              ? 150
              : pattern === "trident"
                ? 150
                : pattern === "legraise"
                  ? 120
                  : (tuned.depthCutHipAngle ?? 120);
  const lockCut = pattern === "squat" || pattern === "thruster" || pattern === "lunge"
    ? (baseline && Number.isFinite(baseline.kneeAngle) ? Math.min(tuned.lockCutKneeAngle ?? 158, baseline.kneeAngle - 8) : (tuned.lockCutKneeAngle ?? 158))
      : pattern === "row"
      ? Math.min(tuned.lockCutElbowAngle ?? 142, 142)
      : pattern === "plank"
        ? (tuned.resetCountElbowAbove ?? 165)
        : pattern === "pushup" || pattern === "curl" || pattern === "pullover" || pattern === "kickback" || pattern === "trident"
          ? 150
          : pattern === "legraise"
            ? 150
            : (baseline && Number.isFinite(baseline.hipAngle) ? Math.min(tuned.lockCutHipAngle ?? 158, baseline.hipAngle - 8) : (tuned.lockCutHipAngle ?? 158));

  if (pattern === "march" || pattern === "halo") {
    const tall = tuned.torsoFromHorizontalMin ?? 75;
    const levelCut = tuned.shoulderLevelFailAbove ?? 0.08;
    checks.lockout = pose.torsoFromHorizontal > tall ? "pass" : "pending";
    checks.depth = "pending";
    checks.level = pose.shoulderLevel > levelCut ? "fail" : "pass";
  } else if (pattern !== "timed") {
    if (angle <= depthCut || ctx.reachedDepth) checks.depth = "pass";
    else if (ctx.phase === "up") checks.depth = "fail";
    else checks.depth = "pending";
    checks.lockout = angle >= lockCut ? "pass" : "pending";
  }

  const kneeFloor = tuned.kneeAngleMinAllowed ?? (pattern === "hinge" ? 118 : 124);
  const kneeForwardCut = tuned.kneeForwardFailAbove ?? 0.48;
  const kneeCaveCut = 0.095;
  const ankleCave = Number(pose.kneeCave) || 0;
  const heelCave = Number.isFinite(pose.footCave) ? pose.footCave : ankleCave;
  // Planted heels/toes confirm stance. Small ankle jitter alone must not invent a cave.
  const kneeCave = pose.footPlanted ? Math.min(ankleCave, heelCave) : ankleCave;
  const kneeBad =
    ((pattern === "squat" || pattern === "lunge") && (pose.kneeForward > kneeForwardCut || kneeCave > kneeCaveCut)) ||
    ((pattern === "swing" || pattern === "hinge") && (kneeCave > kneeCaveCut || pose.kneeAngle < kneeFloor));
  if (kneeBad) checks.knees = "fail";

  if (pattern === "row" && checks.depth === "pass" && Number.isFinite(pose.wristHeight) && pose.wristHeight > 0.62 && Number.isFinite(pose.wristAlign) && pose.wristAlign > 0.05) {
    checks.depth = "fail";
  }

  if (pattern === "march" || pattern === "halo" || pattern === "plank" || pattern === "row" || pattern === "pushup" || pattern === "curl" || pattern === "kickback" || pattern === "pullover" || pattern === "trident" || pattern === "twist" || pattern === "chop" || pattern === "legraise" || pattern === "press" || pattern === "floorPress" || pattern === "cleanPress" || pattern === "getup") {
    checks.knees = "pass";
  }

  if (pattern === "pushup" || pattern === "plank") {
    if ((pose.torsoFromHorizontal || 0) > 38) checks.spine = "fail";
  }
  if (pattern === "curl" || pattern === "pullover" || pattern === "trident") {
    if ((pose.torsoFromHorizontal || 0) < 62) checks.spine = "fail";
  }
  if (pattern === "thruster" && ctx.phase === "up" && Number.isFinite(pose.wristHeight) && pose.wristHeight > 0.95 && (pose.spineAngle || 180) < 150) {
    checks.spine = "fail";
  }
  if (pattern === "press") {
    const leftH = Number.isFinite(pose.wristHeightLeft) ? pose.wristHeightLeft : pose.wristHeight;
    const rightH = Number.isFinite(pose.wristHeightRight) ? pose.wristHeightRight : pose.wristHeight;
    const bothHigh = Number.isFinite(leftH) && Number.isFinite(rightH) && leftH > 1.05 && rightH > 1.05;
    const leanBack = (pose.spineAngle || 180) < 150 || (Number.isFinite(pose.torsoFromHorizontal) && pose.torsoFromHorizontal > 98);
    checks.depth = ((Number.isFinite(leftH) && Number.isFinite(rightH) && leftH < 0.78 && rightH < 0.78) || ctx.reachedDepth) ? "pass" : "pending";
    checks.lockout = bothHigh ? "pass" : "pending";
    checks.spine = ((ctx.phase === "lock" || ctx.phase === "up") && bothHigh && leanBack) ? "fail" : "pass";
  }
  if (pattern === "floorPress") {
    const elbow = Number.isFinite(pose.elbowAngleWorking) ? pose.elbowAngleWorking : pose.elbowAngle;
    checks.depth = (elbow <= 110 || ctx.reachedDepth) ? "pass" : "pending";
    checks.lockout = elbow >= 150 ? "pass" : "pending";
    checks.spine = (pose.torsoFromHorizontal || 0) > 42 ? "fail" : "pass";
  }
  if (pattern === "cleanPress") {
    const height = Number(pose.wristHeight) || 0;
    checks.depth = (height >= 0.42 && height <= 0.88) || ctx.reachedDepth ? "pass" : "pending";
    checks.lockout = height > 1.02 ? "pass" : "pending";
    if ((ctx.phase === "lock" || ctx.phase === "up") && height > 1.02 && (pose.spineAngle || 180) < 150) checks.spine = "fail";
  }
  if (pattern === "getup") {
    const height = Number(pose.wristHeight) || 0;
    const tall = (pose.torsoFromHorizontal || 0) > 68;
    checks.lockout = height > 0.85 ? "pass" : "pending";
    checks.depth = tall || ctx.reachedDepth ? "pass" : "pending";
    if (height < 0.55 && (pose.torsoFromHorizontal || 0) > 40) checks.spine = "fail";
  }
  if (!inWorkingPhase && pattern !== "thruster") {
    checks.spine = "pass";
  }
  if (pattern === "kickback" && (pose.hipAngle || 180) > 145) {
    checks.depth = ctx.reachedDepth ? checks.depth : "pending";
  }
  if (pattern === "twist") {
    checks.depth = Math.abs(pose.twistAngle || 0) > 0.08 ? "pass" : "pending";
    checks.lockout = Math.abs(pose.twistAngle || 0) < 0.04 ? "pass" : "pending";
    checks.level = Math.abs(pose.twistAngle || 0) > 0.28 ? "fail" : "pass";
  }
  if (pattern === "chop") {
    checks.depth = (pose.wristHeight || 0) < 0.35 ? "pass" : "pending";
    checks.lockout = (pose.wristHeight || 0) > 0.7 ? "pass" : "pending";
  }
  const spineWeight = clamp((jointConfidence(pose, "spine") - 0.22) / 0.5, 0, 1);
  const kneeWeight = clamp((jointConfidence(pose, "knees") - 0.28) / 0.5, 0, 1);
  const levelWeight = clamp((jointConfidence(pose, "level") - 0.22) / 0.5, 0, 1);
  if (lowConfidence(pose, "spine") || spineWeight < 0.42) checks.spine = "pending";
  if (lowConfidence(pose, "knees", 0.55) || kneeWeight < 0.48) checks.knees = "pending";
  if (lowConfidence(pose, "level") || levelWeight < 0.42) checks.level = "pending";
  if (lowConfidence(pose, pattern === "squat" || pattern === "lunge" ? "knees" : pattern === "row" || pattern === "plank" || pattern === "floorPress" ? "elbow" : "hip")) {
    if (checks.depth === "fail") checks.depth = "pending";
  }

  let primary = null;
  if (checks.spine === "fail") primary = "spine";
  else if (checks.knees === "fail") primary = "knees";
  else if (checks.level === "fail") primary = "level";
  else if (checks.depth === "fail") primary = "depth";

  return { ...checks, primary, angle, torso: Math.round(pose.torsoFromHorizontal || 0) };
}

export function createFaultTracker({ persistMs = 900, persistFrames = 12, kneesPersistMs = 1100, kneesPersistFrames = 14, spinePersistMs = 1500, spinePersistFrames = 18, refireMs = 20000 } = {}) {
  let badFrames = 0;
  let since = null;
  let primary = null;
  let tone = "good";
  let lastFiredAt = 0;
  return {
    reset() {
      badFrames = 0;
      since = null;
      primary = null;
      tone = "good";
      lastFiredAt = 0;
    },
    update(fault, now) {
      if (fault) {
        if (since == null) since = now;
        badFrames += 1;
        const knees = fault === "knees";
        const spine = fault === "spine";
        const needMs = knees ? kneesPersistMs : spine ? spinePersistMs : persistMs;
        const needFrames = knees ? kneesPersistFrames : spine ? spinePersistFrames : persistFrames;
        const held = since != null && now - since >= needMs;
        const ready = (knees || spine) ? (held && badFrames >= needFrames) : (badFrames >= persistFrames || held);
        if (ready) {
          const first = tone !== "bad" || primary !== fault;
          const persisted = tone === "bad" && lastFiredAt && now - lastFiredAt >= refireMs;
          const fired = first || persisted;
          if (fired) lastFiredAt = now;
          tone = "bad";
          primary = fault;
          return { tone, primary, badFrames, fired, since };
        }
        return { tone: "good", primary: null, badFrames, fired: false, since };
      }
      badFrames = 0;
      since = null;
      primary = null;
      tone = "good";
      return { tone, primary, badFrames, fired: false, since };
    },
    snapshot() {
      return { tone, primary, badFrames, since };
    },
  };
}

export function createRepCounter(pattern, exerciseId) {
  const tempoId = tempoExerciseId(pattern, exerciseId);
  let phase = "top";
  let reps = 0;
  let cleanReps = 0;
  let streak = 0;
  let bestStreak = 0;
  let dirty = false;
  let reachedDepth = false;
  let lastCountAt = -1e12;
  let kneeLift = false;
  let haloPrev = null;
  let haloAccum = 0;
  let haloPeak = 0;
  let haloQuads = new Set();
  let haloSide = null;
  let crossArmed = false;
  let swingLocked = false;
  let lockedAt = 0;
  let wristPeak = 0;
  let swingEligible = false;
  let repStartMs = null;
  let lastRepMs = null;
  let tempo = null;
  let tempoCue = false;
  let lastClean = false;
  let rushedStreak = 0;

  function snapshot(extra) {
    return {
      reps,
      cleanReps,
      streak,
      bestStreak,
      phase,
      reachedDepth,
      tempo,
      lastRepMs,
      tempoCue,
      lastClean,
      ...extra,
    };
  }

  function note(clean) {
    reps += 1;
    lastClean = !!clean;
    if (clean) {
      cleanReps += 1;
      streak += 1;
      bestStreak = Math.max(bestStreak, streak);
    } else {
      streak = 0;
    }
  }

  function clockNow(now) {
    if (Number.isFinite(now)) return now;
    if (typeof performance !== "undefined" && typeof performance.now === "function") return performance.now();
    return Date.now();
  }

  function markRepStart(now) {
    if (repStartMs == null) repStartMs = now;
  }

  function clearRepClock() {
    repStartMs = null;
  }

  function finishTempo(now, hadSafetyFault) {
    tempoCue = false;
    if (repStartMs != null && Number.isFinite(now)) {
      lastRepMs = Math.max(0, now - repStartMs);
      tempo = classifyTempo(lastRepMs, tempoId);
      if (tempo === "too_fast") rushedStreak += 1;
      else rushedStreak = 0;
      const rushedSustained = tempo === "too_fast" && rushedStreak >= 2;
      tempoCue = !hadSafetyFault && (rushedSustained || tempo === "too_slow");
    }
    repStartMs = null;
  }

  function update(pose, now) {
    const t = clockNow(now);
    const faults = assessForm(pose, pattern, { phase, reachedDepth, exerciseId });
    if (faults.primary) dirty = true;
    let counted = false;
    let clean = false;
    tempoCue = false;
    if (!pose.inFrame) {
      clearRepClock();
      return snapshot({ counted, clean, faults });
    }

    if (pattern === "halo") {
      const leftVis = Number.isFinite(pose.haloWristVisLeft) ? pose.haloWristVisLeft : (Number.isFinite(pose.haloWristVis) ? pose.haloWristVis : 1);
      const rightVis = Number.isFinite(pose.haloWristVisRight) ? pose.haloWristVisRight : leftVis;
      if (!haloSide) haloSide = leftVis >= rightVis ? "left" : "right";
      if (haloSide === "left" && leftVis < 0.2 && rightVis >= 0.28) haloSide = "right";
      if (haloSide === "right" && rightVis < 0.2 && leftVis >= 0.28) haloSide = "left";
      const wristVis = haloSide === "right" ? rightVis : leftVis;
      const ang = haloSide === "right" && Number.isFinite(pose.haloAngleRight)
        ? pose.haloAngleRight
        : (haloSide === "left" && Number.isFinite(pose.haloAngleLeft) ? pose.haloAngleLeft : (Number.isFinite(pose.haloAngle) ? pose.haloAngle : 0));
      const height = Number.isFinite(pose.haloWristHeight) ? pose.haloWristHeight : (Number(pose.wristHeight) || 0);
      haloPeak = Math.max(haloPeak, height, Number(pose.wristHeightLeft) || 0, Number(pose.wristHeightRight) || 0);
      if (wristVis >= 0.2) {
        if (haloPrev == null) haloPrev = ang;
        else {
          const d = Math.atan2(Math.sin(ang - haloPrev), Math.cos(ang - haloPrev));
          if (Math.abs(d) <= 1.2) {
            haloAccum += d;
            haloPrev = ang;
            haloQuads.add(Math.floor(((ang + Math.PI) / (Math.PI / 2))) % 4);
          } else {
            haloPrev = ang;
          }
        }
        if (Math.abs(haloAccum) > 0.28 || haloQuads.size >= 2) markRepStart(t);
      }
      const haloTune = thresholdBag(pattern, exerciseId);
      const haloNeed = Math.min(haloTune.haloAccumRadToCount ?? 4.4, 4.6);
      const haloWrist = Math.min(haloTune.wristHeightMin ?? 0.5, 0.55);
      const circled = Math.abs(haloAccum) > haloNeed || (haloQuads.size >= 4 && Math.abs(haloAccum) > 3.3);
      if (circled && t - lastCountAt >= 500 && haloPeak > haloWrist) {
        const hadSafetyFault = dirty || faults.spine === "fail";
        clean = !hadSafetyFault;
        note(clean);
        counted = true;
        lastCountAt = t;
        haloAccum = 0;
        haloPrev = ang;
        haloPeak = 0;
        haloQuads = new Set();
        haloSide = null;
        finishTempo(t, hadSafetyFault);
        dirty = false;
      }
      return snapshot({ counted, clean, faults });
    }

    if (pattern === "march") {
      const tuned = thresholdBag(pattern, exerciseId);
      const liftBelow = tuned.kneeLiftDetectBelow ?? 150;
      const downAbove = tuned.kneeDownCountAbove ?? 165;
      const lifted = Number.isFinite(pose.kneeAngleLift) ? pose.kneeAngleLift : pose.kneeAngle;
      if (!kneeLift && lifted < liftBelow) {
        kneeLift = true;
        markRepStart(t);
      }
      if (kneeLift && lifted > downAbove && t - lastCountAt >= 350) {
        const hadSafetyFault = dirty || faults.spine === "fail" || faults.level === "fail";
        kneeLift = false;
        clean = !hadSafetyFault;
        note(clean);
        counted = true;
        lastCountAt = t;
        finishTempo(t, hadSafetyFault);
        dirty = false;
      }
      return snapshot({ counted, clean, faults });
    }

    if (pattern === "plank") {
      const tuned = thresholdBag(pattern, exerciseId);
      const pullBelow = tuned.pullDetectElbowBelow ?? 145;
      const resetAbove = tuned.resetCountElbowAbove ?? 165;
      const elbow = Number.isFinite(pose.elbowAngleWorking) ? pose.elbowAngleWorking : pose.elbowAngle;
      if (elbow < pullBelow) {
        crossArmed = true;
        markRepStart(t);
      }
      if (crossArmed && elbow > resetAbove && t - lastCountAt >= 450) {
        const hadSafetyFault = dirty || faults.spine === "fail";
        crossArmed = false;
        clean = !hadSafetyFault;
        note(clean);
        counted = true;
        lastCountAt = t;
        finishTempo(t, hadSafetyFault);
        dirty = false;
      }
      return snapshot({ counted, clean, faults });
    }

    if (pattern === "kickback" || pattern === "trident") {
      const elbow = Number.isFinite(pose.elbowAngleWorking) ? pose.elbowAngleWorking : pose.elbowAngle;
      if (elbow < 110) {
        crossArmed = true;
        markRepStart(t);
      }
      if (crossArmed && elbow > 150 && t - lastCountAt >= 400) {
        const hadSafetyFault = dirty || faults.spine === "fail";
        crossArmed = false;
        clean = !hadSafetyFault;
        note(clean);
        counted = true;
        lastCountAt = t;
        finishTempo(t, hadSafetyFault);
        dirty = false;
      }
      return snapshot({ counted, clean, faults });
    }

    if (pattern === "twist") {
      const twist = Number(pose.twistAngle) || 0;
      if (Math.abs(twist) > 0.08) {
        crossArmed = true;
        markRepStart(t);
      }
      if (crossArmed && Math.abs(twist) < 0.035 && t - lastCountAt >= 350) {
        const hadSafetyFault = dirty || faults.spine === "fail" || faults.level === "fail";
        crossArmed = false;
        clean = !hadSafetyFault;
        note(clean);
        counted = true;
        lastCountAt = t;
        finishTempo(t, hadSafetyFault);
        dirty = false;
      }
      return snapshot({ counted, clean, faults });
    }

    if (pattern === "chop") {
      const height = Number(pose.wristHeight) || 0;
      if (height > 0.7) {
        crossArmed = true;
        markRepStart(t);
      }
      if (crossArmed && height < 0.35 && t - lastCountAt >= 400) {
        const hadSafetyFault = dirty || faults.spine === "fail";
        crossArmed = false;
        clean = !hadSafetyFault;
        note(clean);
        counted = true;
        lastCountAt = t;
        finishTempo(t, hadSafetyFault);
        dirty = false;
      }
      return snapshot({ counted, clean, faults });
    }

    if (pattern === "thruster") {
      const knee = pose.kneeAngle;
      if (phase === "top" && knee < 140) {
        phase = "down";
        markRepStart(t);
      }
      if ((phase === "down" || phase === "top") && knee <= 110) {
        phase = "bottom";
        reachedDepth = true;
        markRepStart(t);
      }
      if (phase === "bottom" && knee > 122) phase = "up";
      if (phase === "up" && knee >= 158 && (pose.wristHeight || 0) >= 0.85 && t - lastCountAt >= 450) {
        const hadSafetyFault = dirty || !reachedDepth || faults.spine === "fail";
        clean = !dirty && reachedDepth && faults.spine !== "fail";
        note(clean);
        counted = true;
        lastCountAt = t;
        phase = "top";
        finishTempo(t, hadSafetyFault);
        dirty = false;
        reachedDepth = false;
      }
      return snapshot({ counted, clean, faults });
    }

    if (pattern === "lunge") {
      const knee = pose.kneeAngle;
      if (phase === "top" && knee < 140) {
        phase = "down";
        markRepStart(t);
      }
      if ((phase === "down" || phase === "top") && knee <= 128) {
        phase = "bottom";
        reachedDepth = true;
        markRepStart(t);
      }
      if (phase === "bottom" && knee > 130) phase = "up";
      if (phase === "up" && knee >= 158 && t - lastCountAt >= 450) {
        const hadSafetyFault = dirty || !reachedDepth || faults.spine === "fail" || faults.knees === "fail";
        clean = !dirty && reachedDepth && faults.spine !== "fail" && faults.knees !== "fail";
        note(clean);
        counted = true;
        lastCountAt = t;
        phase = "top";
        finishTempo(t, hadSafetyFault);
        dirty = false;
        reachedDepth = false;
      }
      return snapshot({ counted, clean, faults });
    }

    if (pattern === "floorPress") {
      const elbow = Number.isFinite(pose.elbowAngleWorking) ? pose.elbowAngleWorking : pose.elbowAngle;
      if ((phase === "top" || phase === "rack") && elbow < 140) {
        phase = "down";
        markRepStart(t);
      }
      if ((phase === "down" || phase === "top") && elbow <= 110) {
        phase = "bottom";
        reachedDepth = true;
        markRepStart(t);
      }
      if (phase === "bottom" && elbow > 122) phase = "up";
      if ((phase === "up" || phase === "bottom") && elbow >= 150 && reachedDepth && t - lastCountAt >= 450) {
        const hadSafetyFault = dirty || !reachedDepth || faults.spine === "fail";
        clean = !dirty && reachedDepth && faults.spine !== "fail";
        note(clean);
        counted = true;
        lastCountAt = t;
        phase = "top";
        finishTempo(t, hadSafetyFault);
        dirty = false;
        reachedDepth = false;
      }
      return snapshot({ counted, clean, faults });
    }

    if (pattern === "cleanPress") {
      const height = Number(pose.wristHeight) || 0;
      const hip = Number(pose.hipAngle) || 180;
      if ((phase === "top" || phase === "hang") && (hip < 145 || height > 0.28)) {
        phase = "clean";
        markRepStart(t);
      }
      if ((phase === "clean" || phase === "top") && height >= 0.42 && height <= 0.92) {
        phase = "rack";
        reachedDepth = true;
        markRepStart(t);
      }
      if ((phase === "rack" || phase === "clean") && height > 1.02) {
        phase = "lock";
        markRepStart(t);
      }
      if (phase === "lock" && height < 0.95) phase = "down";
      if ((phase === "lock" || phase === "down") && height <= 0.88 && reachedDepth && t - lastCountAt >= 500) {
        const hadSafetyFault = dirty || !reachedDepth || faults.spine === "fail";
        clean = !dirty && reachedDepth && faults.spine !== "fail";
        note(clean);
        counted = true;
        lastCountAt = t;
        phase = "top";
        finishTempo(t, hadSafetyFault);
        dirty = false;
        reachedDepth = false;
      }
      return snapshot({ counted, clean, faults });
    }

    if (pattern === "getup") {
      const tall = (pose.torsoFromHorizontal || 0) > 68;
      const lying = (pose.torsoFromHorizontal || 0) < 32;
      const armUp = (Number(pose.wristHeight) || 0) > 0.82;
      if ((phase === "top" || phase === "lie") && !lying && armUp) {
        phase = "rise";
        markRepStart(t);
      }
      if ((phase === "rise" || phase === "top") && tall && armUp) {
        phase = "stand";
        reachedDepth = true;
        markRepStart(t);
      }
      if (phase === "stand" && !tall) phase = "down";
      if ((phase === "stand" || phase === "down") && lying && reachedDepth && t - lastCountAt >= 700) {
        const hadSafetyFault = dirty || !reachedDepth || faults.lockout === "fail";
        clean = !dirty && reachedDepth;
        note(clean);
        counted = true;
        lastCountAt = t;
        phase = "top";
        finishTempo(t, hadSafetyFault);
        dirty = false;
        reachedDepth = false;
      }
      return snapshot({ counted, clean, faults });
    }

    if (pattern === "press") {
      const leftH = Number.isFinite(pose.wristHeightLeft) ? pose.wristHeightLeft : (Number(pose.wristHeight) || 0);
      const rightH = Number.isFinite(pose.wristHeightRight) ? pose.wristHeightRight : (Number(pose.wristHeight) || 0);
      const leftElbow = Number.isFinite(pose.elbowAngleLeft) ? pose.elbowAngleLeft : (Number.isFinite(pose.elbowAngleWorking) ? pose.elbowAngleWorking : pose.elbowAngle);
      const rightElbow = Number.isFinite(pose.elbowAngleRight) ? pose.elbowAngleRight : (Number.isFinite(pose.elbowAngleWorking) ? pose.elbowAngleWorking : pose.elbowAngle);
      const bothRack = leftH < 0.78 && rightH < 0.78;
      const bothLock = leftH > 1.05 && rightH > 1.05 && leftElbow > 150 && rightElbow > 150;
      if ((phase === "top" || phase === "rack") && !bothRack && (leftH > 0.78 || rightH > 0.78)) {
        phase = "up";
        markRepStart(t);
      }
      if ((phase === "up" || phase === "top") && bothLock) {
        phase = "lock";
        reachedDepth = true;
        markRepStart(t);
      }
      if (phase === "lock" && !bothLock && !bothRack) phase = "down";
      if ((phase === "lock" || phase === "down" || phase === "up") && bothRack && reachedDepth && t - lastCountAt >= 450) {
        const hadSafetyFault = dirty || !reachedDepth || faults.spine === "fail";
        clean = !dirty && reachedDepth && faults.spine !== "fail";
        note(clean);
        counted = true;
        lastCountAt = t;
        phase = "top";
        finishTempo(t, hadSafetyFault);
        dirty = false;
        reachedDepth = false;
      } else if ((phase === "up" || phase === "down") && bothRack && !reachedDepth) {
        phase = "top";
        dirty = false;
        clearRepClock();
      }
      return snapshot({ counted, clean, faults });
    }

    const angle = (pattern === "row" || pattern === "pushup" || pattern === "curl" || pattern === "pullover" || pattern === "legraise") && Number.isFinite(pose.elbowAngleWorking) && pattern !== "legraise"
      ? pose.elbowAngleWorking
      : angleFor(pattern, pose);
    const tuned = thresholdBag(pattern, exerciseId);
    const baseline = pose.calibration || null;
    const depth = pattern === "squat" ? (tuned.depthCutKneeAngle ?? 110)
      : pattern === "row" ? (tuned.depthCutElbowAngle ?? 95)
      : pattern === "pushup" ? 110
      : pattern === "curl" || pattern === "pullover" ? 80
      : pattern === "legraise" ? 120
      : (tuned.depthCutHipAngle ?? 120);
    const lock = pattern === "row"
      ? Math.min(tuned.lockCutElbowAngle ?? 142, 142)
      : pattern === "pushup" || pattern === "curl" || pattern === "pullover"
      ? (tuned.lockCutElbowAngle ?? 150)
      : pattern === "squat"
        ? (baseline && Number.isFinite(baseline.kneeAngle) ? Math.min(tuned.lockCutKneeAngle ?? 158, baseline.kneeAngle - 8) : (tuned.lockCutKneeAngle ?? 158))
        : pattern === "legraise"
          ? 150
          : (baseline && Number.isFinite(baseline.hipAngle) ? Math.min(tuned.lockCutHipAngle ?? 158, baseline.hipAngle - 8) : (tuned.lockCutHipAngle ?? 158));

    if (phase === "top" && angle < depth + 30) {
      phase = "down";
      markRepStart(t);
    }
    if ((phase === "down" || phase === "top") && angle <= depth) {
      phase = "bottom";
      reachedDepth = true;
      markRepStart(t);
    }
    if (phase === "bottom" && angle > depth + 12) phase = "up";
    if (phase === "up" && angle >= lock) {
      if (pattern === "swing") {
        if (!swingLocked) {
          swingLocked = true;
          lockedAt = t;
          wristPeak = Number(pose.wristHeight) || 0;
          swingEligible = !dirty && reachedDepth;
        }
      } else if (t - lastCountAt >= 450) {
        const hadSafetyFault = dirty || !reachedDepth;
        clean = !dirty && reachedDepth;
        note(clean);
        counted = true;
        lastCountAt = t;
        phase = "top";
        finishTempo(t, hadSafetyFault);
        dirty = false;
        reachedDepth = false;
      } else {
        phase = "top";
        dirty = false;
        reachedDepth = false;
        clearRepClock();
      }
    } else if ((phase === "down" || phase === "up") && angle >= lock && !reachedDepth) {
      phase = "top";
      dirty = false;
      clearRepClock();
    }
    if (pattern === "swing" && swingLocked) {
      wristPeak = Math.max(wristPeak, Number(pose.wristHeight) || 0);
      if (faults.primary) swingEligible = false;
      const wristMin = thresholdBag(pattern, exerciseId).swingCleanWristHeightMin ?? 0.45;
      const floated = wristPeak >= wristMin;
      const settled = angle < lock - 12 || t - lockedAt >= 900;
      if ((floated || settled) && t - lastCountAt >= 450) {
        const hadSafetyFault = dirty || !swingEligible;
        clean = swingEligible && floated && !dirty;
        note(clean);
        counted = true;
        lastCountAt = t;
        phase = "top";
        finishTempo(t, hadSafetyFault);
        dirty = false;
        reachedDepth = false;
        swingLocked = false;
      }
    }
    return snapshot({ counted, clean, faults });
  }

  function prime(partial = {}) {
    if (partial.reps != null) reps = partial.reps;
    if (partial.phase) phase = partial.phase;
    if (partial.reachedDepth != null) reachedDepth = partial.reachedDepth;
    dirty = false;
    clearRepClock();
  }

  function hold() {
    clearRepClock();
    haloPrev = null;
  }

  function reset() {
    phase = "top";
    reps = 0;
    cleanReps = 0;
    streak = 0;
    bestStreak = 0;
    dirty = false;
    reachedDepth = false;
    lastCountAt = -1e12;
    kneeLift = false;
    haloPrev = null;
    haloAccum = 0;
    haloPeak = 0;
    haloQuads = new Set();
    haloSide = null;
    crossArmed = false;
    swingLocked = false;
    lockedAt = 0;
    wristPeak = 0;
    swingEligible = false;
    lastRepMs = null;
    tempo = null;
    tempoCue = false;
    rushedStreak = 0;
    lastClean = false;
    clearRepClock();
  }

  return { update, prime, reset, hold, snapshot: () => snapshot({ counted: false, clean: false, faults: null, tempoCue: false }) };
}

function wrapAngle(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

function ease(t) {
  return t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
}

function wave(u, top, bottom) {
  if (u < 0.45) return lerp(top, bottom, ease(u / 0.45));
  if (u < 0.55) return bottom;
  if (u < 0.92) return lerp(bottom, top, ease((u - 0.55) / 0.37));
  return top;
}

const DEMO_REP_MS = {
  swing: 1780,
  deadlift: 3180,
  squat: 2920,
  row: 2360,
  march: 2100,
  halo: 2860,
  plank: 3280,
};

function athleticU(u, exerciseId) {
  const t = clamp(u, 0, 1);
  if (exerciseId === "swing") {
    if (t < 0.4) return 0.42 * ease(t / 0.4);
    if (t < 0.58) return 0.42 + 0.36 * ((t - 0.4) / 0.18);
    return 0.78 + 0.22 * ease((t - 0.58) / 0.42);
  }
  if (exerciseId === "deadlift" || exerciseId === "squat" || exerciseId === "hinge") {
    if (t < 0.5) return 0.62 * ease(t / 0.5);
    if (t < 0.62) return 0.62;
    return 0.62 + 0.38 * ease((t - 0.62) / 0.38);
  }
  if (exerciseId === "row" || exerciseId === "plank") {
    if (t < 0.38) return 0.44 * ease(t / 0.38);
    if (t < 0.5) return 0.44;
    return 0.44 + 0.56 * ease((t - 0.5) / 0.5);
  }
  if (exerciseId === "halo") return ease(t);
  return t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
}

function curvePose(tMs, options, curve) {
  const pattern = options.pattern || curve.pattern || "hinge";
  const exerciseId = options.exerciseId || PATTERN_EXERCISE[pattern] || "deadlift";
  const tempo = options.calm ? 1.12 : 1;
  const baseMs = DEMO_REP_MS[exerciseId] || Math.round((curve.repDurationSec || 2) * 1000);
  const repMs = options.repMs || Math.round(baseMs * tempo);
  const clock = (((tMs % repMs) + repMs) % repMs) / repMs;
  const u = athleticU(clock, exerciseId);
  const curves = curve.curves || {};
  const read = (name, fallback) => (curves[name] ? sampleSeries(curves[name], u) : fallback);
  let spine = read("spineAngle", 172);
  let midline = read("spineAngleMidline", spine);
  if (options.form === "bad") {
    spine = 128;
    midline = 128;
  }
  const kneeLift = read("kneeAngleLift", read("kneeAngle", 166));
  const pose = {
    inFrame: !options.out,
    hipAngle: read("hipAngle", 168),
    kneeAngle: pattern === "march" ? kneeLift : read("kneeAngle", 166),
    kneeAngleLift: kneeLift,
    elbowAngle: read("elbowAngleWorking", read("elbowAngle", 168)),
    elbowAngleWorking: read("elbowAngleWorking", read("elbowAngle", 168)),
    torsoFromHorizontal: read("torsoFromHorizontal", 80),
    spineAngle: spine,
    spineAngleMidline: midline,
    kneeCave: options.form === "cave" ? 0.1 : read("kneeCave", 0),
    kneeForward: options.form === "cave" ? 0.5 : read("kneeForward", 0.05),
    shoulderLevel: options.form === "lean" ? 0.12 : read("shoulderLevel", 0.01),
    wristHeight: read("wristHeight", 0.1),
    wristHeightLeft: read("wristHeight", 0.1),
    wristHeightRight: read("wristHeight", 0.1),
    haloWristHeight: read("wristHeight", 0.1),
    haloWristVis: 0.98,
    elbowAngleLeft: read("elbowAngleWorking", read("elbowAngle", 168)),
    elbowAngleRight: read("elbowAngleWorking", read("elbowAngle", 168)),
    handRaised: !!options.hand,
    visibility: options.out ? 0.08 : 0.98,
    phaseHint: read("phaseHint", 1),
    source: "demo",
    landmarks: null,
    haloAngle: wrapAngle(read("haloAngleAppUnwrapped", read("haloAngleMidUnwrapped", 0))),
    twistAngle: 0,
    demoJoints: options.pin ? null : textbookDemoJoints(exerciseId, options.demoU ?? u, { warmup: !!options.warmup, view: options.view, warmupMove: options.warmupMove }),
    demoBounds: null,
    exerciseId: options.exerciseId || exerciseId,
  };
  if (pose.demoJoints) pose.demoBounds = demoJointBounds(pose.demoJoints);
  if (options.pin) Object.assign(pose, options.pin);
  return pose;
}

export function demoPose(tMs, options = {}) {
  const curve = exerciseCurve(options);
  if (curve) return curvePose(tMs, options, curve);
  const pattern = options.pattern || "hinge";
  const repMs = options.repMs || 2000;
  const u = (((tMs % repMs) + repMs) % repMs) / repMs;
  let hip = 168;
  let knee = 166;
  let elbow = 168;
  let wristHeight = 0.1;
  let phaseHint = 1;
  if (pattern === "squat") {
    knee = wave(u, 168, 96);
    const depthness = clamp((168 - knee) / (168 - 96), 0, 1);
    hip = lerp(168, 115, depthness);
    phaseHint = 1 - depthness;
  } else if (pattern === "row") {
    elbow = wave(u, 168, 72);
    hip = 108;
    phaseHint = 1 - clamp((168 - elbow) / (168 - 72), 0, 1);
    wristHeight = 0.25;
  } else if (pattern === "plank") {
    elbow = wave(u, 168, 74);
    hip = 168;
    phaseHint = 0.5;
    wristHeight = 0.3;
  } else if (pattern === "march") {
    hip = 172;
    knee = 158 + Math.sin(tMs / 180) * 22;
    phaseHint = 1;
    wristHeight = 0.15;
  } else if (pattern === "halo") {
    hip = 172;
    phaseHint = 1;
    wristHeight = 0.95;
  } else if (pattern === "pushup") {
    elbow = wave(u, 168, 82);
    hip = 168;
    phaseHint = 0.5;
    wristHeight = 0.2;
  } else if (pattern === "curl" || pattern === "pullover") {
    elbow = wave(u, 168, 58);
    hip = 172;
    phaseHint = 1;
    wristHeight = pattern === "pullover" ? wave(u, 0.2, 1.05) : wave(u, 0.15, 0.7);
  } else if (pattern === "thruster") {
    knee = wave(u, 168, 96);
    const depthness = clamp((168 - knee) / (168 - 96), 0, 1);
    hip = lerp(168, 115, depthness);
    phaseHint = 1 - depthness;
    wristHeight = u > 0.55 ? lerp(0.35, 1.15, (u - 0.55) / 0.45) : 0.35;
  } else if (pattern === "press") {
    hip = 172;
    knee = 168;
    elbow = wave(u, 72, 168);
    phaseHint = 1;
    wristHeight = wave(u, 0.55, 1.18);
  } else if (pattern === "lunge") {
    knee = wave(u, 168, 96);
    const depthness = clamp((168 - knee) / (168 - 96), 0, 1);
    hip = lerp(168, 118, depthness);
    phaseHint = 1 - depthness;
    wristHeight = 0.42;
  } else if (pattern === "floorPress") {
    hip = 168;
    knee = 120;
    elbow = wave(u, 78, 168);
    phaseHint = 1;
    wristHeight = wave(u, 0.35, 1.12);
  } else if (pattern === "cleanPress") {
    hip = u < 0.22 ? lerp(168, 118, u / 0.22) : u < 0.38 ? lerp(118, 168, (u - 0.22) / 0.16) : 170;
    knee = 164;
    elbow = u < 0.38 ? 90 : u < 0.62 ? lerp(90, 168, (u - 0.38) / 0.24) : u < 0.82 ? lerp(168, 90, (u - 0.62) / 0.2) : 80;
    wristHeight = u < 0.22 ? lerp(0.12, 0.28, u / 0.22)
      : u < 0.4 ? lerp(0.28, 0.62, (u - 0.22) / 0.18)
        : u < 0.62 ? lerp(0.62, 1.16, (u - 0.4) / 0.22)
          : u < 0.82 ? lerp(1.16, 0.62, (u - 0.62) / 0.2)
            : lerp(0.62, 0.14, (u - 0.82) / 0.18);
    phaseHint = wristHeight;
  } else if (pattern === "getup") {
    hip = 168;
    knee = 140;
    elbow = 168;
    wristHeight = 1.12;
    phaseHint = u;
  } else if (pattern === "trident" || pattern === "kickback") {
    elbow = wave(u, 78, 168);
    hip = pattern === "kickback" ? 108 : 120;
    phaseHint = 1;
    wristHeight = wave(u, 0.35, 0.7);
  } else if (pattern === "twist") {
    hip = 130;
    phaseHint = 1;
    wristHeight = 0.45;
  } else if (pattern === "chop") {
    hip = 160;
    phaseHint = 1;
    wristHeight = wave(u, 0.95, 0.2);
  } else if (pattern === "legraise") {
    hip = wave(u, 168, 95);
    phaseHint = 1;
    wristHeight = 0.2;
  } else {
    hip = wave(u, 168, 92);
    const depthness = clamp((168 - hip) / (168 - 92), 0, 1);
    phaseHint = 1 - depthness;
    knee = 164;
    wristHeight = pattern === "swing" ? phaseHint : 0.08;
  }
  const torso = pattern === "march" || pattern === "halo" || pattern === "curl" || pattern === "pullover" || pattern === "trident" || pattern === "twist" || pattern === "chop" || pattern === "press" || pattern === "lunge"
    ? 88
    : pattern === "pushup" || pattern === "plank" || pattern === "floorPress"
      ? 12
      : pattern === "getup"
        ? wave(u, 14, 86)
        : lerp(88, 40, clamp((168 - hip) / 78, 0, 1));
  let spine = 172;
  if (options.form === "bad" && hip < 155 && pattern !== "march") spine = 128;
  if (options.form === "bad" && (pattern === "march" || pattern === "halo" || pattern === "pushup" || pattern === "curl" || pattern === "press" || pattern === "floorPress" || pattern === "cleanPress" || pattern === "getup" || pattern === "lunge")) spine = 130;
  const pose = {
    inFrame: !options.out,
    hipAngle: hip,
    kneeAngle: knee,
    elbowAngle: elbow,
    elbowAngleWorking: elbow,
    torsoFromHorizontal: torso,
    spineAngle: spine,
    spineAngleMidline: spine,
    kneeCave: options.form === "cave" ? 0.1 : 0,
    kneeForward: options.form === "cave" ? 0.5 : 0.05,
    shoulderLevel: options.form === "lean" ? 0.12 : 0.01,
    wristHeight,
    wristHeightLeft: wristHeight,
    wristHeightRight: wristHeight,
    haloWristHeight: wristHeight,
    haloWristVis: 0.98,
    elbowAngleLeft: elbow,
    elbowAngleRight: elbow,
    handRaised: !!options.hand,
    visibility: options.out ? 0.08 : 0.98,
    phaseHint,
    source: "demo",
    landmarks: null,
    haloAngle: pattern === "halo" ? (tMs / 700) * Math.PI * 2 : 0,
    twistAngle: pattern === "twist" ? Math.sin((tMs / 900) * Math.PI * 2) * 0.16 : 0,
    demoJoints: options.pin ? null : textbookDemoJoints(options.exerciseId || PATTERN_EXERCISE[pattern] || "deadlift", options.demoU ?? u, { warmup: !!options.warmup, view: options.view, warmupMove: options.warmupMove }),
    exerciseId: options.exerciseId || PATTERN_EXERCISE[pattern] || "deadlift",
  };
  if (pose.demoJoints) pose.demoBounds = demoJointBounds(pose.demoJoints);
  if (options.pin) Object.assign(pose, options.pin);
  return pose;
}

function landmarkScore(landmark) {
  return landmark ? (landmark.visibility ?? landmark.presence ?? 0) : 0;
}

function landmarkInView(landmark, min = 0.35) {
  if (!landmark || landmarkScore(landmark) < min) return false;
  const y = landmark.y;
  return Number.isFinite(y) && y >= -0.04 && y <= 1.04;
}

export function completeLowerBody(landmarks) {
  if (!landmarks || !landmarks.length) return landmarks;
  const out = landmarks.map((landmark) => (landmark ? { ...landmark } : landmark));
  const fillSide = (hipIndex, kneeIndex, ankleIndex, heelIndex, toeIndex) => {
    const hip = out[hipIndex];
    const knee = out[kneeIndex];
    const ankle = out[ankleIndex];
    if (!landmarkInView(hip, 0.3) || !landmarkInView(knee, 0.3)) return;
    const ankleOk = landmarkInView(ankle, 0.38) && ankle.y > knee.y - 0.02;
    if (ankleOk) return;
    const thighX = knee.x - hip.x;
    const thighY = knee.y - hip.y;
    const thighLen = Math.hypot(thighX, thighY) || 0.12;
    const shinLen = thighLen * 0.94;
    let dx = thighX / thighLen;
    let dy = thighY / thighLen;
    dx *= 0.28;
    dy = Math.max(0.62, dy * 0.28 + 0.78);
    const mag = Math.hypot(dx, dy) || 1;
    dx /= mag;
    dy /= mag;
    const ax = knee.x + dx * shinLen;
    const ay = knee.y + dy * shinLen;
    const z = Number.isFinite(knee.z) ? knee.z : 0;
    out[ankleIndex] = { x: ax, y: ay, z, visibility: 0.58, presence: 0.58, synthesized: true };
    out[heelIndex] = { x: ax - dx * shinLen * 0.06, y: ay + shinLen * 0.11, z, visibility: 0.52, presence: 0.52, synthesized: true };
    const toeDir = hip.x <= knee.x ? 1 : -1;
    out[toeIndex] = { x: ax + toeDir * shinLen * 0.28, y: ay + shinLen * 0.08, z, visibility: 0.52, presence: 0.52, synthesized: true };
  };
  fillSide(23, 25, 27, 29, 31);
  fillSide(24, 26, 28, 30, 32);
  return out;
}

function pairVisible(landmarks, leftIndex, rightIndex, cameraAngle, min) {
  const left = landmarkScore(landmarks[leftIndex]);
  const right = landmarkScore(landmarks[rightIndex]);
  if (cameraAngle === "side") return left > min || right > min;
  return left > min && right > min;
}

export function bodyCoverage(landmarks, cameraAngle = "side") {
  if (!landmarks || landmarks.length < 29) {
    return { head: false, shoulders: false, elbows: false, wrists: false, hips: false, knees: false, ankles: false, torso: false, full: false, inFrame: false };
  }
  const vis = (p) => landmarkScore(p);
  const side = cameraAngle === "front" ? "front" : "side";
  const min = 0.25;
  const head = vis(landmarks[0]) > 0.4 || vis(landmarks[7]) > 0.4 || vis(landmarks[8]) > 0.4;
  const shoulders = pairVisible(landmarks, 11, 12, side, min);
  const elbows = pairVisible(landmarks, 13, 14, side, min);
  const wrists = pairVisible(landmarks, 15, 16, side, min);
  const hips = pairVisible(landmarks, 23, 24, side, min);
  const knees = pairVisible(landmarks, 25, 26, side, min);
  const ankles = pairVisible(landmarks, 27, 28, side, min)
    && ((landmarkInView(landmarks[27], min) || landmarkInView(landmarks[28], min)));
  const torso = shoulders && hips;
  const full = head && shoulders && hips && knees;
  const inFrame = torso || (head && hips) || full;
  return { head, shoulders, elbows, wrists, hips, knees, ankles, torso, full, inFrame };
}

export function framingParts(landmarks, cameraAngle = "front") {
  const coverage = bodyCoverage(landmarks, cameraAngle);
  return {
    head: coverage.head,
    shoulders: coverage.shoulders,
    elbows: coverage.elbows,
    wrists: coverage.wrists,
    hips: coverage.hips,
    knees: coverage.knees,
    ankles: coverage.ankles,
    full: coverage.full,
  };
}

export function pickWorkingSide(landmarks, preferredSide = null, hysteresis = 0.16) {
  if (!landmarks || landmarks.length < 29) return preferredSide || "left";
  const vis = (i) => landmarkScore(landmarks[i]);
  const leftScore = vis(11) + vis(23) + vis(25);
  const rightScore = vis(12) + vis(24) + vis(26);
  if (preferredSide === "left" || preferredSide === "right") {
    const current = preferredSide === "left" ? leftScore : rightScore;
    const other = preferredSide === "left" ? rightScore : leftScore;
    if (other > current + hysteresis) return preferredSide === "left" ? "right" : "left";
    return preferredSide;
  }
  return leftScore >= rightScore ? "left" : "right";
}

export function uprightForHandRaise(pose) {
  if (!pose || !pose.inFrame) return false;
  const torso = pose.torsoFromHorizontal || 0;
  const hip = pose.hipAngle || 0;
  const knee = pose.kneeAngle || 0;
  return torso >= 68 && hip >= 148 && knee >= 145;
}

function wristIsRaised(wrist, shoulder, elbow, nose, ear) {
  const vis = (p) => (p ? (p.visibility ?? p.presence ?? 0) : 0);
  if (vis(wrist) < 0.45 || vis(shoulder) < 0.4 || vis(elbow) < 0.35) return false;
  const headY = vis(nose) > 0.35 ? nose.y : (vis(ear) > 0.35 ? ear.y : null);
  if (!Number.isFinite(headY) || !Number.isFinite(wrist.y) || !Number.isFinite(shoulder.y)) return false;
  const aboveShoulder = wrist.y < shoulder.y - 0.06;
  const aboveHead = wrist.y < headY - 0.01;
  return aboveShoulder && aboveHead;
}

function poseOptions(calibrationOrOptions, maybeOptions) {
  if (calibrationOrOptions && typeof calibrationOrOptions === "object" && (calibrationOrOptions.cameraAngle || calibrationOrOptions.preferredSide || calibrationOrOptions.activeSide || calibrationOrOptions.pattern || "calibration" in calibrationOrOptions || "handPrompt" in calibrationOrOptions)) {
    return {
      calibration: calibrationOrOptions.calibration || null,
      cameraAngle: calibrationOrOptions.cameraAngle === "front" ? "front" : "side",
      preferredSide: calibrationOrOptions.preferredSide || calibrationOrOptions.activeSide || null,
      activeSide: calibrationOrOptions.activeSide || null,
      pattern: calibrationOrOptions.pattern || null,
      exerciseId: calibrationOrOptions.exerciseId || null,
      handPrompt: calibrationOrOptions.handPrompt !== false,
    };
  }
  const extra = maybeOptions && typeof maybeOptions === "object" ? maybeOptions : {};
  return {
    calibration: calibrationOrOptions || extra.calibration || null,
    cameraAngle: extra.cameraAngle === "front" ? "front" : (extra.cameraAngle === "side" ? "side" : "side"),
    preferredSide: extra.preferredSide || extra.activeSide || null,
    activeSide: extra.activeSide || null,
    pattern: extra.pattern || null,
    exerciseId: extra.exerciseId || null,
    handPrompt: extra.handPrompt !== false,
  };
}

export function poseFromLandmarks(landmarks, calibration = null, options = {}) {
  const parsed = poseOptions(calibration, options);
  const cameraAngle = parsed.cameraAngle;
  const calibrationBaseline = parsed.calibration;
  if (!landmarks || landmarks.length < 29) {
    return demoPose(0, { out: true, pin: { inFrame: false, visibility: 0, source: "camera", cameraAngle } });
  }
  landmarks = completeLowerBody(landmarks);
  const g = (i) => landmarks[i] || { x: 0, y: 0, visibility: 0 };
  const vis = (p) => p.visibility ?? p.presence ?? 0;
  const lockedSide = parsed.activeSide === "left" || parsed.activeSide === "right" ? parsed.activeSide : null;
  const side = lockedSide || pickWorkingSide(landmarks, parsed.preferredSide);
  const shoulder = side === "left" ? g(11) : g(12);
  const elbow = side === "left" ? g(13) : g(14);
  const wrist = side === "left" ? g(15) : g(16);
  const hip = side === "left" ? g(23) : g(24);
  const knee = side === "left" ? g(25) : g(26);
  const ankle = side === "left" ? g(27) : g(28);
  const ear = side === "left" ? g(7) : g(8);
  const nose = g(0);
  const lShoulder = g(11);
  const rShoulder = g(12);
  const lHip = g(23);
  const rHip = g(24);
  const lKnee = g(25);
  const rKnee = g(26);
  const lAnkle = g(27);
  const rAnkle = g(28);
  const hipAngle = jointAngle(shoulder, hip, knee);
  const kneeAngle = jointAngle(hip, knee, ankle);
  const kneeLeft = jointAngle(lHip, lKnee, lAnkle);
  const kneeRight = jointAngle(rHip, rKnee, rAnkle);
  const kneeAngleLift = cameraAngle === "side"
    ? kneeAngle
    : Math.min(kneeLeft, kneeRight);
  const elbowAngle = jointAngle(shoulder, elbow, wrist);
  const elbowLeft = jointAngle(lShoulder, g(13), g(15));
  const elbowRight = jointAngle(rShoulder, g(14), g(16));
  const pullPattern = parsed.pattern === "row" || parsed.pattern === "plank" || parsed.pattern === "pushup" || parsed.exerciseId === "row" || parsed.exerciseId === "twoHandRow" || parsed.exerciseId === "plank" || parsed.exerciseId === "pushup";
  const elbowAngleWorking = pullPattern
    ? Math.min(elbowLeft, elbowRight)
    : (cameraAngle === "side" ? elbowAngle : Math.min(elbowLeft, elbowRight));
  const spineAngle = jointAngle(ear, shoulder, hip);
  const midPoint = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const spineAngleMidline = cameraAngle === "side"
    ? spineAngle
    : jointAngle(midPoint(g(7), g(8)), midPoint(lShoulder, rShoulder), midPoint(lHip, rHip));
  const torsoFromHorizontal = torsoAngle(shoulder, hip);
  const centerX = (lHip.x + rHip.x) / 2;
  const ankleReady = (point) => !!(point && !point.synthesized && vis(point) >= 0.55);
  const leftAnkleReady = ankleReady(lAnkle) && vis(lKnee) >= 0.55 && vis(lHip) >= 0.55;
  const rightAnkleReady = ankleReady(rAnkle) && vis(rKnee) >= 0.55 && vis(rHip) >= 0.55;
  const leftGap = leftAnkleReady ? Math.abs(lAnkle.x - centerX) - Math.abs(lKnee.x - centerX) : 0;
  const rightGap = rightAnkleReady ? Math.abs(rAnkle.x - centerX) - Math.abs(rKnee.x - centerX) : 0;
  const kneeCave = cameraAngle === "side"
    ? (side === "left" ? leftGap : rightGap)
    : Math.max(leftGap, rightGap);
  const face = nose.x >= (lShoulder.x + rShoulder.x) / 2 ? 1 : -1;
  const shin = Math.hypot(knee.x - ankle.x, knee.y - ankle.y) || 1;
  const workingAnkleReady = side === "left" ? leftAnkleReady : rightAnkleReady;
  const lHeel = g(29);
  const rHeel = g(30);
  const lToe = g(31);
  const rToe = g(32);
  const heelReady = (point) => !!(point && !point.synthesized && vis(point) >= 0.5);
  const leftFoot = heelReady(lHeel) ? lHeel : lAnkle;
  const rightFoot = heelReady(rHeel) ? rHeel : rAnkle;
  const leftFootReady = leftAnkleReady && (heelReady(lHeel) || vis(lToe) >= 0.45);
  const rightFootReady = rightAnkleReady && (heelReady(rHeel) || vis(rToe) >= 0.45);
  const leftFootGap = leftFootReady ? Math.abs(leftFoot.x - centerX) - Math.abs(lKnee.x - centerX) : 0;
  const rightFootGap = rightFootReady ? Math.abs(rightFoot.x - centerX) - Math.abs(rKnee.x - centerX) : 0;
  const footCave = cameraAngle === "side"
    ? (side === "left" ? leftFootGap : rightFootGap)
    : Math.max(leftFootGap, rightFootGap);
  const workingFoot = side === "left" ? leftFoot : rightFoot;
  const workingToe = side === "left" ? lToe : rToe;
  const workingHeel = side === "left" ? lHeel : rHeel;
  const footLen = Math.hypot((workingToe.x || workingFoot.x) - workingFoot.x, (workingToe.y || workingFoot.y) - workingFoot.y) || shin;
  const kneeForward = workingAnkleReady ? ((knee.x - workingFoot.x) * face) / shin : 0.05;
  const heelToeReady = heelReady(workingHeel) && vis(workingToe) >= 0.45 && !workingToe.synthesized;
  const footPlant = heelToeReady
    ? clamp(1 - Math.abs(workingToe.y - workingHeel.y) / Math.max(0.035, footLen), 0, 1)
    : 0.5;
  const footPlanted = !!(heelToeReady && footPlant >= 0.42 && workingAnkleReady);
  const shoulderLevel = Math.abs(lShoulder.y - rShoulder.y);
  const shoulderMid = midPoint(lShoulder, rShoulder);
  const hipMid = midPoint(lHip, rHip);
  const earMid = midPoint(g(7), g(8));
  const headPoint = vis(nose) > 0.35 ? nose : earMid;
  const neckLen = Math.hypot(headPoint.x - shoulderMid.x, headPoint.y - shoulderMid.y) || 0.12;
  const neckOffset = cameraAngle === "front"
    ? Math.abs(headPoint.x - shoulderMid.x) / neckLen
    : Math.abs(headPoint.x - shoulder.x) / neckLen;
  const headAlign = jointAngle(headPoint, shoulderMid, hipMid);
  const index = side === "left" ? g(19) : g(20);
  const thumb = side === "left" ? g(21) : g(22);
  const handSpan = vis(index) >= 0.4 && vis(thumb) >= 0.4
    ? Math.hypot(index.x - thumb.x, index.y - thumb.y)
    : Math.hypot(wrist.x - elbow.x, wrist.y - elbow.y) * 0.28;
  const wristAlign = vis(index) >= 0.4
    ? Math.abs((index.x - wrist.x) * (elbow.y - wrist.y) - (index.y - wrist.y) * (elbow.x - wrist.x))
    : 0;
  const wristHeight = clamp((hip.y - wrist.y) / (Math.abs(shoulder.y - hip.y) || 0.2), 0, 1.4);
  const leftWrist = g(15);
  const rightWrist = g(16);
  const wristHeightLeft = clamp((lHip.y - leftWrist.y) / (Math.abs(lShoulder.y - lHip.y) || 0.2), 0, 1.4);
  const wristHeightRight = clamp((rHip.y - rightWrist.y) / (Math.abs(rShoulder.y - rHip.y) || 0.2), 0, 1.4);
  const otherWrist = side === "left" ? g(16) : g(15);
  const otherShoulder = side === "left" ? rShoulder : lShoulder;
  const otherElbow = side === "left" ? g(14) : g(13);
  const otherEar = side === "left" ? g(8) : g(7);
  const coverage = bodyCoverage(landmarks, cameraAngle);
  const parts = framingParts(landmarks, cameraAngle);
  const inFrame = !!coverage.inFrame;
  const poseDraft = {
    inFrame,
    hipAngle,
    kneeAngle,
    torsoFromHorizontal,
  };
  const upright = uprightForHandRaise(poseDraft);
  const raised =
    wristIsRaised(wrist, shoulder, elbow, nose, ear) ||
    wristIsRaised(otherWrist, otherShoulder, otherElbow, nose, otherEar);
  const handRaised = !!(parsed.handPrompt && raised && upright && inFrame);
  const keyVis = [nose, shoulder, hip, knee].filter((p) => vis(p) > 0.4).length;
  const visibility = clamp(keyVis / 4, 0, 1);
  const leftWristVis = vis(leftWrist);
  const rightWristVis = vis(rightWrist);
  const haloHeadGuess = {
    x: headPoint.x,
    y: headPoint.y * 0.62 + shoulderMid.y * 0.38,
  };
  const wristReach = (point) => Math.hypot((point.x || 0) - haloHeadGuess.x, (point.y || 0) - haloHeadGuess.y);
  let haloWrist = wrist;
  if (leftWristVis >= 0.22 && rightWristVis >= 0.22) {
    // Hands sit on opposite sides of the handle, so the midpoint stays near the
    // head and barely orbits. Track the wrist that is actually circling.
    haloWrist = wristReach(leftWrist) >= wristReach(rightWrist) ? leftWrist : rightWrist;
  } else if (rightWristVis > leftWristVis + 0.08) {
    haloWrist = rightWrist;
  } else if (leftWristVis >= 0.18) {
    haloWrist = leftWrist;
  }
  const haloHead = haloHeadGuess;
  const haloAngle = Math.atan2(haloWrist.y - haloHead.y, haloWrist.x - haloHead.x);
  const haloAngleLeft = Math.atan2(leftWrist.y - haloHead.y, leftWrist.x - haloHead.x);
  const haloAngleRight = Math.atan2(rightWrist.y - haloHead.y, rightWrist.x - haloHead.x);
  const haloWristHeight = clamp((hipMid.y - haloWrist.y) / (Math.abs(shoulderMid.y - hipMid.y) || 0.2), 0, 1.4);
  const haloWristVis = Math.max(leftWristVis, rightWristVis);
  const bodyLocked = !!(inFrame && coverage.torso);
  const jointVis = {
    spine: Math.min(vis(ear), vis(shoulder), vis(hip)),
    hip: Math.min(vis(shoulder), vis(hip), vis(knee)),
    knees: workingAnkleReady ? Math.min(vis(hip), vis(knee), vis(ankle)) : Math.min(vis(hip), vis(knee), 0.2),
    elbow: Math.min(vis(shoulder), vis(elbow), vis(wrist)),
    level: Math.min(vis(lShoulder), vis(rShoulder)),
  };
  return {
    inFrame,
    hipAngle,
    kneeAngle,
    kneeAngleLift,
    elbowAngle,
    elbowAngleWorking,
    elbowAngleLeft: elbowLeft,
    elbowAngleRight: elbowRight,
    torsoFromHorizontal,
    spineAngle: Number.isFinite(spineAngle) ? spineAngle : 170,
    spineAngleMidline: Number.isFinite(spineAngleMidline) ? spineAngleMidline : 170,
    kneeCave,
    kneeForward,
    shoulderLevel,
    wristHeight,
    wristHeightLeft,
    wristHeightRight,
    handRaised,
    uprightForHand: upright,
    visibility,
    phaseHint: clamp((hipAngle - 90) / 80, 0, 1),
    source: "camera",
    landmarks,
    haloAngle,
    haloAngleLeft,
    haloAngleRight,
    haloWristHeight,
    haloWristVis,
    haloWristVisLeft: leftWristVis,
    haloWristVisRight: rightWristVis,
    twistAngle: ((lShoulder.x + rShoulder.x) / 2) - ((lHip.x + rHip.x) / 2),
    wristSpan: Math.abs(g(15).x - g(16).x),
    framing: parts,
    coverage,
    bodyLocked,
    calibration: calibrationBaseline,
    cameraAngle,
    workingSide: side,
    jointVis,
    headAlign: Number.isFinite(headAlign) ? headAlign : 170,
    neckOffset,
    footCave,
    footPlant,
    footPlanted,
    handSpan,
    wristAlign,
  };
}

export function jointAngle(a, b, c) {
  const abx = a.x - b.x;
  const aby = a.y - b.y;
  const cbx = c.x - b.x;
  const cby = c.y - b.y;
  const dot = abx * cbx + aby * cby;
  const mag = Math.hypot(abx, aby) * Math.hypot(cbx, cby);
  if (!mag) return 180;
  return (Math.acos(clamp(dot / mag, -1, 1)) * 180) / Math.PI;
}

export function torsoAngle(shoulder, hip) {
  const dx = shoulder.x - hip.x;
  const dy = shoulder.y - hip.y;
  const fromHorizontal = (Math.atan2(Math.abs(dy), Math.abs(dx)) * 180) / Math.PI;
  return fromHorizontal;
}

export function handHold(prev, pose, now, holdMs = 750, cooldownMs = 1500) {
  const coolUntil = prev && prev.coolUntil ? prev.coolUntil : 0;
  if (coolUntil && now < coolUntil) {
    return { since: null, fired: false, justFired: false, progress: 0, coolUntil };
  }
  const locked = !!(pose && (pose.bodyLocked || (pose.source === "demo" && pose.inFrame)));
  const prompt = !pose || pose.handPrompt !== false;
  const upright = !pose || pose.source === "demo" || pose.uprightForHand === true || uprightForHandRaise(pose);
  const up = !!(pose && pose.handRaised && pose.inFrame && locked && prompt && upright);
  if (!up) return { since: null, fired: false, justFired: false, progress: 0, coolUntil: 0 };
  const since = prev && prev.since != null ? prev.since : now;
  const held = now - since;
  const ready = held >= holdMs;
  const justFired = ready && !(prev && prev.fired);
  return {
    since,
    fired: ready,
    justFired,
    progress: Math.max(0, Math.min(1, held / holdMs)),
    coolUntil: justFired ? now + cooldownMs : 0,
  };
}

export const CALIB_LOCK_MS = 420;
export const CALIB_ALL_LOCK_MS = 3000;
export const CALIB_MOVE_HOLD_MS = 2500;
export const CALIB_DIP_DEG = 18;
export const CALIB_SUCCESS_MS = 3000;
export const CALIB_DROPOUT_MS = 500;
export const CALIB_REVEAL_MS = 700;
export const CALIB_LOOK_MS = 8000;
export const CALIB_JOINT_MIN = 0.28;

export function calibrationAngleKey(angle) {
  return angle === "front" ? "front" : "side";
}

export function createCalibMemory() {
  return { side: false, front: false };
}

export function needsAngleCalibration(memory, angle) {
  return !(memory && memory[calibrationAngleKey(angle)]);
}

export function rememberAngleCalibration(memory, angle) {
  const next = { side: !!(memory && memory.side), front: !!(memory && memory.front) };
  next[calibrationAngleKey(angle)] = true;
  return next;
}

export function calibrationPillSpec(angle) {
  if (angle === "front") {
    return [
      { id: "head", label: "Head" },
      { id: "shoulders", label: "Both Shoulders" },
      { id: "hips", label: "Both Hips" },
      { id: "knees", label: "Both Knees" },
    ];
  }
  return [
    { id: "head", label: "Head" },
    { id: "shoulder", label: "Shoulder" },
    { id: "hip", label: "Hip" },
    { id: "knee", label: "Knee" },
  ];
}

export function calibrationStanceLine(angle) {
  return angle === "front"
    ? "FRONT — Face the camera. Stand facing the camera, head-on, with your full torso and knees in frame."
    : "SIDE — Stand sideways to the camera. Turn so the camera sees your profile, with head to knees in frame.";
}

export function calibrationWaitCopy() {
  return "Raise a hand to begin";
}

export function calibrationAngleTitle(angle) {
  return angle === "front" ? "Front / facing the camera" : "Side / sideways to the camera";
}

export function calibrationSetupTitle(angle) {
  return angle === "front" ? "Camera setup · Front view" : "Camera setup · Side view";
}

export function calibrationMovePrompt(angle) {
  return angle === "front"
    ? "Lift one knee or raise a hand to test tracking"
    : "Give one small hip hinge or knee bend to test tracking";
}

export function calibrationSuccessCopy(angle) {
  return angle === "front" ? "Your front-view tracking is set." : "Your side-view tracking is set.";
}

export function calibrationReadyTitle() {
  return "Calibrated — you're ready";
}

export function calibrationChecklistSpec() {
  return [
    { id: "upper", label: "Head & shoulders" },
    { id: "lower", label: "Hips & knees" },
    { id: "hold", label: "Hold still" },
    { id: "move", label: "Movement test" },
  ];
}

export function calibrationGroupLocked(pills, angle, group) {
  const key = calibrationAngleKey(angle);
  if (group === "upper") {
    return key === "front"
      ? pills.head === "lock" && pills.shoulders === "lock"
      : pills.head === "lock" && pills.shoulder === "lock";
  }
  if (group === "lower") {
    return key === "front"
      ? pills.hips === "lock" && pills.knees === "lock"
      : pills.hip === "lock" && pills.knee === "lock";
  }
  return false;
}

function shoulderSpan(pose) {
  const landmarks = pose && pose.landmarks;
  if (!landmarks || !landmarkOn(landmarks, 11, 0.35) || !landmarkOn(landmarks, 12, 0.35)) return 0;
  return Math.abs(landmarks[11].x - landmarks[12].x);
}

export function calibrationHint(pose, angle = "side", calib = null, lookingMs = 0) {
  const key = calibrationAngleKey(angle);
  if (!calibrationBodySeen(pose, key)) {
    return lookingMs >= CALIB_LOOK_MS ? calibrationLostHint() : calibrationLookingCopy();
  }
  const visible = calibrationVisibility(pose, key);
  if (key === "side" && shoulderSpan(pose) >= 0.22) {
    return "Turn sideways — face the side of the screen";
  }
  if (key === "front") {
    if (!visible.head && !visible.shoulders && !visible.hips && !visible.knees) {
      return lookingMs >= CALIB_LOOK_MS ? calibrationLostHint() : calibrationLookingCopy();
    }
    if (!visible.knees) return "Step back — knees not in view";
    if (!visible.hips) return "Step back — hips not in view";
    if (!visible.shoulders) return "Step back — shoulders not in view";
    if (!visible.head) return lookingMs >= CALIB_LOOK_MS ? calibrationLostHint() : calibrationLookingCopy();
  } else {
    if (!visible.head && !visible.shoulder && !visible.hip && !visible.knee) {
      return lookingMs >= CALIB_LOOK_MS ? calibrationLostHint() : calibrationLookingCopy();
    }
    if (!visible.knee) return "Step back — knees not in view";
    if (!visible.hip) return "Step back — hips not in view";
    if (!visible.shoulder) return "Step back — shoulders not in view";
    if (!visible.head) return lookingMs >= CALIB_LOOK_MS ? calibrationLostHint() : calibrationLookingCopy();
  }
  if (calib && calib.step === "stance") return calibrationWaitCopy();
  if (calib && calib.step === "move") return calibrationMovePrompt(key);
  if (calib && calib.step === "lock" && calib.allLockedAt != null) {
    return key === "front" ? "Stand tall and face the camera." : "Stand tall and stay sideways.";
  }
  return key === "front" ? "Stand tall and face the camera." : "Stand tall and stay sideways.";
}

export function calibrationHeading(calib, angle = "side", pose = null) {
  if (!calibrationBodySeen(pose, angle) && (!calib || calib.step !== "ready")) return calibrationLookingCopy();
  if (!calib || calib.step === "stance") return "Raise a hand";
  if (calib.step === "ready") return calibrationReadyTitle();
  if (calib.step === "move") return "Movement test";
  if (calib.step === "lock" && calib.allLockedAt != null) return "Hold still";
  return angle === "front" ? "Find your stance" : "Turn sideways";
}

export function calibrationHoldSeconds(calib, now = 0) {
  if (!calib || calib.step !== "lock" || calib.allLockedAt == null) return 0;
  const left = Math.max(0, CALIB_ALL_LOCK_MS - (now - calib.allLockedAt));
  if (left <= 0) return 0;
  return Math.max(1, Math.ceil(left / 1000));
}

function emptyCalibPills(angle) {
  const pills = {};
  for (const spec of calibrationPillSpec(angle)) pills[spec.id] = "wait";
  return pills;
}

function emptyCalibLockSince(angle) {
  const lockSince = {};
  for (const spec of calibrationPillSpec(angle)) lockSince[spec.id] = null;
  return lockSince;
}

function emptyCalibLostSince(angle) {
  const lostSince = {};
  for (const spec of calibrationPillSpec(angle)) lostSince[spec.id] = null;
  return lostSince;
}

export function createCalibration(cameraAngle = "side") {
  const angle = calibrationAngleKey(cameraAngle);
  return {
    step: "lock",
    angle,
    frames: [],
    holdSince: null,
    baseline: null,
    progress: 0,
    pills: emptyCalibPills(angle),
    lockSince: emptyCalibLockSince(angle),
    lostSince: emptyCalibLostSince(angle),
    allLockedAt: null,
    moveStartedAt: null,
    moveHoldSince: null,
    actionSince: null,
    dipped: false,
    uprightHip: null,
    uprightKnee: null,
    justLocked: [],
    shoulderLevel: 0,
    successCopy: "",
    progressPeak: 0,
    holdSeconds: 0,
    holdProgress: 0,
  };
}

function landmarkOn(landmarks, index, min = CALIB_JOINT_MIN) {
  return landmarkScore(landmarks && landmarks[index]) > min;
}

function pairCalibOn(landmarks, leftIndex, rightIndex, min = CALIB_JOINT_MIN) {
  const left = landmarkScore(landmarks && landmarks[leftIndex]);
  const right = landmarkScore(landmarks && landmarks[rightIndex]);
  if (left > min && right > min) return true;
  return (left > 0.45 && right > 0.18) || (right > 0.45 && left > 0.18);
}

function sideCalibOn(landmarks, leftIndex, rightIndex, side, min = CALIB_JOINT_MIN) {
  const near = side === "right" ? rightIndex : leftIndex;
  const far = side === "right" ? leftIndex : rightIndex;
  return landmarkOn(landmarks, near, min) || landmarkOn(landmarks, far, min);
}

export function calibrationVisibility(pose, angle = "side") {
  const landmarks = pose && pose.landmarks;
  const key = calibrationAngleKey(angle || (pose && pose.cameraAngle));
  const side = pose && pose.workingSide === "right" ? "right" : "left";
  if (!landmarks) {
    return key === "front"
      ? { head: false, shoulders: false, hips: false, knees: false }
      : { head: false, shoulder: false, hip: false, knee: false };
  }
  const head = landmarkOn(landmarks, 0, 0.28) || landmarkOn(landmarks, 7, 0.28) || landmarkOn(landmarks, 8, 0.28);
  if (key === "front") {
    return {
      head,
      shoulders: pairCalibOn(landmarks, 11, 12),
      hips: pairCalibOn(landmarks, 23, 24),
      knees: pairCalibOn(landmarks, 25, 26),
    };
  }
  return {
    head,
    shoulder: sideCalibOn(landmarks, 11, 12, side),
    hip: sideCalibOn(landmarks, 23, 24, side),
    knee: sideCalibOn(landmarks, 25, 26, side),
  };
}

export function calibrationBodySeen(pose, angle = "side") {
  if (!pose || !pose.landmarks) return false;
  const visible = calibrationVisibility(pose, angle || pose.cameraAngle);
  return Object.values(visible).some(Boolean);
}

export function calibrationLookingCopy() {
  return "Looking for you...";
}

export function calibrationLostHint() {
  return "Step back until head-to-knees is in frame. Put a light in front of you. Hold the phone at hip height.";
}

function wristAboveShoulder(pose) {
  const landmarks = pose && pose.landmarks;
  if (!landmarks) return !!(pose && pose.handRaised);
  const raised = (wrist, shoulder) => (
    landmarkOn(landmarks, wrist, 0.35)
    && landmarkOn(landmarks, shoulder, 0.35)
    && landmarks[wrist].y < landmarks[shoulder].y - 0.04
  );
  return raised(15, 11) || raised(16, 12) || !!(pose && pose.handRaised);
}

function kneeLifted(pose) {
  const landmarks = pose && pose.landmarks;
  if (landmarks && landmarkOn(landmarks, 25, 0.35) && landmarkOn(landmarks, 26, 0.35)) {
    if (Math.abs(landmarks[25].y - landmarks[26].y) >= 0.055) return true;
  }
  const lift = pose && Number.isFinite(pose.kneeAngleLift) ? pose.kneeAngleLift : (pose && pose.kneeAngle);
  const upright = pose && Number.isFinite(pose.kneeAngle) ? pose.kneeAngle : 170;
  return Number.isFinite(lift) && upright - lift >= CALIB_DIP_DEG;
}

function updateCalibPills(state, visible, now) {
  const pills = { ...state.pills };
  const lockSince = { ...state.lockSince };
  const lostSince = { ...(state.lostSince || emptyCalibLostSince(state.angle)) };
  const justLocked = [];
  for (const key of Object.keys(pills)) {
    if (visible[key]) {
      lostSince[key] = null;
      if (pills[key] === "lock") {
        lockSince[key] = lockSince[key] == null ? now : lockSince[key];
        continue;
      }
      if (lockSince[key] == null) lockSince[key] = now;
      if (now - lockSince[key] >= CALIB_LOCK_MS) {
        justLocked.push(key);
        pills[key] = "lock";
      } else {
        pills[key] = "seek";
      }
    } else if (pills[key] === "lock") {
      if (lostSince[key] == null) lostSince[key] = now;
      if (now - lostSince[key] >= CALIB_DROPOUT_MS) {
        lockSince[key] = null;
        lostSince[key] = null;
        pills[key] = "wait";
      }
    } else {
      lockSince[key] = null;
      lostSince[key] = null;
      pills[key] = "wait";
    }
  }
  const lockedCount = Object.values(pills).filter((value) => value === "lock").length;
  const allLocked = lockedCount === Object.keys(pills).length && lockedCount > 0;
  return { pills, lockSince, lostSince, justLocked, allLocked, lockedCount };
}

function calibProgressValue(state, pillUpdate, now, moveProgress = 0) {
  const pillCount = Math.max(1, Object.keys(pillUpdate.pills).length);
  let value = (pillUpdate.lockedCount / pillCount) * 0.5;
  if (pillUpdate.allLocked) {
    const held = state.allLockedAt == null ? 0 : Math.max(0, now - state.allLockedAt);
    value = 0.5 + 0.25 * Math.max(0, Math.min(1, held / CALIB_ALL_LOCK_MS));
  }
  if (state.step === "move" || moveProgress > 0) {
    value = Math.max(value, 0.75 + 0.25 * Math.max(0, Math.min(1, moveProgress)));
  }
  if (state.step === "ready") value = 1;
  return Math.max(state.progressPeak || state.progress || 0, value);
}

function landmarkVisible(landmark, min = 0.4) {
  return !!(landmark && (landmark.visibility ?? landmark.presence ?? 0) > min);
}

export function sampleCalibrationFrame(pose) {
  const landmarks = pose && pose.landmarks;
  if (!landmarks || !pose.inFrame) return null;
  const cameraAngle = pose.cameraAngle === "front" ? "front" : "side";
  const parts = pose.framing || framingParts(landmarks, cameraAngle);
  if (!parts.full) return null;
  const nose = landmarks[0];
  const lAnkle = landmarks[27];
  const rAnkle = landmarks[28];
  const lKnee = landmarks[25];
  const rKnee = landmarks[26];
  const lHip = landmarks[23];
  const rHip = landmarks[24];
  const lShoulder = landmarks[11];
  const rShoulder = landmarks[12];
  const lWrist = landmarks[15];
  const rWrist = landmarks[16];
  const side = pose.workingSide === "right" ? "right" : "left";
  const nearKnee = side === "left" ? lKnee : rKnee;
  const nearHip = side === "left" ? lHip : rHip;
  const nearShoulder = side === "left" ? lShoulder : rShoulder;
  const required = cameraAngle === "side"
    ? [nose, nearKnee, nearHip, nearShoulder]
    : [nose, lKnee, rKnee, lHip, rHip, lShoulder, rShoulder];
  if (!required.every((item) => landmarkVisible(item, 0.3))) return null;
  const kneeY = cameraAngle === "side"
    ? nearKnee.y
    : (lKnee.y + rKnee.y) / 2;
  const anklesReady = cameraAngle === "side"
    ? ((landmarkVisible(lAnkle, 0.3) && !lAnkle.synthesized) || (landmarkVisible(rAnkle, 0.3) && !rAnkle.synthesized))
    : landmarkVisible(lAnkle, 0.35) && landmarkVisible(rAnkle, 0.35) && !lAnkle.synthesized && !rAnkle.synthesized;
  const ankleY = anklesReady
    ? (cameraAngle === "side"
      ? (landmarkVisible(side === "left" ? lAnkle : rAnkle, 0.3) ? (side === "left" ? lAnkle.y : rAnkle.y) : (lAnkle.y + rAnkle.y) / 2)
      : (lAnkle.y + rAnkle.y) / 2)
    : nose.y + (kneeY - nose.y) * 1.28;
  const hipX = cameraAngle === "side" ? nearHip.x : (lHip.x + rHip.x) / 2;
  const hipY = cameraAngle === "side" ? nearHip.y : (lHip.y + rHip.y) / 2;
  const shoulderY = cameraAngle === "side" ? nearShoulder.y : (lShoulder.y + rShoulder.y) / 2;
  const height = Math.abs(ankleY - nose.y);
  const shoulderWrist = cameraAngle === "side"
    ? Math.hypot((side === "left" ? lWrist : rWrist).x - nearShoulder.x, (side === "left" ? lWrist : rWrist).y - nearShoulder.y)
    : (
      Math.hypot(lWrist.x - lShoulder.x, lWrist.y - lShoulder.y) +
      Math.hypot(rWrist.x - rShoulder.x, rWrist.y - rShoulder.y)
    ) / 2;
  return {
    height,
    centerX: hipX,
    centerY: hipY,
    shoulderY,
    spineAngle: pose.spineAngleMidline || pose.spineAngle,
    hipAngle: pose.hipAngle,
    kneeAngle: pose.kneeAngle,
    shoulderWrist,
    torsoFromHorizontal: pose.torsoFromHorizontal,
  };
}

function median(values) {
  const list = values.filter((value) => Number.isFinite(value)).slice().sort((a, b) => a - b);
  if (!list.length) return 0;
  const mid = Math.floor(list.length / 2);
  return list.length % 2 ? list[mid] : (list[mid - 1] + list[mid]) / 2;
}

export function finishCalibration(frames) {
  const list = frames || [];
  if (list.length < 8) return null;
  return {
    height: median(list.map((item) => item.height)),
    centerX: median(list.map((item) => item.centerX)),
    centerY: median(list.map((item) => item.centerY)),
    shoulderY: median(list.map((item) => item.shoulderY)),
    spineAngle: median(list.map((item) => item.spineAngle)),
    hipAngle: median(list.map((item) => item.hipAngle)),
    kneeAngle: median(list.map((item) => item.kneeAngle)),
    shoulderWrist: median(list.map((item) => item.shoulderWrist)),
    torsoFromHorizontal: median(list.map((item) => item.torsoFromHorizontal)),
    samples: list.length,
  };
}

export function standingTall(pose, baseline) {
  if (!pose || !pose.inFrame) return false;
  const spine = pose.spineAngleMidline || pose.spineAngle || 0;
  const hip = pose.hipAngle || 0;
  const knee = pose.kneeAngle || 0;
  const spineMin = baseline && Number.isFinite(baseline.spineAngle) ? baseline.spineAngle - 12 : 152;
  return spine >= spineMin && hip >= 150 && knee >= 150 && (pose.torsoFromHorizontal || 0) >= 68;
}

function finishCalibState(state, frames) {
  const baseline = frames.length >= 8 ? finishCalibration(frames) : (state.baseline || null);
  return {
    ...state,
    step: "ready",
    frames,
    baseline,
    progress: 1,
    progressPeak: 1,
    justLocked: [],
    holdSeconds: 0,
    holdProgress: 1,
    successCopy: calibrationSuccessCopy(state.angle),
  };
}

function lostLockState(next, lockedCount, pillCount) {
  const peak = Math.max(next.progressPeak || 0, next.progress || 0);
  return {
    ...next,
    step: "lock",
    allLockedAt: null,
    moveStartedAt: null,
    moveHoldSince: null,
    actionSince: null,
    dipped: false,
    holdSeconds: 0,
    holdProgress: 0,
    progressPeak: peak,
    progress: peak,
  };
}

export function updateCalibration(calib, pose, now) {
  const poseAngle = calibrationAngleKey(pose && pose.cameraAngle);
  const state = calib && calib.angle ? calib : createCalibration(poseAngle);
  if (state.step === "ready") {
    return { ...state, progress: 1, progressPeak: 1, justLocked: [], holdSeconds: 0, successCopy: state.successCopy || calibrationSuccessCopy(state.angle) };
  }
  if (state.step === "stance") {
    return { ...state, progress: 0, progressPeak: 0, justLocked: [], holdSeconds: 0, successCopy: "" };
  }
  if (state.angle !== poseAngle) {
    return updateCalibration(createCalibration(poseAngle), pose, now);
  }

  const visible = calibrationVisibility(pose, state.angle);
  const pillUpdate = updateCalibPills(state, visible, now);
  const sample = pose && pose.inFrame ? sampleCalibrationFrame({ ...pose, cameraAngle: state.angle }) : null;
  const frames = sample ? state.frames.concat(sample).slice(-36) : state.frames;
  const shoulderLevel = pose && Number.isFinite(pose.shoulderLevel) ? pose.shoulderLevel : 0;
  const pillCount = Object.keys(pillUpdate.pills).length;
  const next = {
    ...state,
    frames,
    pills: pillUpdate.pills,
    lockSince: pillUpdate.lockSince,
    lostSince: pillUpdate.lostSince,
    justLocked: pillUpdate.justLocked,
    shoulderLevel,
    successCopy: "",
  };

  if (state.step !== "move") {
    if (!pillUpdate.allLocked) {
      const lost = lostLockState(next, pillUpdate.lockedCount, pillCount);
      const progress = calibProgressValue({ ...lost, step: "lock", allLockedAt: null }, pillUpdate, now);
      return { ...lost, progress, progressPeak: progress };
    }
    const allLockedAt = state.allLockedAt == null ? now : state.allLockedAt;
    const held = now - allLockedAt;
    const holdProgress = Math.max(0, Math.min(1, held / CALIB_ALL_LOCK_MS));
    const holdSeconds = held < CALIB_ALL_LOCK_MS ? Math.max(1, Math.ceil((CALIB_ALL_LOCK_MS - held) / 1000)) : 0;
    if (held < CALIB_ALL_LOCK_MS) {
      const locking = {
        ...next,
        step: "lock",
        allLockedAt,
        holdProgress,
        holdSeconds,
      };
      const progress = calibProgressValue(locking, pillUpdate, now);
      return { ...locking, progress, progressPeak: progress };
    }
    const moving = {
      ...next,
      step: "move",
      allLockedAt,
      moveStartedAt: now,
      moveHoldSince: standingTall(pose) ? now : null,
      actionSince: null,
      dipped: false,
      uprightHip: pose && Number.isFinite(pose.hipAngle) ? pose.hipAngle : 170,
      uprightKnee: pose && Number.isFinite(pose.kneeAngle) ? pose.kneeAngle : 168,
      holdProgress: 1,
      holdSeconds: 0,
    };
    const progress = calibProgressValue(moving, pillUpdate, now, 0);
    return { ...moving, progress, progressPeak: progress };
  }

  if (!pillUpdate.allLocked) {
    const lost = lostLockState(next, pillUpdate.lockedCount, pillCount);
    const progress = calibProgressValue({ ...lost, step: "lock" }, pillUpdate, now);
    return { ...lost, progress, progressPeak: progress };
  }

  const hip = pose && Number.isFinite(pose.hipAngle) ? pose.hipAngle : 180;
  const knee = pose && Number.isFinite(pose.kneeAngle) ? pose.kneeAngle : 180;
  const uprightHip = Number.isFinite(state.uprightHip) ? state.uprightHip : 170;
  const uprightKnee = Number.isFinite(state.uprightKnee) ? state.uprightKnee : 168;
  const dip = Math.max(uprightHip - hip, uprightKnee - knee);
  const handUp = wristAboveShoulder(pose);
  const tall = standingTall(pose);
  const action = state.angle === "front" ? (kneeLifted(pose) || handUp) : (dip >= CALIB_DIP_DEG || handUp);
  let dipped = !!state.dipped || action;
  let actionSince = state.actionSince;
  let moveProgress = 0;

  if (state.angle === "side") {
    if (!dipped) moveProgress = Math.max(0, Math.min(0.55, (Math.max(0, dip) / CALIB_DIP_DEG) * 0.55));
    else if (handUp) moveProgress = 1;
    else {
      const recovered = tall || (hip >= uprightHip - 8 && knee >= uprightKnee - 8);
      moveProgress = recovered ? 1 : 0.55 + 0.35 * Math.max(0, Math.min(1, 1 - Math.max(0, dip) / CALIB_DIP_DEG));
    }
  } else if (action) {
    actionSince = actionSince == null ? now : actionSince;
    dipped = true;
    moveProgress = Math.max(0.28, Math.min(1, (now - actionSince) / 420));
  } else if (dipped) {
    moveProgress = Math.max(0.72, state.progress || 0);
    if (moveProgress >= 0.72 && (state.progress || 0) >= 0.72) moveProgress = 1;
  }

  const moveHoldSince = tall ? (state.moveHoldSince == null ? now : state.moveHoldSince) : null;
  const standHoldProgress = moveHoldSince == null ? 0 : Math.max(0, Math.min(1, (now - moveHoldSince) / CALIB_MOVE_HOLD_MS));
  const doneProgress = Math.max(moveProgress, standHoldProgress);
  const moved = {
    ...next,
    step: "move",
    dipped,
    actionSince,
    moveHoldSince,
    uprightHip,
    uprightKnee,
    holdSeconds: 0,
    holdProgress: 1,
  };
  const progress = calibProgressValue(moved, pillUpdate, now, doneProgress);
  const withProgress = { ...moved, progress, progressPeak: progress };
  if (doneProgress >= 1) return finishCalibState(withProgress, frames);
  return withProgress;
}

export function frameAwayMs(phase, repPhase) {
  if (phase === "work" && repPhase && repPhase !== "top") return 3500;
  if (phase === "work" || phase === "celebrate" || phase === "warmup") return 3500;
  return 2000;
}

export function framePause(prev, inFrame, now, awayMs = 2000, backMs = 400) {
  const state = prev || { paused: false, awaySince: null, backSince: null };
  if (!inFrame) {
    const awaySince = state.awaySince == null ? now : state.awaySince;
    const paused = state.paused || now - awaySince >= awayMs;
    return { paused, awaySince, backSince: null };
  }
  if (!state.paused) return { paused: false, awaySince: null, backSince: null };
  const backSince = state.backSince == null ? now : state.backSince;
  if (now - backSince >= backMs) return { paused: false, awaySince: null, backSince: null };
  return { paused: true, awaySince: null, backSince };
}

export function shuffle(list, rng = Math.random) {
  const arr = list.slice();
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createBagStore(initial = {}, rng = Math.random) {
  const bags = { ...initial };
  function next(poolKey, items) {
    if (!items || !items.length) return null;
    const ids = items.map((item) => item.id);
    let bag = bags[poolKey];
    const valid = bag && Array.isArray(bag.order) && bag.order.length === ids.length && bag.order.every((id) => ids.includes(id));
    if (!valid || bag.cursor >= bag.order.length) {
      const last = bag && bag.order && bag.order.length ? bag.order[bag.order.length - 1] : null;
      const order = shuffle(ids, rng);
      if (last && order.length > 1 && order[0] === last) {
        const swapWith = 1 + Math.floor(rng() * (order.length - 1));
        [order[0], order[swapWith]] = [order[swapWith], order[0]];
      }
      bag = { order, cursor: 0 };
    }
    const id = bag.order[bag.cursor];
    bag = { order: bag.order, cursor: bag.cursor + 1 };
    bags[poolKey] = bag;
    return items.find((item) => item.id === id) || null;
  }
  return {
    next,
    snapshot: () => JSON.parse(JSON.stringify(bags)),
  };
}

export function parseRepo(input) {
  const value = String(input || "").trim();
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(value)) return null;
  return value;
}

export function parseToken(input) {
  const value = String(input || "").trim();
  if (value.length < 20 || value.length > 300) return null;
  if (!/^[A-Za-z0-9_-]+$/.test(value)) return null;
  return value;
}

export function encodeB64(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (const byte of bytes) bin += String.fromCharCode(byte);
  return btoa(bin);
}

export function decodeB64(value) {
  const bin = atob(String(value || "").replace(/\s/g, ""));
  const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function safeError(message) {
  return String(message || "Something went wrong")
    .replace(/github_pat_[A-Za-z0-9_]+/g, "[token]")
    .replace(/ghp_[A-Za-z0-9_]+/g, "[token]")
    .replace(/Bearer\s+[A-Za-z0-9_\-]+/g, "Bearer [token]")
    .slice(0, 180);
}

export function newId() {
  if (globalThis.crypto && crypto.randomUUID) return `w_${crypto.randomUUID()}`;
  return `w_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function evaluateMilestones(state, extras = {}) {
  const context = {
    stats: state.stats,
    rhythmWeeks: extras.rhythmWeeks || 0,
    weekMet: !!extras.weekMet,
  };
  const unlocked = new Set(state.unlockedThemes);
  const milestones = { ...state.milestones };
  const newly = [];
  for (const milestone of MILESTONES) {
    if (milestones[milestone.id]) continue;
    if (!milestone.test(context)) continue;
    milestones[milestone.id] = true;
    newly.push(milestone);
    if (milestone.theme) unlocked.add(milestone.theme);
    if (milestone.id === "rhythm_3") unlocked.add("violet");
    if (milestone.id === "swings_100") unlocked.add("violet");
  }
  return { milestones, unlockedThemes: [...unlocked], newly };
}

export function buildEntry(summary) {
  const entry = {
    id: summary.id,
    date: summary.date,
    program: summary.program,
    duration: summary.duration,
    totalReps: summary.totalReps,
    cleanPct: summary.cleanPct,
    difficulty: summary.difficulty,
    prs: summary.prs || [],
    weeklyCount: summary.weeklyCount,
  };
  if (summary.topFormLeak) entry.topFormLeak = summary.topFormLeak;
  if (summary.cleanestExercise) entry.cleanestExercise = summary.cleanestExercise;
  if (summary.formScore != null) entry.formScore = summary.formScore;
  if (Array.isArray(summary.exerciseSummary) && summary.exerciseSummary.length) entry.exerciseSummary = summary.exerciseSummary;
  if (summary.faultCounts && typeof summary.faultCounts === "object") entry.faultCounts = summary.faultCounts;
  if (Number.isFinite(Number(summary.bellWeightLb)) && Number(summary.bellWeightLb) > 0) entry.bellWeightLb = Number(summary.bellWeightLb);
  if (summary.programId) entry.programId = summary.programId;
  if (summary.programName) entry.programName = summary.programName;
  if (Number.isFinite(Number(summary.roundsCompleted))) entry.roundsCompleted = Number(summary.roundsCompleted);
  return entry;
}

export function formatSummary(entry) {
  const mins = Math.max(1, Math.round((entry.duration || 0) / 60));
  const prs = entry.prs && entry.prs.length ? entry.prs.join("; ") : "None";
  const difficulty = { easy: "Too easy", right: "Just right", tough: "Tough" }[entry.difficulty] || "Not set";
  const lines = [
    `Kettlebell Coach — ${entry.date}`,
    `Program: ${entry.programName || entry.program}`,
    `Duration: ${mins} min`,
    `Reps: ${entry.totalReps} · Clean: ${entry.cleanPct}%`,
    `Difficulty: ${difficulty}`,
    `PRs: ${prs}`,
    `Week: ${entry.weeklyCount} session${entry.weeklyCount === 1 ? "" : "s"}`,
  ];
  if (entry.formScore != null) lines.push(`Form score: ${entry.formScore}`);
  if (entry.cleanestExercise) lines.push(`Cleanest: ${entry.cleanestExercise}`);
  if (entry.topFormLeak) lines.push(`Form leak: ${entry.topFormLeak}`);
  if (entry.bellWeightLb) lines.push(`Bell: ${entry.bellWeightLb} lb`);
  if (entry.programId) lines.push(`Program id: ${entry.programId}`);
  if (Number.isFinite(Number(entry.roundsCompleted))) lines.push(`Rounds: ${entry.roundsCompleted}`);
  return lines.join("\n");
}

export function collectPRs(before, session) {
  const prs = [];
  if (session.bestStreak > before.bestCleanStreak && session.bestStreak >= 5) {
    prs.push(`Clean-rep streak ${session.bestStreak}`);
  }
  if (session.totalReps >= 8 && session.cleanPct > before.bestSessionCleanPct) {
    prs.push(`Session clean ${session.cleanPct}%`);
  }
  if (session.swingsClean > before.bestSwingSession && session.swingsClean > 0) {
    prs.push(`Clean swings ${session.swingsClean}`);
  }
  if (before.sessions === 0) prs.push("First session");
  return prs;
}

export function applySessionToStats(stats, session) {
  const next = { ...stats };
  next.sessions += session.warmupOnly ? 0 : 1;
  if (session.warmupOnly) {
    /* Warm-up is its own session and does not advance the strength program. */
  } else if (session.express) next.expressSessions += 1;
  else if (!session.programId || session.programId === "foundation") next.daySessions += 1;
  next.cleanReps += session.totalClean;
  next.cleanSwings += session.swingsClean;
  next.bestCleanStreak = Math.max(next.bestCleanStreak, session.bestStreak);
  if (session.totalReps >= 8) next.bestSessionCleanPct = Math.max(next.bestSessionCleanPct, session.cleanPct);
  next.bestSwingSession = Math.max(next.bestSwingSession, session.swingsClean);
  next.perfectSets += session.perfectSets || 0;
  return next;
}

const WEEKDAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

export function buildIcs({ days, time, now = new Date() }) {
  const [hh, mm] = String(time || "07:00").split(":").map(Number);
  const wanted = new Set(days && days.length ? days : ["MO", "WE", "FR"]);
  let start = null;
  for (let i = 0; i < 8 && !start; i += 1) {
    const candidate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, hh || 7, mm || 0, 0, 0);
    const code = WEEKDAYS[candidate.getDay()];
    if (!wanted.has(code)) continue;
    if (i === 0 && candidate.getTime() <= now.getTime()) continue;
    start = candidate;
  }
  if (!start) start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, hh || 7, mm || 0, 0, 0);
  const end = new Date(start.getTime() + 45 * 60000);
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const pad = (n) => String(n).padStart(2, "0");
  const dt = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
  const byday = [...wanted].join(",");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//KB Coach//Kettlebell Coach//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:kb-${start.getTime()}@kb-coach`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${dt(start)}`,
    `DTEND:${dt(end)}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${byday}`,
    "SUMMARY:Kettlebell Coach",
    "DESCRIPTION:Strength session. Open KB Coach for the day's work or a 10-minute express.",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

export function mergeRemoteList(list, entryOrEntries) {
  if (!Array.isArray(list)) return { ok: false, error: "workouts.json is not a list. Sync skipped." };
  const entries = Array.isArray(entryOrEntries) ? entryOrEntries : [entryOrEntries];
  const next = list.slice();
  for (const entry of entries) {
    if (!entry || typeof entry !== "object" || !entry.id) continue;
    const index = next.findIndex((item) => item && item.id === entry.id);
    if (index >= 0) next[index] = entry;
    else next.push(entry);
  }
  return { ok: true, list: next };
}

export function checkLabel(check, status, exerciseId) {
  if (status === "fail") {
    const flash = faultFlashCopy(check.id, null, exerciseId);
    if (flash) return flash;
    if (check.id === "spine") return "Keep back flat";
    if (check.id === "depth") return `${check.label} — not yet`;
    if (check.id === "knees") return `${check.label} — drifting`;
    if (check.id === "level") return `${check.label} — leaning`;
  }
  return check.label;
}

export const POSE_EDGES = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [24, 26], [26, 28],
  [15, 17], [16, 18],
];
