/**
 * Strength program. General coaching copy only.
 * Bell weight is never prescribed here — it is an optional setting.
 */

import { applyDifficulty } from "./engine.js";

const hingeChecks = [
  { id: "spine", label: "Neutral spine" },
  { id: "depth", label: "Hip hinge depth" },
  { id: "lockout", label: "Standing lockout" },
];

export const EXERCISES = {
  deadlift: {
    id: "deadlift",
    name: "Kettlebell Deadlift",
    detail: "Lift & posterior chain: flat back, drive through heels",
    pattern: "hinge",
    sets: 3,
    reps: 8,
    seconds: 0,
    rest: 40,
    perSide: false,
    timed: false,
    checks: hingeChecks,
    guide: {
      a: { kicker: "1. HINGE", tag: "Hips back", image: "hinge" },
      b: { kicker: "2. LOCKOUT", tag: "Stand tall", image: "lock" },
    },
    cues: {
      good: "Neutral spine & strong hinge — drive hips",
      spine: "Neutral spine — keep chest proud",
      depth: "Hinge depth — sit the hips back",
      knees: "Soft knees — don't dive onto the toes",
      lockout: "Lockout — ribs down, glutes on",
      level: "Stay square — don't lean",
    },
  },
  squat: {
    id: "squat",
    name: "Goblet Squat",
    detail: "Leg & core strength: chest tall, steady depth",
    pattern: "squat",
    sets: 3,
    reps: 8,
    seconds: 0,
    rest: 40,
    perSide: false,
    timed: false,
    checks: [
      { id: "spine", label: "Chest & spine" },
      { id: "depth", label: "Squat depth" },
      { id: "knees", label: "Knee tracking" },
    ],
    guide: {
      a: { kicker: "1. SIT", tag: "Depth", image: "hinge" },
      b: { kicker: "2. STAND", tag: "Tall chest", image: "lock" },
    },
    cues: {
      good: "Chest tall, knees out — own the bottom",
      spine: "Neutral spine — keep chest proud",
      depth: "Sit in — depth without collapsing",
      knees: "Knees track over the midfoot",
      lockout: "Stand tall — glutes finish it",
      level: "Weight even through both feet",
    },
  },
  row: {
    id: "row",
    name: "One-Arm Bent-Over Row",
    detail: "Pulling strength: braced core, pull to hip",
    pattern: "row",
    sets: 3,
    reps: 8,
    seconds: 0,
    rest: 40,
    perSide: true,
    timed: false,
    checks: [
      { id: "spine", label: "Neutral spine" },
      { id: "depth", label: "Pull to the hip" },
      { id: "lockout", label: "Long arm" },
    ],
    guide: {
      a: { kicker: "1. HINGE", tag: "Flat back", image: "hinge" },
      b: { kicker: "2. PULL", tag: "To the hip", image: "lock" },
    },
    cues: {
      good: "Braced hinge — pull the bell to the hip",
      spine: "Neutral spine — keep chest proud",
      depth: "Finish the pull at the hip",
      knees: "Soft knees in the hinge",
      lockout: "Reach long without rounding",
      level: "Hips stay square",
    },
  },
  swing: {
    id: "swing",
    name: "Two-Hand Swing",
    detail: "Hip drive & glutes: snap hips, tight core",
    pattern: "swing",
    sets: 3,
    reps: 10,
    seconds: 0,
    rest: 45,
    perSide: false,
    timed: false,
    checks: hingeChecks,
    guide: {
      a: { kicker: "1. HINGE", tag: "Hips back", image: "hinge" },
      b: { kicker: "2. LOCKOUT", tag: "Float to chest", image: "lock" },
    },
    cues: {
      good: "Neutral spine & strong hinge — drive hips",
      spine: "Neutral spine — keep chest proud",
      depth: "Hips back — let the bell hike",
      knees: "Soft knees, not a squat",
      lockout: "Snap tall — float, don't heave",
      level: "Shoulders level at lockout",
    },
  },
  march: {
    id: "march",
    name: "Suitcase March / Carry",
    detail: "Anti-tilt core & grip: stay tall, don't lean",
    pattern: "march",
    sets: 3,
    reps: 0,
    seconds: 30,
    rest: 45,
    perSide: true,
    timed: true,
    checks: [
      { id: "spine", label: "Neutral spine" },
      { id: "level", label: "Level shoulders" },
      { id: "lockout", label: "Tall stance" },
    ],
    guide: {
      a: { kicker: "1. TALL", tag: "Don't lean", image: "lock" },
      b: { kicker: "2. MARCH", tag: "Quiet trunk", image: "hinge" },
    },
    cues: {
      good: "Stay tall — the bell doesn't get to lean you",
      spine: "Neutral spine — keep chest proud",
      depth: "Short steps, tall trunk",
      knees: "Knee lifts, not a collapse",
      lockout: "Ribs down, crown up",
      level: "Level shoulders — don't lean",
    },
  },
  gorilla: {
    id: "gorilla",
    name: "Gorilla Row",
    detail: "Pull from a hinge: flat back, bell to the hip",
    pattern: "row",
    sets: 3,
    reps: 8,
    seconds: 0,
    rest: 40,
    perSide: true,
    timed: false,
    checks: [
      { id: "spine", label: "Neutral spine" },
      { id: "depth", label: "Bell to the hip" },
      { id: "lockout", label: "Long arm" },
    ],
    guide: {
      a: { kicker: "1. HINGE", tag: "Hips back", image: "hinge" },
      b: { kicker: "2. ROW", tag: "To the hip", image: "lock" },
    },
    cues: {
      good: "Flat back — row to the hip, not the ego",
      spine: "Neutral spine — keep chest proud",
      depth: "Pull until the bell meets the hip",
      knees: "Knees soft under the hinge",
      lockout: "Set the bell down with a long arm",
      level: "Hips don't twist",
    },
  },
  halo: {
    id: "halo",
    name: "Halo",
    detail: "Shoulders & core: ribs down, circle the bell",
    pattern: "halo",
    sets: 3,
    reps: 6,
    seconds: 0,
    rest: 35,
    perSide: true,
    timed: false,
    checks: [
      { id: "spine", label: "Ribs down" },
      { id: "level", label: "Even circle" },
      { id: "lockout", label: "Tall stance" },
    ],
    guide: {
      a: { kicker: "1. TALL", tag: "Ribs down", image: "lock" },
      b: { kicker: "2. CIRCLE", tag: "Around the head", image: "hinge" },
    },
    cues: {
      good: "Ribs down — the bell circles, you don't",
      spine: "Neutral spine — keep chest proud",
      depth: "Close circle, close to the head",
      knees: "Soft knees, quiet feet",
      lockout: "Finish tall between circles",
      level: "Don't side-bend to help the bell",
    },
  },
  plank: {
    id: "plank",
    name: "Plank Pull-Through",
    detail: "Anti-rotation core: hips quiet, long arms",
    pattern: "plank",
    sets: 3,
    reps: 8,
    seconds: 0,
    rest: 35,
    perSide: true,
    timed: false,
    checks: [
      { id: "spine", label: "Long plank line" },
      { id: "depth", label: "Full reach" },
      { id: "level", label: "Quiet hips" },
    ],
    guide: {
      a: { kicker: "1. PLANK", tag: "Long line", image: "hinge" },
      b: { kicker: "2. PULL", tag: "Hips quiet", image: "lock" },
    },
    cues: {
      good: "Long line — pull through without rocking",
      spine: "Neutral spine — keep the ribs tucked",
      depth: "Reach all the way through",
      knees: "Knees down only if you need the scale",
      lockout: "Reset the plank between pulls",
      level: "Hips stay quiet",
    },
  },
};

export const WARMUP = [
  {
    id: "hinges",
    name: "Hip Hinges",
    cue: "Soft knees, hips reach back, chest stays proud.",
    seconds: 40,
    image: "hinge",
  },
  {
    id: "shoulders",
    name: "Shoulder Openers",
    cue: "Ribs heavy, arms wide, slow circles. No shrugging.",
    seconds: 40,
    image: "lock",
  },
  {
    id: "sweeps",
    name: "Hamstring Sweeps",
    cue: "Long spine. Hands sweep down the legs and back up.",
    seconds: 40,
    image: "hinge",
  },
];

export const DAYS = [
  {
    id: "A",
    name: "Core, Pull, Lift & Legs",
    ids: ["deadlift", "squat", "row", "swing", "march"],
  },
  {
    id: "B",
    name: "Pull, Hinge & Core",
    ids: ["swing", "gorilla", "halo", "squat", "plank"],
  },
  {
    id: "C",
    name: "Legs, Carry & Strength",
    ids: ["deadlift", "squat", "gorilla", "march", "halo"],
  },
];

export function resolveExercise(base, modifiers = {}) {
  const reps = base.timed ? base.reps : Math.max(3, base.reps + (modifiers.repDelta || 0));
  const seconds = base.timed ? Math.max(15, base.seconds + (modifiers.timeDelta || 0)) : base.seconds;
  const rest = Math.max(10, base.rest + (modifiers.restDelta || 0));
  return { ...base, reps, seconds, rest };
}

export function dayPlan(dayId, modifiers) {
  const day = DAYS.find((item) => item.id === dayId) || DAYS[0];
  return {
    id: day.id,
    name: day.name,
    express: false,
    exercises: day.ids.map((id) => resolveExercise(EXERCISES[id], modifiers)),
  };
}

export function expressPlan(modifiers) {
  const pick = (id, overrides) => resolveExercise({ ...EXERCISES[id], ...overrides }, modifiers);
  return {
    id: "express",
    name: "10-Min Express",
    express: true,
    exercises: [
      pick("swing", { sets: 3, reps: 10, rest: 15, perSide: false }),
      pick("squat", { sets: 3, reps: 8, rest: 15, perSide: false }),
      pick("march", { sets: 2, seconds: 20, rest: 15, perSide: true, timed: true }),
      pick("gorilla", { sets: 2, reps: 6, rest: 15, perSide: true }),
    ],
  };
}

export function formatDose(exercise) {
  if (exercise.timed) {
    return `${exercise.sets} × ${exercise.seconds}s${exercise.perSide ? "/side" : ""}`;
  }
  return `${exercise.sets} × ${exercise.reps}${exercise.perSide ? "/side" : ""}`;
}

export function estimateMinutes(plan, { warmup = true } = {}) {
  let seconds = warmup ? 120 : 0;
  plan.exercises.forEach((exercise, index) => {
    const blocks = exercise.perSide ? exercise.sets * 2 : exercise.sets;
    const work = exercise.timed ? exercise.seconds : exercise.reps * 3.4;
    seconds += blocks * work;
    seconds += Math.max(0, blocks - 1) * exercise.rest;
    if (index < plan.exercises.length - 1) seconds += 12;
  });
  return Math.max(8, Math.round(seconds / 60));
}

export function suggestedDayId(daySessions) {
  return DAYS[daySessions % DAYS.length].id;
}

export function nextAdjustment(modifiers, choice) {
  return applyDifficulty(modifiers, choice);
}

export function figureSrc(kind) {
  return kind === "lock" ? "assets/skeleton-lockout.jpg" : "assets/skeleton-swing.jpg";
}
