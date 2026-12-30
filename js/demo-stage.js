/**
 * Photoreal key-frame demo stage.
 * Crossfades studio skeleton stills and paints skull-yellow / emerald emphasis arrows.
 * Active exercises play a silent looping MP4 when the exact exercise id is in VIDEO_DEMO_IDS.
 */

import { textbookDemoJoints, demoJointBounds } from "./demo-anatomy.js";
import { VERSION } from "./engine.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const YELLOW = "#FFD600";
const EMERALD = "#22C55E";
const IVORY = "#F3EDE0";
const IVORY_DIM = "#C9C0B0";
const FADE_MS = 380;

export const VIDEO_DEMO_IDS = new Set([
  "hinges",
  "shoulders",
  "sweeps",
  "pry",
  "deadlift",
  "squat",
  "row",
  "overheadPress",
  "march",
  "halo",
  "plank",
  "twoHandRow",
  "pushup",
  "hornCurl",
  "thruster",
  "trident",
  "russianTwist",
  "woodchop",
  "handToHandCurl",
  "kickback",
  "curlPullover",
  "gobletReverseLunge",
  "floorPress",
  "cleanAndPress",
  "turkishGetUp",
]);

export const SIDE_VIDEO_IDS = new Set([
  "row",
  "march",
  "kickback",
  "woodchop",
  "halo",
]);

export function usesVideoDemo(exerciseId) {
  return VIDEO_DEMO_IDS.has(exerciseId);
}

export function usesSideVideoDemo(exerciseId) {
  return SIDE_VIDEO_IDS.has(exerciseId);
}

export function videoDemoSrc(exerciseId, side) {
  const file = (side === "left" || side === "right") && usesSideVideoDemo(exerciseId)
    ? `assets/videos/${exerciseId}-${side}.mp4`
    : `assets/videos/${exerciseId}.mp4`;
  return `${file}?v=${VERSION}`;
}

export const THUMB_IDS = new Set([
  "deadlift",
  "squat",
  "row",
  "overheadPress",
  "march",
  "halo",
  "plank",
  "twoHandRow",
  "pushup",
  "hornCurl",
  "thruster",
  "trident",
  "russianTwist",
  "woodchop",
  "handToHandCurl",
  "kickback",
  "curlPullover",
  "gobletReverseLunge",
  "floorPress",
  "cleanAndPress",
  "turkishGetUp",
]);

export function videoPosterSrc(exerciseId) {
  if (!THUMB_IDS.has(exerciseId)) return "";
  return `assets/thumbs/${exerciseId}.webp?v=${VERSION}`;
}

export const ANATOMICAL_DEMOS = new Set([
  "pushup",
  "hornCurl",
  "thruster",
  "trident",
  "russianTwist",
  "woodchop",
  "handToHandCurl",
  "kickback",
  "curlPullover",
  "overheadPress",
]);

const FRONT_ANATOMY = new Set(["trident", "russianTwist", "woodchop", "handToHandCurl", "overheadPress"]);

export function usesAnatomicalDemo(exerciseId) {
  return ANATOMICAL_DEMOS.has(exerciseId);
}
export const LIVE_FADE_MS = 100;
export const HALO_FADE_MS = 160;

export const DEMO_HOLD_MS = 1700;
export const GUIDE_HOLD_MS = 4000;
export const DEMO_STEP_COUNT = 4;
export const WARMUP_VIDEO_LOOPS = 3;
export const WARMUP_VIDEO_CLIP_MS = Object.freeze({
  hinges: 4000,
  shoulders: 4000,
  sweeps: 8000,
  pry: 4000,
});
export const WARMUP_VIDEO_HOLD_MS = Object.freeze({
  hinges: WARMUP_VIDEO_CLIP_MS.hinges * WARMUP_VIDEO_LOOPS,
  shoulders: WARMUP_VIDEO_CLIP_MS.shoulders * WARMUP_VIDEO_LOOPS,
  sweeps: WARMUP_VIDEO_CLIP_MS.sweeps * WARMUP_VIDEO_LOOPS,
  pry: WARMUP_VIDEO_CLIP_MS.pry * WARMUP_VIDEO_LOOPS,
});
export const WARMUP_VIDEO_IDS = Object.freeze(["hinges", "shoulders", "sweeps", "pry"]);

export function warmupVideoHoldMs(moveId) {
  return WARMUP_VIDEO_HOLD_MS[moveId] || 0;
}

export function warmupVideoHolds() {
  return WARMUP_VIDEO_IDS.map((id) => warmupVideoHoldMs(id));
}

export function holdPlayback(t, hold = GUIDE_HOLD_MS) {
  const holds = Array.isArray(hold)
    ? hold.map((ms) => Math.max(1, Number(ms) || 1))
    : Array.from({ length: DEMO_STEP_COUNT }, () => Math.max(1, Number(hold) || GUIDE_HOLD_MS));
  const steps = holds.length || DEMO_STEP_COUNT;
  const total = holds.reduce((sum, ms) => sum + ms, 0) || 1;
  const local = ((Number(t) || 0) % total + total) % total;
  let acc = 0;
  let step = 0;
  for (let i = 0; i < steps; i += 1) {
    const ms = holds[i] || 1;
    if (local < acc + ms) {
      return { step: i, phase: (local - acc) / ms, holding: true, holdMs: ms };
    }
    acc += ms;
    step = i;
  }
  const holdMs = holds[step] || 1;
  return { step, phase: 1, holding: true, holdMs };
}

export const DEMO_FILES = [
  "deadlift-1.webp",
  "deadlift-a.webp",
  "deadlift-mid.webp",
  "deadlift-b.webp",
  "deadlift-2.webp",
  "squat-1.webp",
  "squat-mid.webp",
  "squat-b.webp",
  "squat-2.webp",
  "row-1.webp",
  "row-mid.webp",
  "row-b.webp",
  "row-2.webp",
  "swing-1.webp",
  "swing-a.webp",
  "swing-mid.webp",
  "swing-2.webp",
  "march-1.webp",
  "march-a.webp",
  "march-2.webp",
  "march-b.webp",
  "march-mid.webp",
  "halo-1.webp",
  "halo-mid.webp",
  "halo-2.webp",
  "halo-b.webp",
  "plank-1.webp",
  "plank-a.webp",
  "plank-mid.webp",
  "plank-2.webp",
  "warmup-1.webp",
  "warmup-2.webp",
  "warmup-3.webp",
  "warmup-4.webp",
];

export const DEMO_SEQUENCES = {
  deadlift: [
    { file: "deadlift-1.webp", title: "Setup & Hinge" },
    { file: "deadlift-mid.webp", title: "Brace & Mid-Pull" },
    { file: "deadlift-2.webp", title: "Drive & Lockout" },
    { file: "deadlift-mid.webp", title: "Hinge Back Down" },
  ],
  squat: [
    { file: "squat-1.webp", title: "Chest Rack" },
    { file: "squat-mid.webp", title: "Hips Back Halfway" },
    { file: "squat-2.webp", title: "Deep Squat" },
    { file: "squat-1.webp", title: "Stand Tall" },
  ],
  row: [
    { file: "row-1.webp", title: "Hinge & Hang" },
    { file: "row-mid.webp", title: "Engage & Start Pull" },
    { file: "row-2.webp", title: "Pull to Hip" },
    { file: "row-1.webp", title: "Lower Slow" },
  ],
  swing: [
    { file: "swing-1.webp", title: "Hike High & Back" },
    { file: "swing-mid.webp", title: "Snap Hips Forward" },
    { file: "swing-2.webp", title: "Float at Chest" },
    { file: "swing-mid.webp", title: "Tame & Hinge" },
  ],
  march: [
    { file: "march-1.webp", title: "Hold the Suitcase" },
    { file: "march-2.webp", title: "Lift Left Knee" },
    { file: "march-1.webp", title: "Set It Down Soft" },
    { file: "march-mid.webp", title: "Lift Right Knee" },
  ],
  halo: [
    { file: "halo-1.webp", title: "Chest Rack" },
    { file: "halo-mid.webp", title: "Wrap Past Ear" },
    { file: "halo-2.webp", title: "Behind the Neck" },
    { file: "halo-1.webp", title: "Return to Chest" },
  ],
  plank: [
    { file: "plank-1.webp", title: "High Plank Brace" },
    { file: "plank-mid.webp", title: "Reach Under & Grip" },
    { file: "plank-2.webp", title: "Pull Bell Across" },
    { file: "plank-1.webp", title: "Plant & Hold Flat" },
  ],
  warmup: [
    { file: "warmup-1.webp", title: "Hip Hinges" },
    { file: "warmup-2.webp", title: "Arm Circles" },
    { file: "warmup-3.webp", title: "Hamstring Sweeps" },
    { file: "warmup-4.webp", title: "Deep Squat Pry" },
  ],
  twoHandRow: [
    { file: "row-1.webp", title: "Hinge & Hang" },
    { file: "row-mid.webp", title: "Brace & Start Pull" },
    { file: "row-2.webp", title: "Pull to Ribs" },
    { file: "row-1.webp", title: "Lower Slow" },
  ],
  pushup: [
    { file: "", title: "Hands on the Bell", anatomy: true, u: 0 },
    { file: "", title: "Lower as One Piece", anatomy: true, u: 0.33 },
    { file: "", title: "Chest to Bell", anatomy: true, u: 0.5 },
    { file: "", title: "Press Back Up", anatomy: true, u: 0.85 },
  ],
  hornCurl: [
    { file: "", title: "Horns at the Sides", anatomy: true, u: 0 },
    { file: "", title: "Pin the Elbows", anatomy: true, u: 0.28 },
    { file: "", title: "Curl to Chest", anatomy: true, u: 0.5 },
    { file: "", title: "Lower to Long Arms", anatomy: true, u: 0.85 },
  ],
  thruster: [
    { file: "", title: "Goblet Rack", anatomy: true, u: 0 },
    { file: "", title: "Sit to Depth", anatomy: true, u: 0.28 },
    { file: "", title: "Drive Overhead", anatomy: true, u: 0.72 },
    { file: "", title: "Stand Stacked", anatomy: true, u: 0.98 },
  ],
  overheadPress: [
    { file: "", title: "Chest Rack", anatomy: true, u: 0 },
    { file: "", title: "Brace & Press", anatomy: true, u: 0.28 },
    { file: "", title: "Lockout Overhead", anatomy: true, u: 0.5 },
    { file: "", title: "Lower with Control", anatomy: true, u: 0.85 },
  ],
  trident: [
    { file: "", title: "Sit Tall in a Wide V", anatomy: true, u: 0 },
    { file: "", title: "Tap Outside the Right Leg", anatomy: true, u: 0.2 },
    { file: "", title: "Tap Between the Legs", anatomy: true, u: 0.4 },
    { file: "", title: "Tap Outside the Left Leg", anatomy: true, u: 0.6 },
  ],
  russianTwist: [
    { file: "", title: "V-Sit Tall", anatomy: true, u: 0 },
    { file: "", title: "Rotate Left", anatomy: true, u: 0.25 },
    { file: "", title: "Center Reset", anatomy: true, u: 0.5 },
    { file: "", title: "Rotate Right", anatomy: true, u: 0.75 },
  ],
  woodchop: [
    { file: "", title: "Tall Kneel", anatomy: true, u: 0 },
    { file: "", title: "Bell High", anatomy: true, u: 0.2 },
    { file: "", title: "Chop Across", anatomy: true, u: 0.5 },
    { file: "", title: "Reset & Switch", anatomy: true, u: 0.9 },
  ],
  handToHandCurl: [
    { file: "", title: "Stand Tall", anatomy: true, u: 0 },
    { file: "", title: "Curl One Side", anatomy: true, u: 0.25 },
    { file: "", title: "Pass at Chest Height", anatomy: true, u: 0.5 },
    { file: "", title: "Curl the Other Side", anatomy: true, u: 0.75 },
  ],
  kickback: [
    { file: "", title: "Hinge & Brace", anatomy: true, u: 0 },
    { file: "", title: "Elbow High", anatomy: true, u: 0.25 },
    { file: "", title: "Kick Straight Back", anatomy: true, u: 0.5 },
    { file: "", title: "Return & Switch", anatomy: true, u: 0.85 },
  ],
  curlPullover: [
    { file: "", title: "Tall Kneel", anatomy: true, u: 0 },
    { file: "", title: "Curl to Chest", anatomy: true, u: 0.28 },
    { file: "", title: "Extend Behind Head", anatomy: true, u: 0.62 },
    { file: "", title: "Return Down", anatomy: true, u: 0.95 },
  ],
};

export const LIVE_LOOPS = {
  deadlift: {
    holdMs: 300,
    fadeMs: LIVE_FADE_MS,
    frames: [
      { file: "deadlift-1.webp", overlay: 0, holdMs: 340, phase: "hold" },
      { file: "deadlift-a.webp", overlay: 0, holdMs: 250, phase: "eccentric" },
      { file: "deadlift-mid.webp", overlay: 1, holdMs: 280, phase: "eccentric" },
      { file: "deadlift-b.webp", overlay: 1, holdMs: 230, phase: "eccentric" },
      { file: "deadlift-2.webp", overlay: 2, holdMs: 360, phase: "hold" },
      { file: "deadlift-b.webp", overlay: 3, holdMs: 210, phase: "concentric" },
      { file: "deadlift-mid.webp", overlay: 3, holdMs: 250, phase: "eccentric" },
      { file: "deadlift-a.webp", overlay: 3, holdMs: 230, phase: "eccentric" },
    ],
  },
  squat: {
    holdMs: 400,
    fadeMs: LIVE_FADE_MS,
    frames: [
      { file: "squat-1.webp", overlay: 0, holdMs: 360, phase: "hold" },
      { file: "squat-mid.webp", overlay: 1, holdMs: 300, phase: "eccentric" },
      { file: "squat-b.webp", overlay: 1, holdMs: 280, phase: "eccentric" },
      { file: "squat-2.webp", overlay: 2, holdMs: 420, phase: "hold" },
      { file: "squat-b.webp", overlay: 3, holdMs: 240, phase: "concentric" },
      { file: "squat-mid.webp", overlay: 3, holdMs: 280, phase: "concentric" },
    ],
  },
  row: {
    holdMs: 350,
    fadeMs: LIVE_FADE_MS,
    frames: [
      { file: "row-1.webp", overlay: 0, holdMs: 340, phase: "hold" },
      { file: "row-mid.webp", overlay: 1, holdMs: 260, phase: "concentric" },
      { file: "row-b.webp", overlay: 1, holdMs: 240, phase: "concentric" },
      { file: "row-2.webp", overlay: 2, holdMs: 320, phase: "hold" },
      { file: "row-b.webp", overlay: 3, holdMs: 280, phase: "eccentric" },
      { file: "row-mid.webp", overlay: 3, holdMs: 300, phase: "eccentric" },
    ],
  },
  swing: {
    holdMs: 265,
    fadeMs: LIVE_FADE_MS,
    frames: [
      { file: "swing-1.webp", overlay: 0, holdMs: 250, phase: "eccentric" },
      { file: "swing-a.webp", overlay: 1, holdMs: 170, phase: "concentric" },
      { file: "swing-mid.webp", overlay: 1, holdMs: 160, phase: "concentric" },
      { file: "swing-2.webp", overlay: 2, holdMs: 280, phase: "hold" },
      { file: "swing-mid.webp", overlay: 3, holdMs: 190, phase: "eccentric" },
      { file: "swing-a.webp", overlay: 3, holdMs: 180, phase: "eccentric" },
    ],
  },
  march: {
    holdMs: 275,
    fadeMs: LIVE_FADE_MS,
    frames: [
      { file: "march-1.webp", overlay: 0, holdMs: 260, phase: "hold" },
      { file: "march-a.webp", overlay: 1, holdMs: 220, phase: "concentric" },
      { file: "march-2.webp", overlay: 1, holdMs: 280, phase: "hold" },
      { file: "march-a.webp", overlay: 2, holdMs: 220, phase: "eccentric" },
      { file: "march-1.webp", overlay: 2, holdMs: 240, phase: "hold" },
      { file: "march-b.webp", overlay: 3, holdMs: 220, phase: "concentric" },
      { file: "march-mid.webp", overlay: 3, holdMs: 280, phase: "hold" },
      { file: "march-b.webp", overlay: 0, holdMs: 220, phase: "eccentric" },
    ],
  },
  halo: {
    holdMs: 500,
    fadeMs: HALO_FADE_MS,
    frames: [
      { file: "halo-1.webp", overlay: 0, holdMs: 420, phase: "hold" },
      { file: "halo-mid.webp", overlay: 1, holdMs: 460, phase: "concentric" },
      { file: "halo-2.webp", overlay: 2, holdMs: 480, phase: "hold" },
      { file: "halo-b.webp", overlay: 3, holdMs: 460, phase: "eccentric" },
    ],
  },
  plank: {
    holdMs: 400,
    fadeMs: LIVE_FADE_MS,
    frames: [
      { file: "plank-1.webp", overlay: 0, holdMs: 380, phase: "hold" },
      { file: "plank-a.webp", overlay: 1, holdMs: 280, phase: "concentric" },
      { file: "plank-mid.webp", overlay: 1, holdMs: 300, phase: "concentric" },
      { file: "plank-2.webp", overlay: 2, holdMs: 340, phase: "hold" },
      { file: "plank-mid.webp", overlay: 3, holdMs: 300, phase: "eccentric" },
      { file: "plank-a.webp", overlay: 3, holdMs: 280, phase: "eccentric" },
    ],
  },
  warmup: {
    holdMs: DEMO_HOLD_MS,
    fadeMs: FADE_MS,
    frames: [
      { file: "warmup-1.webp", overlay: 0, holdMs: DEMO_HOLD_MS, phase: "hold" },
      { file: "warmup-2.webp", overlay: 1, holdMs: DEMO_HOLD_MS, phase: "hold" },
      { file: "warmup-3.webp", overlay: 2, holdMs: DEMO_HOLD_MS, phase: "hold" },
      { file: "warmup-4.webp", overlay: 3, holdMs: DEMO_HOLD_MS, phase: "hold" },
    ],
  },
  twoHandRow: {
    holdMs: 350,
    fadeMs: LIVE_FADE_MS,
    frames: [
      { file: "row-1.webp", overlay: 0, holdMs: 340, phase: "hold" },
      { file: "row-mid.webp", overlay: 1, holdMs: 260, phase: "concentric" },
      { file: "row-b.webp", overlay: 1, holdMs: 240, phase: "concentric" },
      { file: "row-2.webp", overlay: 2, holdMs: 320, phase: "hold" },
      { file: "row-b.webp", overlay: 3, holdMs: 280, phase: "eccentric" },
      { file: "row-mid.webp", overlay: 3, holdMs: 300, phase: "eccentric" },
    ],
  },
};

const preloaded = new Map();

function demoSrc(file) {
  return `assets/demos/${file}`;
}

function anatomyLoop(exerciseId) {
  return {
    holdMs: 320,
    fadeMs: LIVE_FADE_MS,
    anatomy: true,
    frames: [0, 1, 2, 3, 4, 5, 6, 7].map((index) => ({
      file: "",
      overlay: index % 4,
      holdMs: 280,
      phase: index % 2 === 0 ? "hold" : "concentric",
      u: index / 8,
      anatomy: true,
    })),
  };
}

export function demoSequence(exerciseId) {
  return DEMO_SEQUENCES[exerciseId] || DEMO_SEQUENCES.deadlift;
}

export function demoFrame(exerciseId, step) {
  const sequence = demoSequence(exerciseId);
  return sequence[Math.max(0, Math.min(sequence.length - 1, step || 0))] || sequence[0];
}

export function liveLoop(exerciseId) {
  if (LIVE_LOOPS[exerciseId]) return LIVE_LOOPS[exerciseId];
  if (usesAnatomicalDemo(exerciseId)) return anatomyLoop(exerciseId);
  return LIVE_LOOPS.deadlift;
}

export function liveFrame(exerciseId, index) {
  const loop = liveLoop(exerciseId);
  const count = loop.frames.length;
  const wrapped = ((Number(index) || 0) % count + count) % count;
  return loop.frames[wrapped];
}

function frameHold(loop, frame) {
  return Math.max(80, Number(frame && frame.holdMs) || loop.holdMs || 300);
}

export function liveLoopDuration(exerciseId) {
  const loop = liveLoop(exerciseId);
  return loop.frames.reduce((sum, frame) => sum + frameHold(loop, frame), 0);
}

export function livePlayback(t, exerciseId) {
  const loop = liveLoop(exerciseId);
  const frames = loop.frames;
  const holds = frames.map((frame) => frameHold(loop, frame));
  const total = holds.reduce((sum, hold) => sum + hold, 0) || 1;
  const local = ((t % total) + total) % total;
  let acc = 0;
  let index = 0;
  for (let i = 0; i < frames.length; i += 1) {
    if (local < acc + holds[i]) {
      index = i;
      break;
    }
    acc += holds[i];
    index = i;
  }
  const hold = holds[index];
  const phase = hold ? (local - acc) / hold : 0;
  const nextIndex = (index + 1) % frames.length;
  const dissolveStart = frames[index].phase === "hold" ? 0.62 : 0.48;
  const blend = phase <= dissolveStart ? 0 : Math.min(1, (phase - dissolveStart) / Math.max(0.08, 1 - dissolveStart));
  return {
    index,
    nextIndex,
    holdMs: hold,
    fadeMs: loop.fadeMs,
    frame: frames[index],
    next: frames[nextIndex],
    phase,
    blend,
    motion: frames[index].phase || "hold",
  };
}

export function demoStepTitle(exerciseId, step) {
  return demoFrame(exerciseId, step).title;
}

function rememberImage(file) {
  if (preloaded.has(file)) return preloaded.get(file);
  const image = new Image();
  image.decoding = "async";
  image.src = demoSrc(file);
  preloaded.set(file, image);
  return image;
}

export function preloadDemoFrames() {
  for (const file of DEMO_FILES) rememberImage(file);
}

export function exerciseDemoFiles(exerciseId) {
  const files = new Set();
  for (const frame of liveLoop(exerciseId).frames) if (frame.file) files.add(frame.file);
  for (const frame of demoSequence(exerciseId)) if (frame.file) files.add(frame.file);
  return [...files];
}

export function preloadExerciseFrames(exerciseId) {
  const jobs = exerciseDemoFiles(exerciseId).map((file) => {
    const image = rememberImage(file);
    if (image.complete && image.naturalWidth) {
      if (typeof image.decode === "function") return image.decode().catch(() => image);
      return Promise.resolve(image);
    }
    return new Promise((resolve) => {
      const done = () => resolve(image);
      image.addEventListener("load", done, { once: true });
      image.addEventListener("error", done, { once: true });
    }).then((ready) => (typeof ready.decode === "function" ? ready.decode().catch(() => ready) : ready));
  });
  return Promise.all(jobs);
}

function svg(tag, attrs = {}, kids = []) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue;
    node.setAttribute(key, String(value));
  }
  for (const kid of kids) {
    if (kid) node.append(kid);
  }
  return node;
}

function stroke(color, width = 1.7) {
  return {
    fill: "none",
    stroke: color,
    "stroke-width": width,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  };
}

function head(x, y, angle, color) {
  const size = 3.4;
  const left = angle + Math.PI * 0.82;
  const right = angle - Math.PI * 0.82;
  const points = [
    `${x},${y}`,
    `${x + Math.cos(left) * size},${y + Math.sin(left) * size}`,
    `${x + Math.cos(right) * size},${y + Math.sin(right) * size}`,
  ].join(" ");
  return svg("polygon", { points, fill: color, stroke: color, "stroke-width": "0.4", "stroke-linejoin": "round" });
}

function lineArrow(x1, y1, x2, y2, color = YELLOW, width = 1.8) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const tipX = x2 - Math.cos(angle) * 1.1;
  const tipY = y2 - Math.sin(angle) * 1.1;
  return [
    svg("line", { x1, y1, x2: tipX, y2: tipY, ...stroke(color, width) }),
    head(x2, y2, angle, color),
  ];
}

function guideLine(x1, y1, x2, y2, color = YELLOW, width = 1.55) {
  return [svg("line", { x1, y1, x2, y2, ...stroke(color, width) })];
}

function curveArrow(d, tipX, tipY, angle, color = YELLOW, width = 1.8) {
  return [
    svg("path", { d, ...stroke(color, width) }),
    head(tipX, tipY, angle, color),
  ];
}

function arc(d, color = YELLOW, width = 1.7) {
  return [svg("path", { d, ...stroke(color, width) })];
}

function overlayParts(exerciseId, step) {
  const key = `${exerciseId}:${step}`;
  switch (key) {
    case "deadlift:0":
      return [
        ...guideLine(58, 30, 40, 46),
        ...lineArrow(38, 47, 26, 49),
      ];
    case "deadlift:1":
      return [
        ...guideLine(62, 28, 42, 44),
        ...lineArrow(64, 68, 64, 50),
      ];
    case "deadlift:2":
      return lineArrow(64, 70, 64, 48);
    case "deadlift:3":
      return lineArrow(46, 42, 38, 56);
    case "squat:0":
      return lineArrow(70, 40, 70, 28);
    case "squat:1":
      return [
        ...guideLine(48, 34, 38, 50),
        ...lineArrow(72, 50, 72, 64),
      ];
    case "squat:2":
      return [
        ...guideLine(46, 32, 40, 52),
        ...lineArrow(74, 48, 74, 64),
      ];
    case "squat:3":
      return lineArrow(64, 62, 64, 42);
    case "row:0":
      return guideLine(62, 30, 40, 46);
    case "row:1":
      return curveArrow("M 58 62 C 54 56, 50 50, 48 44", 48, 42, -1.85);
    case "row:2":
      return curveArrow("M 58 58 C 50 56, 44 50, 42 42", 42, 40, -1.9);
    case "row:3":
      return lineArrow(54, 48, 58, 68);
    case "swing:0":
      return lineArrow(50, 58, 36, 64);
    case "swing:1":
      return [
        ...lineArrow(48, 58, 62, 52),
        ...curveArrow("M 62 62 C 70 56, 76 50, 78 44", 78, 42, -0.7),
      ];
    case "swing:2":
      return [
        ...curveArrow("M 58 70 C 70 62, 78 50, 76 38", 76, 36, -1.35),
        ...lineArrow(48, 58, 60, 54),
      ];
    case "swing:3":
      return curveArrow("M 76 46 C 68 54, 58 62, 48 66", 46, 68, 2.45);
    case "march:0":
      return [
        ...guideLine(30, 26, 70, 26, EMERALD, 2.5),
        ...lineArrow(74, 46, 74, 70, YELLOW, 2.4),
      ];
    case "march:1":
      return [
        ...guideLine(30, 26, 70, 26, EMERALD, 2.5),
        ...lineArrow(26, 46, 26, 70, YELLOW, 2.4),
        ...lineArrow(64, 74, 62, 50, YELLOW, 2.6),
      ];
    case "march:2":
      return [
        ...guideLine(30, 26, 70, 26, EMERALD, 2.5),
        ...lineArrow(74, 46, 74, 70, YELLOW, 2.4),
      ];
    case "march:3":
      return [
        ...guideLine(30, 26, 70, 26, EMERALD, 2.5),
        ...lineArrow(26, 46, 26, 70, YELLOW, 2.4),
        ...lineArrow(36, 74, 38, 50, YELLOW, 2.6),
      ];
    case "halo:0":
      return [
        ...lineArrow(38, 42, 44, 38),
        ...lineArrow(62, 42, 56, 38),
      ];
    case "halo:1":
      return curveArrow("M 42 34 C 28 28, 26 16, 40 14", 42, 14, -0.2);
    case "halo:2":
      return curveArrow("M 64 16 C 80 18, 80 32, 66 34", 66, 35, 1.85);
    case "halo:3":
      return [
        ...lineArrow(38, 42, 44, 38),
        ...lineArrow(62, 42, 56, 38),
      ];
    case "plank:0":
      return guideLine(20, 68, 74, 42, EMERALD, 1.7);
    case "plank:1":
      return [
        ...guideLine(20, 68, 74, 42, EMERALD, 1.7),
        ...lineArrow(48, 62, 52, 72),
      ];
    case "plank:2":
      return lineArrow(42, 68, 68, 66);
    case "plank:3":
      return guideLine(20, 68, 74, 42, EMERALD, 1.7);
    case "warmup:0":
      return lineArrow(46, 52, 34, 56);
    case "warmup:1":
      return [
        ...arc("M 22 28 C 16 18, 18 40, 26 36"),
        ...arc("M 78 28 C 84 18, 82 40, 74 36"),
      ];
    case "warmup:2":
      return curveArrow("M 62 42 C 66 54, 68 66, 66 78", 66, 80, 1.45);
    case "warmup:3":
      return [
        ...lineArrow(28, 62, 18, 70, EMERALD),
        ...lineArrow(72, 62, 82, 70, EMERALD),
        ...lineArrow(50, 58, 50, 72),
      ];
    case "twoHandRow:0":
      return guideLine(62, 30, 40, 46);
    case "twoHandRow:1":
      return curveArrow("M 58 62 C 54 56, 50 50, 48 44", 48, 42, -1.85);
    case "twoHandRow:2":
      return curveArrow("M 58 58 C 50 56, 44 50, 42 42", 42, 40, -1.9);
    case "twoHandRow:3":
      return lineArrow(54, 48, 58, 68);
    case "pushup:0":
      return guideLine(18, 62, 78, 48, EMERALD, 1.7);
    case "pushup:1":
      return lineArrow(50, 42, 50, 58);
    case "pushup:2":
      return lineArrow(50, 40, 50, 60);
    case "pushup:3":
      return lineArrow(50, 58, 50, 40);
    case "hornCurl:0":
    case "handToHandCurl:0":
      return lineArrow(62, 62, 62, 42);
    case "hornCurl:1":
    case "handToHandCurl:1":
      return lineArrow(62, 58, 58, 40);
    case "hornCurl:2":
    case "handToHandCurl:2":
      return lineArrow(58, 48, 54, 34);
    case "hornCurl:3":
    case "handToHandCurl:3":
      return lineArrow(54, 36, 62, 62);
    case "thruster:0":
      return lineArrow(70, 40, 70, 28);
    case "thruster:1":
      return lineArrow(72, 50, 72, 64);
    case "thruster:2":
      return lineArrow(64, 48, 64, 22);
    case "thruster:3":
      return [
        ...lineArrow(64, 40, 64, 18),
        ...guideLine(46, 28, 46, 52, EMERALD, 1.6),
      ];
    case "trident:0":
      return guideLine(32, 30, 68, 30, EMERALD, 2);
    case "trident:1":
      return curveArrow("M 50 48 C 62 52, 70 62, 74 72", 76, 74, 0.6);
    case "trident:2":
      return lineArrow(50, 48, 50, 74);
    case "trident:3":
      return curveArrow("M 50 48 C 38 52, 30 62, 26 72", 24, 74, 2.5);
    case "russianTwist:0":
      return guideLine(32, 30, 68, 30, EMERALD, 2);
    case "russianTwist:1":
      return curveArrow("M 58 40 C 46 38, 36 42, 30 48", 28, 50, 2.4);
    case "russianTwist:2":
      return lineArrow(36, 46, 50, 42);
    case "russianTwist:3":
      return curveArrow("M 42 40 C 54 38, 64 42, 70 48", 72, 50, 0.7);
    case "woodchop:0":
      return lineArrow(68, 22, 68, 36);
    case "woodchop:1":
      return lineArrow(70, 24, 62, 34);
    case "woodchop:2":
      return curveArrow("M 68 28 C 60 40, 48 52, 36 64", 34, 66, 2.3);
    case "woodchop:3":
      return lineArrow(36, 62, 68, 26);
    case "kickback:0":
      return guideLine(62, 30, 40, 46);
    case "kickback:1":
      return lineArrow(52, 46, 58, 40);
    case "kickback:2":
      return lineArrow(54, 44, 72, 40);
    case "kickback:3":
      return lineArrow(70, 40, 54, 46);
    case "curlPullover:0":
      return lineArrow(60, 62, 60, 44);
    case "curlPullover:1":
      return lineArrow(58, 50, 54, 34);
    case "curlPullover:2":
      return curveArrow("M 54 34 C 50 24, 48 18, 52 14", 52, 12, -1.4);
    case "curlPullover:3":
      return lineArrow(52, 16, 60, 60);
    default:
      return [];
  }
}

const ANATOMY_EDGES = [
  [0, 3], [0, 4], [3, 4], [3, 5], [5, 7], [4, 6], [6, 8],
  [3, 9], [4, 10], [9, 10], [9, 11], [11, 13], [10, 12], [12, 14],
  [13, 15], [14, 16],
];

function projectJoint(joint, front) {
  const [x, y, z = 0] = joint;
  return front ? { x, y } : { x: z, y };
}

function drawAnatomy(canvas, exerciseId, u) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const size = Math.max(160, Math.round(canvas.clientWidth || canvas.width || 320));
  if (canvas.width !== size || canvas.height !== size) {
    canvas.width = size;
    canvas.height = size;
  }
  ctx.clearRect(0, 0, size, size);
  const joints = textbookDemoJoints(exerciseId, u);
  const bounds = demoJointBounds(joints);
  const front = FRONT_ANATOMY.has(exerciseId);
  const pts = joints.map((joint) => projectJoint(joint, front));
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const point of pts) {
    minX = Math.min(minX, point.x);
    maxX = Math.max(maxX, point.x);
    minY = Math.min(minY, point.y);
    maxY = Math.max(maxY, point.y);
  }
  const pad = size * 0.16;
  const spanX = Math.max(0.2, maxX - minX);
  const spanY = Math.max(0.2, maxY - minY);
  const scale = Math.min((size - pad * 2) / spanX, (size - pad * 2) / spanY);
  const ox = (size - spanX * scale) / 2 - minX * scale;
  const oy = (size - spanY * scale) / 2 - minY * scale + size * 0.02;
  const map = (point) => ({ x: point.x * scale + ox, y: point.y * scale + oy });
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.shadowColor = "rgba(243, 237, 224, 0.28)";
  ctx.shadowBlur = 10;
  const mapped = pts.map(map);
  const bone = (a, b, width) => {
    ctx.strokeStyle = IVORY;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(mapped[a].x, mapped[a].y);
    ctx.lineTo(mapped[b].x, mapped[b].y);
    ctx.stroke();
  };
  const torsoW = Math.max(10, size * 0.055);
  ctx.fillStyle = "rgba(243, 237, 224, 0.16)";
  ctx.beginPath();
  ctx.moveTo(mapped[3].x, mapped[3].y);
  ctx.lineTo(mapped[4].x, mapped[4].y);
  ctx.lineTo(mapped[10].x, mapped[10].y);
  ctx.lineTo(mapped[9].x, mapped[9].y);
  ctx.closePath();
  ctx.fill();
  bone(3, 4, torsoW * 0.55);
  bone(9, 10, torsoW * 0.7);
  bone(3, 9, torsoW * 0.42);
  bone(4, 10, torsoW * 0.42);
  bone(3, 5, Math.max(5, size * 0.028));
  bone(5, 7, Math.max(4.2, size * 0.022));
  bone(4, 6, Math.max(5, size * 0.028));
  bone(6, 8, Math.max(4.2, size * 0.022));
  bone(9, 11, Math.max(6, size * 0.032));
  bone(11, 13, Math.max(5, size * 0.026));
  bone(10, 12, Math.max(6, size * 0.032));
  bone(12, 14, Math.max(5, size * 0.026));
  bone(13, 15, Math.max(3.4, size * 0.016));
  bone(14, 16, Math.max(3.4, size * 0.016));
  ctx.fillStyle = IVORY;
  for (const index of [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]) {
    ctx.beginPath();
    ctx.arc(mapped[index].x, mapped[index].y, Math.max(2.4, size * 0.012), 0, Math.PI * 2);
    ctx.fill();
  }
  const head = mapped[0];
  ctx.beginPath();
  ctx.ellipse(head.x, head.y, Math.max(9, size * 0.046), Math.max(11, size * 0.056), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1A1C1E";
  ctx.beginPath();
  ctx.ellipse(head.x - size * 0.012, head.y - size * 0.004, size * 0.008, size * 0.01, 0, 0, Math.PI * 2);
  ctx.ellipse(head.x + size * 0.012, head.y - size * 0.004, size * 0.008, size * 0.01, 0, 0, Math.PI * 2);
  ctx.fill();
  const leftWrist = mapped[7];
  const rightWrist = mapped[8];
  const bellX = (leftWrist.x + rightWrist.x) / 2;
  const bellY = (leftWrist.y + rightWrist.y) / 2 + size * 0.028;
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#9AA3AB";
  ctx.beginPath();
  ctx.arc(bellX, bellY, Math.max(9, size * 0.046), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = IVORY_DIM;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(bellX, bellY - size * 0.032, Math.max(5.5, size * 0.026), Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  ctx.shadowBlur = 0;
  void bounds;
}

function paintOverlay(overlay, exerciseId, step, phase = 1) {
  overlay.replaceChildren();
  const group = svg("g", { class: "demo-arrow-group" }, overlayParts(exerciseId, step));
  overlay.append(group);
  animateOverlay(group, phase);
}

function animateOverlay(group, phase) {
  const t = Math.max(0, Math.min(1, Number(phase) || 0));
  const nodes = [...group.querySelectorAll("line, path")];
  nodes.forEach((node, index) => {
    const delay = Math.min(0.28, index * 0.08);
    const local = Math.max(0, Math.min(1, (t - delay) / Math.max(0.2, 1 - delay)));
    node.setAttribute("pathLength", "1");
    node.setAttribute("stroke-dasharray", "1");
    node.setAttribute("stroke-dashoffset", String(1 - local));
    node.setAttribute("opacity", String(0.35 + local * 0.65));
  });
  group.querySelectorAll("polygon").forEach((node) => {
    node.setAttribute("opacity", t > 0.72 ? "1" : String(Math.max(0, (t - 0.45) / 0.27)));
  });
}

function setImage(img, file) {
  const src = demoSrc(file);
  if (img.getAttribute("src") !== src) img.setAttribute("src", src);
  img.dataset.file = file;
}

function armDemoVideo(video) {
  if (!video) return video;
  video.muted = true;
  video.defaultMuted = true;
  video.loop = true;
  video.autoplay = true;
  video.playsInline = true;
  video.controls = false;
  video.disablePictureInPicture = true;
  video.preload = "auto";
  video.setAttribute("muted", "");
  video.setAttribute("playsinline", "");
  video.setAttribute("playsInline", "");
  video.setAttribute("webkit-playsinline", "");
  video.setAttribute("autoplay", "");
  video.setAttribute("loop", "");
  video.setAttribute("preload", "auto");
  video.setAttribute("disablepictureinpicture", "");
  return video;
}

function createDemoVideo() {
  const video = document.createElement("video");
  video.className = "demo-video";
  video.setAttribute("aria-hidden", "true");
  video.setAttribute("tabindex", "-1");
  armDemoVideo(video);
  bindDemoVideoPlayback(video);
  bindTapPlayRetry();
  return video;
}

let tapPlayRetryBound = false;

function demoVideoVisible(video) {
  if (!video || !video.isConnected) return false;
  if (video.ownerDocument && video.ownerDocument.hidden) return false;
  const rect = video.getBoundingClientRect();
  return rect.width > 1 && rect.height > 1;
}

function retryVisibleDemoVideos() {
  if (typeof document === "undefined") return;
  document.querySelectorAll("video.demo-video.is-on").forEach((node) => {
    if (node.paused) playDemoVideo(node, { fromTap: true });
  });
}

function bindTapPlayRetry() {
  if (tapPlayRetryBound || typeof document === "undefined") return;
  tapPlayRetryBound = true;
  document.addEventListener("pointerdown", retryVisibleDemoVideos, { capture: true, passive: true });
  document.addEventListener("touchstart", retryVisibleDemoVideos, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) retryVisibleDemoVideos();
  });
  window.addEventListener("pageshow", retryVisibleDemoVideos);
}

function playDemoVideo(video, options = {}) {
  if (!video) return;
  armDemoVideo(video);
  bindTapPlayRetry();
  if (!video.classList.contains("is-on") && !options.fromTap) return;
  if (!options.fromTap && !demoVideoVisible(video)) {
    const tries = Number(options.tries) || 0;
    if (tries >= 12 || video.dataset.playWait === "1") return;
    video.dataset.playWait = "1";
    const resumeWhenVisible = () => {
      delete video.dataset.playWait;
      if (video.classList.contains("is-on")) playDemoVideo(video, { tries: tries + 1 });
    };
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(resumeWhenVisible);
    else resumeWhenVisible();
    return;
  }
  const attempt = video.play();
  if (attempt && typeof attempt.catch === "function") {
    attempt.catch(() => {
      bindTapPlayRetry();
      const tries = Number(options.tries) || 0;
      if (tries >= 8) return;
      window.setTimeout(() => {
        if (video.classList.contains("is-on") && video.paused) playDemoVideo(video, { tries: tries + 1, fromTap: options.fromTap });
      }, 180 + tries * 120);
    });
  }
}

function bindDemoVideoPlayback(video) {
  if (!video || video.dataset.playBound === "1") return;
  video.dataset.playBound = "1";
  const resume = () => {
    if (!video.classList.contains("is-on")) return;
    playDemoVideo(video);
  };
  video.addEventListener("loadeddata", resume);
  video.addEventListener("canplay", resume);
  video.addEventListener("pause", () => {
    if (!video.classList.contains("is-on") || video.ended) return;
    playDemoVideo(video);
  });
}

export function resumeDemoVideo(view) {
  if (!view || !view.video) return;
  if (view.root && view.root.classList.contains("is-video")) view.video.classList.add("is-on");
  if (!view.video.classList.contains("is-on")) return;
  playDemoVideo(view.video);
}

function hideDemoVideo(view) {
  if (!view || !view.root) return;
  view.root.classList.remove("is-video");
  if (view.video) {
    view.video.classList.remove("is-on");
    view.video.pause();
  }
}

function bindDemoVideoErrors(view) {
  if (!view || !view.video || view.video.dataset.bound === "1") return;
  view.video.dataset.bound = "1";
  view.video.addEventListener("error", () => {
    const failedId = view.videoId;
    const failedSide = view.videoSide;
    if (!view.videoFailed) view.videoFailed = new Set();
    if (!view.videoSideFailed) view.videoSideFailed = new Set();
    if ((failedSide === "left" || failedSide === "right") && failedId) {
      view.videoSideFailed.add(`${failedId}:${failedSide}`);
      showVideoDemo(view, failedId, "", view.videoFallback);
      return;
    }
    if (failedId) view.videoFailed.add(failedId);
    hideDemoVideo(view);
    if (typeof view.videoFallback === "function") view.videoFallback();
  });
}

function showVideoDemo(view, videoId, side, fallback) {
  if (!view.video) {
    view.video = createDemoVideo();
    const stack = view.root.querySelector(".demo-frame-stack");
    if (stack) stack.append(view.video);
    else view.root.append(view.video);
  }
  bindDemoVideoErrors(view);
  bindDemoVideoPlayback(view.video);
  const video = view.video;
  armDemoVideo(video);
  const useSide = (side === "left" || side === "right")
    && usesSideVideoDemo(videoId)
    && !(view.videoSideFailed && view.videoSideFailed.has(`${videoId}:${side}`));
  const src = videoDemoSrc(videoId, useSide ? side : "");
  const poster = videoPosterSrc(videoId);
  view.videoId = videoId;
  view.videoSide = useSide ? side : "";
  view.videoFallback = fallback;
  view.root.classList.add("is-video");
  view.root.classList.remove("is-anatomy");
  if (view.anatomy) view.anatomy.classList.remove("is-on");
  view.imgA.classList.remove("is-on");
  view.imgB.classList.remove("is-on");
  view.imgA.style.opacity = "0";
  view.imgB.style.opacity = "0";
  if (view.overlay) view.overlay.replaceChildren();
  video.classList.add("is-on");
  if (poster) {
    if (video.getAttribute("poster") !== poster) video.setAttribute("poster", poster);
  } else {
    video.removeAttribute("poster");
  }
  if (video.getAttribute("src") !== src) {
    video.setAttribute("src", src);
    video.load();
    armDemoVideo(video);
  }
  playDemoVideo(video);
  view.exerciseId = videoId;
  view.file = useSide ? `video:${videoId}:${side}` : `video:${videoId}`;
  view.nextFile = "";
  view.root.dataset.exercise = videoId;
  view.root.dataset.frame = view.file;
  view.root.dataset.video = "1";
  if (useSide) view.root.dataset.side = side;
  else delete view.root.dataset.side;
  delete view.root.dataset.anatomy;
  return view;
}

export function createDemoStage(options = {}) {
  const imgA = document.createElement("img");
  const imgB = document.createElement("img");
  imgA.className = "demo-frame is-on";
  imgB.className = "demo-frame";
  imgA.alt = "";
  imgB.alt = "";
  imgA.decoding = "async";
  imgB.decoding = "async";
  imgA.draggable = false;
  imgB.draggable = false;
  const overlay = svg("svg", {
    class: "demo-arrows",
    viewBox: "0 0 100 100",
    preserveAspectRatio: "xMidYMid meet",
    "aria-hidden": "true",
  });
  const anatomy = document.createElement("canvas");
  anatomy.className = "demo-anatomy";
  anatomy.setAttribute("aria-hidden", "true");
  const video = createDemoVideo();
  const stack = document.createElement("div");
  stack.className = "demo-frame-stack";
  stack.append(imgA, imgB, anatomy, overlay, video);
  const root = document.createElement("div");
  root.className = `demo-stage${options.compact ? " is-compact" : ""}${options.flipbook ? " is-flipbook" : ""}`;
  root.setAttribute("aria-label", options.label || "Exercise demo");
  if (options.flipbook) {
    root.style.setProperty("--demo-fade", `${LIVE_FADE_MS}ms`);
    root.classList.add("is-blend");
  }
  root.append(stack);
  preloadDemoFrames();
  const view = {
    root,
    imgA,
    imgB,
    overlay,
    anatomy,
    video,
    videoFailed: new Set(),
    videoSideFailed: new Set(),
    videoId: "",
    videoSide: "",
    videoFallback: null,
    front: "a",
    exerciseId: "",
    step: -1,
    overlayStep: -1,
    file: "",
    nextFile: "",
    token: 0,
    blend: 0,
  };
  bindDemoVideoErrors(view);
  return view;
}

function frameReady(img) {
  return !!(img && img.complete && img.naturalWidth);
}

function applyBlend(view, currentFile, nextFile, blend) {
  const amount = Math.max(0, Math.min(1, Number(blend) || 0));
  const current = view.imgA;
  const incoming = view.imgB;
  setImage(current, currentFile);
  setImage(incoming, nextFile || currentFile);
  current.classList.add("is-on");
  incoming.classList.toggle("is-on", amount > 0.001);
  current.style.opacity = String(1 - amount);
  incoming.style.opacity = String(amount);
  view.front = amount > 0.5 ? "b" : "a";
  view.blend = amount;
}

export function showDemoFrame(view, exerciseId, file, overlayStep, { animate = true, fadeMs, phase = 1, nextFile = "", blend = 0, u = null, videoId = "", videoSide = "" } = {}) {
  if (!view || !view.root) return view;
  if (fadeMs != null) view.root.style.setProperty("--demo-fade", `${fadeMs}ms`);
  const clipId = videoId || "";
  if (clipId && usesVideoDemo(clipId) && !(view.videoFailed && view.videoFailed.has(clipId))) {
    return showVideoDemo(view, clipId, videoSide, () => {
      showDemoFrame(view, exerciseId, file, overlayStep, { animate, fadeMs, phase, nextFile, blend, u, videoId: "", videoSide: "" });
    });
  }
  hideDemoVideo(view);
  if (view.root) delete view.root.dataset.video;
  if (usesAnatomicalDemo(exerciseId)) {
    const frame = demoFrame(exerciseId, overlayStep);
    const poseU = Number.isFinite(u) ? u : (Number.isFinite(frame.u) ? frame.u : (overlayStep || 0) / 3);
    view.root.classList.add("is-anatomy");
    view.imgA.classList.remove("is-on");
    view.imgB.classList.remove("is-on");
    view.imgA.style.opacity = "0";
    view.imgB.style.opacity = "0";
    if (view.anatomy) {
      view.anatomy.classList.add("is-on");
      drawAnatomy(view.anatomy, exerciseId, poseU);
    }
    paintOverlay(view.overlay, exerciseId, overlayStep, phase);
    view.exerciseId = exerciseId;
    view.step = overlayStep;
    view.overlayStep = overlayStep;
    view.file = `anatomy:${exerciseId}`;
    view.nextFile = "";
    view.root.dataset.exercise = exerciseId;
    view.root.dataset.step = String(overlayStep);
    view.root.dataset.frame = view.file;
    view.root.dataset.anatomy = "1";
    return view;
  }
  view.root.classList.remove("is-anatomy");
  if (view.anatomy) view.anatomy.classList.remove("is-on");
  view.imgA.style.opacity = "";
  view.imgB.style.opacity = "";
  const liveBlend = view.root.classList.contains("is-blend") || view.root.classList.contains("is-flipbook");
  const same = view.exerciseId === exerciseId && view.overlayStep === overlayStep && view.file === file && view.nextFile === (nextFile || "") && Math.abs((view.blend || 0) - blend) < 0.01 && !liveBlend;
  if (same) {
    paintOverlay(view.overlay, exerciseId, overlayStep, phase);
    return view;
  }
  const incoming = view.front === "a" ? view.imgB : view.imgA;
  const outgoing = view.front === "a" ? view.imgA : view.imgB;
  const token = (view.token || 0) + 1;
  view.token = token;
  const apply = () => {
    if (view.token !== token) return;
    paintOverlay(view.overlay, exerciseId, overlayStep, phase);
    if (liveBlend) {
      applyBlend(view, file, nextFile || file, blend);
    } else if (!animate || !view.file || view.file === file) {
      setImage(view.imgA, file);
      setImage(view.imgB, file);
      view.imgA.style.opacity = "";
      view.imgB.style.opacity = "";
      view.imgA.classList.add("is-on");
      view.imgB.classList.remove("is-on");
      view.front = "a";
    } else {
      setImage(incoming, file);
      incoming.style.opacity = "";
      outgoing.style.opacity = "";
      incoming.classList.add("is-on");
      outgoing.classList.remove("is-on");
      view.front = view.front === "a" ? "b" : "a";
    }
    view.exerciseId = exerciseId;
    view.step = overlayStep;
    view.overlayStep = overlayStep;
    view.file = file;
    view.nextFile = nextFile || "";
    view.root.dataset.exercise = exerciseId;
    view.root.dataset.step = String(overlayStep);
    view.root.dataset.frame = file;
    view.root.dataset.blend = String(Math.round((blend || 0) * 100));
  };
  const cached = preloaded.get(file);
  const nextCached = nextFile ? preloaded.get(nextFile) : null;
  if ((cached && frameReady(cached) && (!nextFile || (nextCached && frameReady(nextCached)))) || (incoming.getAttribute("src") === demoSrc(file) && frameReady(incoming))) {
    apply();
    return view;
  }
  setImage(incoming, file);
  if (nextFile) rememberImage(nextFile);
  if (frameReady(incoming) && (!nextFile || frameReady(preloaded.get(nextFile) || incoming))) apply();
  else incoming.addEventListener("load", apply, { once: true });
  return view;
}

export function showDemoStep(view, exerciseId, step, options = {}) {
  const frame = demoFrame(exerciseId, step);
  return showDemoFrame(view, exerciseId, frame.file, step, options);
}

export function showLiveFrame(view, exerciseId, index, options = {}) {
  const loop = liveLoop(exerciseId);
  const frame = liveFrame(exerciseId, index);
  const next = liveFrame(exerciseId, (Number(index) || 0) + 1);
  if (view && view.root) {
    view.root.classList.toggle("is-flipbook", loop.fadeMs <= HALO_FADE_MS);
    view.root.classList.add("is-blend");
    view.root.style.setProperty("--demo-fade", `${loop.fadeMs}ms`);
    view.root.dataset.liveIndex = String(index);
  }
  return showDemoFrame(view, exerciseId, frame.file, frame.overlay, {
    ...options,
    fadeMs: loop.fadeMs,
    nextFile: options.nextFile || next.file,
    blend: options.blend || 0,
    phase: options.phase == null ? 1 : options.phase,
    u: Number.isFinite(frame.u) ? frame.u : options.u,
  });
}

export function showLivePlayback(view, exerciseId, play, options = {}) {
  if (!play) return showLiveFrame(view, exerciseId, 0, options);
  const frameU = play.frame && Number.isFinite(play.frame.u) ? play.frame.u : null;
  const nextU = play.next && Number.isFinite(play.next.u) ? play.next.u : frameU;
  const anatomyU = Number.isFinite(frameU) ? frameU + ((nextU - frameU) * (play.blend || 0)) : options.u;
  return showLiveFrame(view, exerciseId, play.index, {
    ...options,
    nextFile: play.next && play.next.file,
    blend: play.blend,
    phase: play.phase,
    u: anatomyU,
  });
}

export function visibleDemoImage(view) {
  if (!view) return null;
  if (view.video && view.root && view.root.classList.contains("is-video") && view.video.classList.contains("is-on")) return view.video;
  if (view.anatomy && view.anatomy.classList.contains("is-on")) return view.anatomy;
  const front = view.front === "b" ? view.imgB : view.imgA;
  if (front && front.classList.contains("is-on")) return front;
  return view.imgA.classList.contains("is-on") ? view.imgA : view.imgB;
}

export function demoVisualReady(view) {
  const visible = visibleDemoImage(view);
  if (!visible) return false;
  if (visible.tagName === "VIDEO") return visible.readyState >= 2 || visible.videoWidth > 0;
  if (visible.tagName === "CANVAS") return visible.width > 0 && visible.height > 0;
  return visible.naturalWidth > 0;
}

export { FADE_MS };
