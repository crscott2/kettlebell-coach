/**
 * Photoreal key-frame demo stage.
 * Crossfades studio skeleton stills and paints skull-yellow / emerald emphasis arrows.
 */

const SVG_NS = "http://www.w3.org/2000/svg";
const YELLOW = "#FFD600";
const EMERALD = "#22C55E";
const FADE_MS = 380;
export const LIVE_FADE_MS = 100;
export const HALO_FADE_MS = 160;

export const DEMO_HOLD_MS = 1700;
export const GUIDE_HOLD_MS = 4000;
export const DEMO_STEP_COUNT = 4;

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
  "gorilla-1.webp",
  "gorilla-mid.webp",
  "gorilla-b.webp",
  "gorilla-2.webp",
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
  gorilla: [
    { file: "gorilla-1.webp", title: "Wide Flat Hinge" },
    { file: "gorilla-mid.webp", title: "Drive Elbow Back" },
    { file: "gorilla-2.webp", title: "Pull to Ribcage" },
    { file: "gorilla-1.webp", title: "Place & Switch" },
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
};

export const LIVE_LOOPS = {
  deadlift: {
    holdMs: 300,
    fadeMs: LIVE_FADE_MS,
    frames: [
      { file: "deadlift-1.webp", overlay: 0 },
      { file: "deadlift-a.webp", overlay: 0 },
      { file: "deadlift-mid.webp", overlay: 1 },
      { file: "deadlift-b.webp", overlay: 1 },
      { file: "deadlift-2.webp", overlay: 2 },
      { file: "deadlift-b.webp", overlay: 3 },
      { file: "deadlift-mid.webp", overlay: 3 },
      { file: "deadlift-a.webp", overlay: 3 },
    ],
  },
  squat: {
    holdMs: 400,
    fadeMs: LIVE_FADE_MS,
    frames: [
      { file: "squat-1.webp", overlay: 0 },
      { file: "squat-mid.webp", overlay: 1 },
      { file: "squat-b.webp", overlay: 1 },
      { file: "squat-2.webp", overlay: 2 },
      { file: "squat-b.webp", overlay: 3 },
      { file: "squat-mid.webp", overlay: 3 },
    ],
  },
  row: {
    holdMs: 350,
    fadeMs: LIVE_FADE_MS,
    frames: [
      { file: "row-1.webp", overlay: 0 },
      { file: "row-mid.webp", overlay: 1 },
      { file: "row-b.webp", overlay: 1 },
      { file: "row-2.webp", overlay: 2 },
      { file: "row-b.webp", overlay: 3 },
      { file: "row-mid.webp", overlay: 3 },
    ],
  },
  swing: {
    holdMs: 265,
    fadeMs: LIVE_FADE_MS,
    frames: [
      { file: "swing-1.webp", overlay: 0 },
      { file: "swing-a.webp", overlay: 1 },
      { file: "swing-mid.webp", overlay: 1 },
      { file: "swing-2.webp", overlay: 2 },
      { file: "swing-mid.webp", overlay: 3 },
      { file: "swing-a.webp", overlay: 3 },
    ],
  },
  march: {
    holdMs: 275,
    fadeMs: LIVE_FADE_MS,
    frames: [
      { file: "march-1.webp", overlay: 0 },
      { file: "march-a.webp", overlay: 1 },
      { file: "march-2.webp", overlay: 1 },
      { file: "march-a.webp", overlay: 2 },
      { file: "march-1.webp", overlay: 2 },
      { file: "march-b.webp", overlay: 3 },
      { file: "march-mid.webp", overlay: 3 },
      { file: "march-b.webp", overlay: 0 },
    ],
  },
  gorilla: {
    holdMs: 350,
    fadeMs: LIVE_FADE_MS,
    frames: [
      { file: "gorilla-1.webp", overlay: 0 },
      { file: "gorilla-mid.webp", overlay: 1 },
      { file: "gorilla-b.webp", overlay: 1 },
      { file: "gorilla-2.webp", overlay: 2 },
      { file: "gorilla-b.webp", overlay: 3 },
      { file: "gorilla-mid.webp", overlay: 3 },
    ],
  },
  halo: {
    holdMs: 500,
    fadeMs: HALO_FADE_MS,
    frames: [
      { file: "halo-1.webp", overlay: 0 },
      { file: "halo-mid.webp", overlay: 1 },
      { file: "halo-2.webp", overlay: 2 },
      { file: "halo-b.webp", overlay: 3 },
    ],
  },
  plank: {
    holdMs: 400,
    fadeMs: LIVE_FADE_MS,
    frames: [
      { file: "plank-1.webp", overlay: 0 },
      { file: "plank-a.webp", overlay: 1 },
      { file: "plank-mid.webp", overlay: 1 },
      { file: "plank-2.webp", overlay: 2 },
      { file: "plank-mid.webp", overlay: 3 },
      { file: "plank-a.webp", overlay: 3 },
    ],
  },
  warmup: {
    holdMs: DEMO_HOLD_MS,
    fadeMs: FADE_MS,
    frames: [
      { file: "warmup-1.webp", overlay: 0 },
      { file: "warmup-2.webp", overlay: 1 },
      { file: "warmup-3.webp", overlay: 2 },
      { file: "warmup-4.webp", overlay: 3 },
    ],
  },
};

const preloaded = new Map();

function demoSrc(file) {
  return `assets/demos/${file}`;
}

export function demoSequence(exerciseId) {
  return DEMO_SEQUENCES[exerciseId] || DEMO_SEQUENCES.deadlift;
}

export function demoFrame(exerciseId, step) {
  const sequence = demoSequence(exerciseId);
  return sequence[Math.max(0, Math.min(sequence.length - 1, step || 0))] || sequence[0];
}

export function liveLoop(exerciseId) {
  return LIVE_LOOPS[exerciseId] || LIVE_LOOPS.deadlift;
}

export function liveFrame(exerciseId, index) {
  const loop = liveLoop(exerciseId);
  const count = loop.frames.length;
  const wrapped = ((Number(index) || 0) % count + count) % count;
  return loop.frames[wrapped];
}

export function livePlayback(t, exerciseId) {
  const loop = liveLoop(exerciseId);
  const hold = loop.holdMs;
  const total = hold * loop.frames.length;
  const local = ((t % total) + total) % total;
  const index = Math.min(loop.frames.length - 1, Math.floor(local / hold));
  return { index, holdMs: hold, fadeMs: loop.fadeMs, frame: loop.frames[index], phase: (local % hold) / hold };
}

export function demoStepTitle(exerciseId, step) {
  return demoFrame(exerciseId, step).title;
}

export function preloadDemoFrames() {
  for (const file of DEMO_FILES) {
    if (preloaded.has(file)) continue;
    const image = new Image();
    image.decoding = "async";
    image.src = demoSrc(file);
    preloaded.set(file, image);
  }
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
    case "gorilla:0":
      return guideLine(62, 30, 40, 46);
    case "gorilla:1":
      return curveArrow("M 58 56 C 50 50, 46 44, 44 38", 44, 36, -1.9);
    case "gorilla:2":
      return curveArrow("M 62 58 C 54 54, 48 48, 46 40", 46, 38, -1.85);
    case "gorilla:3":
      return lineArrow(56, 50, 60, 70);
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
    default:
      return [];
  }
}

function paintOverlay(overlay, exerciseId, step) {
  overlay.replaceChildren();
  overlay.append(svg("g", { class: "demo-arrow-group" }, overlayParts(exerciseId, step)));
}

function setImage(img, file) {
  const src = demoSrc(file);
  if (img.getAttribute("src") !== src) img.setAttribute("src", src);
  img.dataset.file = file;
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
  const stack = document.createElement("div");
  stack.className = "demo-frame-stack";
  stack.append(imgA, imgB, overlay);
  const root = document.createElement("div");
  root.className = `demo-stage${options.compact ? " is-compact" : ""}${options.flipbook ? " is-flipbook" : ""}`;
  root.setAttribute("aria-label", options.label || "Exercise demo");
  if (options.flipbook) root.style.setProperty("--demo-fade", `${LIVE_FADE_MS}ms`);
  root.append(stack);
  preloadDemoFrames();
  return {
    root,
    imgA,
    imgB,
    overlay,
    front: "a",
    exerciseId: "",
    step: -1,
    overlayStep: -1,
    file: "",
    token: 0,
  };
}

function frameReady(img) {
  return !!(img && img.complete && img.naturalWidth);
}

export function showDemoFrame(view, exerciseId, file, overlayStep, { animate = true, fadeMs } = {}) {
  if (!view || !view.root) return view;
  if (fadeMs != null) view.root.style.setProperty("--demo-fade", `${fadeMs}ms`);
  const same = view.exerciseId === exerciseId && view.overlayStep === overlayStep && view.file === file;
  if (same) {
    paintOverlay(view.overlay, exerciseId, overlayStep);
    return view;
  }
  const incoming = view.front === "a" ? view.imgB : view.imgA;
  const outgoing = view.front === "a" ? view.imgA : view.imgB;
  const token = (view.token || 0) + 1;
  view.token = token;
  const apply = () => {
    if (view.token !== token) return;
    paintOverlay(view.overlay, exerciseId, overlayStep);
    if (!animate || !view.file || view.file === file) {
      setImage(view.imgA, file);
      setImage(view.imgB, file);
      view.imgA.classList.add("is-on");
      view.imgB.classList.remove("is-on");
      view.front = "a";
    } else {
      setImage(incoming, file);
      incoming.classList.add("is-on");
      outgoing.classList.remove("is-on");
      view.front = view.front === "a" ? "b" : "a";
    }
    view.exerciseId = exerciseId;
    view.step = overlayStep;
    view.overlayStep = overlayStep;
    view.file = file;
    view.root.dataset.exercise = exerciseId;
    view.root.dataset.step = String(overlayStep);
    view.root.dataset.frame = file;
  };
  if (incoming.getAttribute("src") === demoSrc(file) && frameReady(incoming)) {
    apply();
    return view;
  }
  const cached = preloaded.get(file);
  if (cached && frameReady(cached) && (!animate || !view.file || view.file === file)) {
    apply();
    return view;
  }
  setImage(incoming, file);
  if (frameReady(incoming)) apply();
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
  if (view && view.root) {
    view.root.classList.toggle("is-flipbook", loop.fadeMs <= HALO_FADE_MS);
    view.root.style.setProperty("--demo-fade", `${loop.fadeMs}ms`);
    view.root.dataset.liveIndex = String(index);
  }
  return showDemoFrame(view, exerciseId, frame.file, frame.overlay, { ...options, fadeMs: loop.fadeMs });
}

export function visibleDemoImage(view) {
  if (!view) return null;
  const front = view.front === "b" ? view.imgB : view.imgA;
  if (front && front.classList.contains("is-on")) return front;
  return view.imgA.classList.contains("is-on") ? view.imgA : view.imgB;
}

export { FADE_MS };
