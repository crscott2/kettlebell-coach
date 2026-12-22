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
    cameraAngle: "side",
    sets: 3,
    reps: 8,
    seconds: 0,
    rest: 40,
    perSide: false,
    timed: false,
    checks: hingeChecks,
    guide: {
      a: { kicker: "1. HINGE", tag: "Push hips back, chest up", image: "hinge" },
      b: { kicker: "2. STAND", tag: "Stand tall, squeeze glutes", image: "lock" },
    },
    tutorial: {
      camera: "Stand sideways to camera. 4–6 ft away, head to knees in frame.",
      titles: ["Setup & Hinge", "Brace & Mid-Pull", "Drive & Lockout", "Hinge Back Down"],
      steps: [
        "Setup: Bell between your feet. Soft knees, then push your hips back until you can grab the handle with a flat back.",
        "Brace: Pack your lats, brace your trunk, and start the pull with the bell close.",
        "Drive: Push the floor away and stand up. Keep the bell close to your legs the whole way.",
        "Finish: Stand tall with ribs down, then hinge the bell back to the floor.",
      ],
      watch: "Don't round your back or squat the weight up. Hips go back first, then you stand.",
    },
    cues: {
      good: "Neutral spine & strong hinge — drive hips",
      spine: "Neutral spine — keep chest proud",
      depth: "Hinge depth — sit the hips back",
      knees: "Soft knees — don't dive onto the toes",
      lockout: "Lockout — ribs down, glutes on",
      level: "Stay square — don't lean",
    },
    howto: ["Setup & hinge, bell close", "Brace and start the pull", "Stand tall, squeeze glutes", "Hinge the bell back down"],
    doNow: "Hinge hips back with a flat back → Drive the floor away and stand tall",
    phases: { down: "1. Push hips back", bottom: "1. Hinge — grab the bell", up: "2. Stand tall & squeeze glutes", top: "Hinge hips back with a flat back → Drive the floor away and stand tall" },
  },
  squat: {
    id: "squat",
    name: "Goblet Squat",
    detail: "Leg & core strength: chest tall, steady depth",
    pattern: "squat",
    cameraAngle: "side",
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
      a: { kicker: "1. SIT", tag: "Sit between your heels", image: "hinge" },
      b: { kicker: "2. STAND", tag: "Stand tall, chest up", image: "lock" },
    },
    tutorial: {
      camera: "Stand sideways to camera. 4–6 ft away, head to knees in frame.",
      titles: ["Chest Rack", "Hips Back Halfway", "Deep Squat", "Stand Tall"],
      steps: [
        "Setup: Hold the bell at your chest. Feet about shoulder-width, toes slightly out.",
        "Halfway: Send your hips back and down. Chest stays tall as the knees bend.",
        "Depth: Sit down between your heels. Knees track over your toes.",
        "Finish: Drive through your whole foot and stand all the way up.",
      ],
      watch: "Don't let your knees cave in or your chest collapse at the bottom.",
    },
    cues: {
      good: "Chest tall, knees out — own the bottom",
      spine: "Neutral spine — keep chest proud",
      depth: "Sit in — depth without collapsing",
      knees: "Knees track over the midfoot",
      lockout: "Stand tall — glutes finish it",
      level: "Weight even through both feet",
    },
    howto: ["Chest rack, feet set", "Hips back halfway", "Sit down, chest tall", "Stand up, squeeze glutes"],
    doNow: "Hold bell at chest → Sit hips down between knees → Drive tall",
    phases: { down: "1. Sit hips down between knees", bottom: "1. Sit — chest tall", up: "2. Drive tall", top: "Hold bell at chest → Sit hips down between knees → Drive tall" },
  },
  row: {
    id: "row",
    name: "One-Arm Bent-Over Row",
    detail: "Pulling strength: braced core, pull to hip",
    pattern: "row",
    cameraAngle: "side",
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
      a: { kicker: "1. HINGE", tag: "Flat back, arm hangs long", image: "hinge" },
      b: { kicker: "2. PULL", tag: "Pull the bell to your hip", image: "lock" },
    },
    tutorial: {
      camera: "Stand sideways to camera. 4–6 ft away, head to knees in frame.",
      titles: ["Hinge & Hang", "Engage & Start Pull", "Pull to Hip", "Lower Slow"],
      steps: [
        "Setup: Hinge with a flat back. Rest your free hand on a bench or thigh. Let the bell hang long.",
        "Engage: Pack the shoulder and start the pull. Keep the elbow close.",
        "Move: Pull the bell to your hip. Keep that arm close to your side.",
        "Finish: Lower the bell with a long arm. Keep your hips square.",
      ],
      watch: "Don't yank with a rounded back or shrug the shoulder to finish the pull.",
    },
    cues: {
      good: "Braced hinge — pull the bell to the hip",
      spine: "Neutral spine — keep chest proud",
      depth: "Finish the pull at the hip",
      knees: "Soft knees in the hinge",
      lockout: "Reach long without rounding",
      level: "Hips stay square",
    },
    howto: ["Hinge, flat back", "Engage and start the pull", "Pull the bell to your hip", "Lower with a long arm"],
    doNow: "Hinge with a flat back → Pull the bell to your hip → Lower long",
    phases: { down: "1. Pull the bell to your hip", bottom: "1. Finish the pull at the hip", up: "2. Lower with a long arm", top: "Hinge with a flat back → Pull the bell to your hip → Lower long" },
  },
  swing: {
    id: "swing",
    name: "Two-Hand Swing",
    detail: "Hip drive & glutes: snap hips, tight core",
    pattern: "swing",
    cameraAngle: "side",
    sets: 3,
    reps: 10,
    seconds: 0,
    rest: 45,
    perSide: false,
    timed: false,
    checks: hingeChecks,
    guide: {
      a: { kicker: "1. HIKE", tag: "Hike the bell back, hips back", image: "hinge" },
      b: { kicker: "2. FLOAT", tag: "Snap hips, bell floats up", image: "lock" },
    },
    tutorial: {
      camera: "Stand sideways to camera. 4–6 ft away, head to knees in frame.",
      titles: ["Hike High & Back", "Snap Hips Forward", "Float at Chest", "Tame & Hinge"],
      steps: [
        "Setup: Hike the bell back between your legs like a football snap. Soft knees, flat back, chest proud.",
        "Snap: Drive your hips forward hard. The bell starts to float — your arms stay long.",
        "Float: Let the bell rise to about chest height. Stand tall and squeeze your glutes.",
        "Tame: Let the bell fall, then hinge again with a flat back.",
      ],
      watch: "Don't squat down or lift the bell with your arms — snap your hips forward to float it up.",
    },
    cues: {
      good: "Neutral spine & strong hinge — drive hips",
      spine: "Neutral spine — keep chest proud",
      depth: "Hips back — let the bell hike",
      knees: "Soft knees, not a squat",
      lockout: "Snap tall — float, don't heave",
      level: "Shoulders level at lockout",
    },
    howto: ["Hike high and back", "Snap hips forward", "Float at chest", "Tame the bell and hinge"],
    doNow: "Hike bell back between thighs → Snap hips forward to chest height",
    phases: { down: "1. Hinge hips back", bottom: "1. Hinge hips back", up: "2. Snap hips & squeeze glutes!", top: "Hike bell back between thighs → Snap hips forward to chest height" },
  },
  march: {
    id: "march",
    name: "Suitcase Carry / March",
    detail: "Hold one kettlebell at your side and march in place",
    pattern: "march",
    cameraAngle: "front",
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
      a: { kicker: "1. HOLD", tag: "One bell hanging at your side", image: "lock" },
      b: { kicker: "2. MARCH", tag: "Knee up, shoulders level", image: "hinge" },
    },
    tutorial: {
      camera: "Face camera head-on. 4–6 ft away, head to knees in frame.",
      titles: ["Hold the Suitcase", "Lift Left Knee", "Set It Down Soft", "Lift Right Knee"],
      steps: [
        "Hold ONE kettlebell down at your side like a heavy suitcase. Let your free arm hang out slightly, or rest it at your side, for balance.",
        "Stand tall with your shoulders dead level — don't lean toward the weight. Slowly march your left knee up to hip height in place.",
        "Set that foot down softly. Stay tall. The bell keeps hanging at your side like a suitcase.",
        "Lift the other knee — right knee up to hip height — then set it down softly. Switch hands each set!",
      ],
      watch: "Don't lean toward the bell. Keep both shoulders level while you march in place.",
    },
    cues: {
      good: "Stay tall — the bell doesn't get to lean you",
      spine: "Neutral spine — keep chest proud",
      depth: "March in place, tall trunk",
      knees: "Knee lifts, not a collapse",
      lockout: "Ribs down, crown up",
      level: "Level shoulders — don't lean",
    },
    howto: ["Hold one bell like a suitcase", "March left knee to hip height", "Set it down softly, stay level", "March right knee — switch hands each set"],
    doNow: "Hold one bell at your side → March one knee up to hip height → Switch hands each set",
    phases: { down: "March in place — knee to hip height", bottom: "Knee up, shoulders level", up: "Set the foot down softly", top: "Hold one bell at your side → March one knee up to hip height → Switch hands each set" },
  },
  gorilla: {
    id: "gorilla",
    name: "Gorilla Row",
    detail: "Pull from a hinge: flat back, bell to the hip",
    pattern: "row",
    cameraAngle: "side",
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
      a: { kicker: "1. HINGE", tag: "Hips back, flat back", image: "hinge" },
      b: { kicker: "2. ROW", tag: "Row one bell to the hip", image: "lock" },
    },
    tutorial: {
      camera: "Stand sideways to camera. 4–6 ft away, head to knees in frame.",
      titles: ["Wide Flat Hinge", "Drive Elbow Back", "Pull to Ribcage", "Place & Switch"],
      steps: [
        "Setup: Two bells on the floor. Push your hips back, keep a flat back, and let both arms hang.",
        "Drive: Start the row by driving that elbow back. Keep the other bell planted.",
        "Move: Pull the bell to your ribcage. Hips stay square.",
        "Finish: Set that bell down with a long arm, then row the other side.",
      ],
      watch: "Don't twist or round your back to lift the bell.",
    },
    cues: {
      good: "Flat back — row to the hip, not the ego",
      spine: "Neutral spine — keep chest proud",
      depth: "Pull until the bell meets the hip",
      knees: "Knees soft under the hinge",
      lockout: "Set the bell down with a long arm",
      level: "Hips don't twist",
    },
    howto: ["Wide flat hinge over both bells", "Drive the elbow back", "Pull to the ribcage", "Place and switch sides"],
    doNow: "Hinge over both bells → Row one bell to your hip → Set it down",
    phases: { down: "1. Row the bell to your hip", bottom: "1. Bell meets the hip", up: "2. Set it down with a long arm", top: "Hinge over both bells → Row one bell to your hip → Set it down" },
  },
  halo: {
    id: "halo",
    name: "Halo",
    detail: "Shoulders & core: ribs down, circle the bell",
    pattern: "halo",
    cameraAngle: "front",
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
      a: { kicker: "1. TALL", tag: "Stand tall, ribs down", image: "lock" },
      b: { kicker: "2. CIRCLE", tag: "Circle the bell around your head", image: "hinge" },
    },
    tutorial: {
      camera: "Face camera head-on. 4–6 ft away, head to knees in frame.",
      titles: ["Chest Rack", "Wrap Past Ear", "Behind the Neck", "Return to Chest"],
      steps: [
        "Setup: Hold the bell upside down at your chest. Stand tall with ribs down.",
        "Wrap: Circle the bell past your ear. Keep it close to your skull.",
        "Orbit: Continue behind the neck. Ribs stay down, no leaning.",
        "Finish: Bring the bell back to your chest and stay tall. Switch direction on the next set.",
      ],
      watch: "Don't lean or flare your ribs to help the bell around.",
    },
    cues: {
      good: "Ribs down — the bell circles, you don't",
      spine: "Neutral spine — keep chest proud",
      depth: "Close circle, close to the head",
      knees: "Soft knees, quiet feet",
      lockout: "Finish tall between circles",
      level: "Don't side-bend to help the bell",
    },
    howto: ["Chest rack, ribs down", "Wrap past the ear", "Circle behind the neck", "Return to chest"],
    doNow: "Hold the bell at your chest → Circle it slowly around your head → Stay tall",
    phases: { down: "Circle the bell around your head", bottom: "Circle the bell around your head", up: "Circle the bell around your head", top: "Hold the bell at your chest → Circle it slowly around your head → Stay tall" },
  },
  plank: {
    id: "plank",
    name: "Plank Pull-Through",
    detail: "Anti-rotation core: hips quiet, long arms",
    pattern: "plank",
    cameraAngle: "side",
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
      a: { kicker: "1. PLANK", tag: "Body in one long line", image: "hinge" },
      b: { kicker: "2. PULL", tag: "Pull through, hips quiet", image: "lock" },
    },
    tutorial: {
      camera: "Stand sideways to camera. Fit the whole plank in frame.",
      titles: ["High Plank Brace", "Reach Under & Grip", "Pull Bell Across", "Plant & Hold Flat"],
      steps: [
        "Setup: High plank, hands under shoulders, body in one long line from head to heels.",
        "Reach: Reach under and grip the bell. Keep your hips quiet.",
        "Move: Pull the bell through to the other side.",
        "Finish: Plant the hand and hold the plank flat. No rocking.",
      ],
      watch: "Don't pike your hips up or let them sag while you pull the bell through.",
    },
    cues: {
      good: "Long line — pull through without rocking",
      spine: "Neutral spine — keep the ribs tucked",
      depth: "Reach all the way through",
      knees: "Knees down only if you need the scale",
      lockout: "Reset the plank between pulls",
      level: "Hips stay quiet",
    },
    howto: ["High plank brace", "Reach under and grip", "Pull the bell across", "Plant and hold flat"],
    doNow: "Hold a long plank → Pull the bell through → Keep hips quiet",
    phases: { down: "1. Pull the bell through", bottom: "1. Reach all the way through", up: "2. Reset the plank", top: "Hold a long plank → Pull the bell through → Keep hips quiet" },
  },
};

export const WARMUP = [
  {
    id: "hinges",
    name: "Hip Hinges",
    cue: "Push hips straight back, soft knees, stand tall",
    seconds: 30,
    image: "hinge",
    block: "1/4 · Hip Hinges",
    cameraAngle: "side",
    pattern: "hinge",
    exerciseId: "deadlift",
  },
  {
    id: "shoulders",
    name: "Arm Circles",
    cue: "Big slow shoulder circles forward, then back",
    seconds: 30,
    image: "lock",
    block: "2/4 · Arm Circles",
    cameraAngle: "front",
    pattern: "halo",
    exerciseId: "halo",
  },
  {
    id: "sweeps",
    name: "Hamstring Sweeps",
    cue: "Long flat back, sweep hands down your legs and stand tall",
    seconds: 30,
    image: "hinge",
    block: "3/4 · Hamstring Sweeps",
    cameraAngle: "front",
    pattern: "hinge",
    exerciseId: "deadlift",
  },
  {
    id: "pry",
    name: "Deep Squat Pry",
    cue: "Sit deep, chest tall, gently pry the knees out. Heels stay down.",
    seconds: 30,
    image: "lock",
    block: "4/4 · Deep Squat Pry",
    cameraAngle: "front",
    pattern: "squat",
    exerciseId: "squat",
  },
];

export const WARMUP_GUIDE = {
  a: { kicker: "1. HINGE", tag: "Hips back, chest proud", image: "hinge" },
  b: { kicker: "2. STAND", tag: "Stand tall and easy", image: "lock" },
};

export const WARMUP_HOWTO = ["Push hips back, stand tall", "Slow shoulder circles", "Sweep hands down, stand tall", "Sit deep and pry the knees"];

export const WARMUP_TUTORIAL = {
  name: "Warm-Up",
  pattern: "hinge",
  exerciseId: "deadlift",
  cameraAngle: "side",
  camera: "Stand sideways to camera. 4–6 ft away, head to knees in frame.",
  titles: ["Hip Hinges", "Arm Circles", "Hamstring Sweeps", "Deep Squat Pry"],
  steps: [
    "Hip hinges: Soft knees, push your hips back like closing a car door with your butt, chest stays proud.",
    "Arm circles: Ribs heavy, arms wide, slow circles forward, then back. Don't shrug.",
    "Hamstring sweeps: Long spine. Hands sweep down your legs and back up.",
    "Deep squat pry: Sit deep, chest tall, and gently pry the knees out. Heels stay down.",
  ],
  watch: "Don't rush or bounce. If anything pinches, make the move smaller.",
  moves: [
    { pattern: "hinge", exerciseId: "deadlift", cameraAngle: "side", warmupMove: "hinges" },
    { pattern: "halo", exerciseId: "halo", cameraAngle: "front", warmupMove: "shoulders" },
    { pattern: "hinge", exerciseId: "deadlift", cameraAngle: "front", warmupMove: "sweeps" },
    { pattern: "squat", exerciseId: "squat", cameraAngle: "front", warmupMove: "pry" },
  ],
};

export const CAMERA_STANCE = {
  side: "Stand sideways to camera",
  front: "Face camera head-on",
};

export function cameraStanceCopy(angle) {
  return angle === "front" ? CAMERA_STANCE.front : CAMERA_STANCE.side;
}

export function cameraAngleForExercise(exercise) {
  if (!exercise) return "side";
  if (exercise.cameraAngle === "front" || exercise.cameraAngle === "side") return exercise.cameraAngle;
  const id = typeof exercise === "string" ? exercise : exercise.id;
  if (id === "press" || id === "halo" || id === "march") return "front";
  return "side";
}

export function warmupPlan() {
  return {
    id: "warmup",
    name: "Warm-Up",
    express: false,
    warmupOnly: true,
    exercises: [
      resolveExercise({
        ...EXERCISES.deadlift,
        id: "deadlift",
        name: "Warm-Up",
        sets: 1,
        reps: 8,
        rest: 10,
      }, {}),
    ],
  };
}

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

export function singleExercisePlan(exerciseId, modifiers) {
  const base = EXERCISES[exerciseId] || EXERCISES.deadlift;
  return {
    id: `single-${base.id}`,
    name: base.name,
    express: false,
    single: true,
    exercises: [resolveExercise(base, modifiers)],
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

export function estimateMinutes(plan, { warmup = false } = {}) {
  let seconds = warmup ? 120 : 0;
  if (plan && plan.warmupOnly) return 2;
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
  return kind === "lock" ? "assets/demos/deadlift-2.webp" : "assets/demos/swing-2.webp";
}

export function warmupMoveAt(index) {
  return WARMUP[Math.max(0, Math.min(WARMUP.length - 1, index || 0))] || WARMUP[0];
}

export const TUTORIAL_CLIPS = {
  warmup: {
    setup: "warm-01",
    move: "warm-04",
    watch: "warm-09",
    help: "warm-01",
    setupText: "Hip hinges. Soft knees, hips reach back.",
    moveText: "Shoulder openers. Ribs heavy, arms wide.",
    watchText: "Only go as far as the back stays flat.",
    helpText: "Hip hinges, arm circles, then hamstring sweeps. Easy pace.",
  },
  deadlift: {
    setup: "form-knee-01",
    move: "form-hinge-01",
    watch: "form-spine-01",
    help: "form-hinge-04",
    setupText: "Soft knees at the bottom. Don't dive forward.",
    moveText: "Hips back. The knees are just along for the ride.",
    watchText: "Neutral spine. Keep the chest proud.",
    helpText: "Bell close on the way down.",
  },
  squat: {
    setup: "form-knee-02",
    move: "form-brace-01",
    watch: "form-spine-05",
    help: "form-knee-02",
    setupText: "Knees track over the midfoot.",
    moveText: "Brace before you move. Then hinge.",
    watchText: "You're rounding. Pause and stack the ribs.",
    helpText: "Knees track over the midfoot.",
  },
  row: {
    setup: "form-spine-02",
    move: "form-hinge-01",
    watch: "form-spine-05",
    help: "form-spine-02",
    setupText: "Flatten the back before you pull.",
    moveText: "Hips back. The knees are just along for the ride.",
    watchText: "You're rounding. Pause and stack the ribs.",
    helpText: "Flatten the back before you pull.",
  },
  swing: {
    setup: "form-knee-03",
    move: "form-lock-03",
    watch: "form-hinge-01",
    help: "form-lock-03",
    setupText: "That's a squat hiding in a swing. Hinge instead.",
    moveText: "Float the bell with the hips, not the arms.",
    watchText: "Hips back. The knees are just along for the ride.",
    helpText: "Float the bell with the hips, not the arms.",
  },
  march: {
    setup: "form-carry-01",
    move: "form-carry-02",
    watch: "form-spine-04",
    help: "form-carry-01",
    setupText: "Level shoulders. Don't lean into the carry.",
    moveText: "Switch the grip. Same tall trunk.",
    watchText: "Ribs down, crown up.",
    helpText: "Level shoulders. Don't lean into the carry.",
  },
  gorilla: {
    setup: "form-spine-02",
    move: "form-hinge-01",
    watch: "form-spine-05",
    help: "form-spine-02",
    setupText: "Flatten the back before you pull.",
    moveText: "Hips back. The knees are just along for the ride.",
    watchText: "You're rounding. Pause and stack the ribs.",
    helpText: "Flatten the back before you pull.",
  },
  halo: {
    setup: "form-brace-02",
    move: "form-spine-04",
    watch: "form-carry-01",
    help: "form-brace-02",
    setupText: "Shoulders away from the ears.",
    moveText: "Ribs down, crown up.",
    watchText: "Level shoulders. Don't lean into the carry.",
    helpText: "Shoulders away from the ears.",
  },
  plank: {
    setup: "form-plank-01",
    move: "form-plank-02",
    watch: "form-reset-01",
    help: "form-plank-01",
    setupText: "Plank line from crown to heel.",
    moveText: "Hips quiet. Let the arms do the reaching.",
    watchText: "Reset. One clean breath, then the next rep.",
    helpText: "Plank line from crown to heel.",
  },
};
