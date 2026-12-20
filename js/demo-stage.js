/**
 * Photoreal key-frame demo stage.
 * Crossfades studio skeleton stills and paints skull-yellow / emerald emphasis arrows.
 */

const SVG_NS = "http://www.w3.org/2000/svg";
const YELLOW = "#FFD600";
const EMERALD = "#22C55E";
const FADE_MS = 380;

export const DEMO_HOLD_MS = 1700;

export const DEMO_FILES = [
  "deadlift-1.webp",
  "deadlift-2.webp",
  "squat-1.webp",
  "squat-2.webp",
  "row-1.webp",
  "row-2.webp",
  "swing-1.webp",
  "swing-2.webp",
  "march-1.webp",
  "march-2.webp",
  "gorilla-1.webp",
  "gorilla-2.webp",
  "halo-1.webp",
  "halo-2.webp",
  "plank-1.webp",
  "plank-2.webp",
  "warmup-1.webp",
  "warmup-2.webp",
  "warmup-3.webp",
];

export const DEMO_SEQUENCES = {
  deadlift: [
    { file: "deadlift-1.webp", title: "Setup & Hinge" },
    { file: "deadlift-2.webp", title: "Drive & Lockout" },
    { file: "deadlift-1.webp", title: "Hinge Back Down" },
  ],
  squat: [
    { file: "squat-1.webp", title: "Chest Rack" },
    { file: "squat-2.webp", title: "Deep Squat" },
    { file: "squat-1.webp", title: "Stand Tall" },
  ],
  row: [
    { file: "row-1.webp", title: "Hinge & Hang" },
    { file: "row-2.webp", title: "Pull to Hip" },
    { file: "row-1.webp", title: "Lower Slow" },
  ],
  swing: [
    { file: "swing-1.webp", title: "Hike Back" },
    { file: "swing-2.webp", title: "Hip Snap & Float" },
    { file: "swing-1.webp", title: "Catch & Hinge" },
  ],
  march: [
    { file: "march-1.webp", title: "Tall Brace" },
    { file: "march-2.webp", title: "Drive Knee" },
    { file: "march-1.webp", title: "Switch Sides" },
  ],
  gorilla: [
    { file: "gorilla-1.webp", title: "Wide Hinge" },
    { file: "gorilla-2.webp", title: "Row to Ribcage" },
    { file: "gorilla-1.webp", title: "Set & Switch" },
  ],
  halo: [
    { file: "halo-1.webp", title: "Chest Rack" },
    { file: "halo-2.webp", title: "Orbit Head" },
    { file: "halo-1.webp", title: "Return to Chest" },
  ],
  plank: [
    { file: "plank-1.webp", title: "High Plank" },
    { file: "plank-2.webp", title: "Pull Across" },
    { file: "plank-1.webp", title: "Brace Flat" },
  ],
  warmup: [
    { file: "warmup-1.webp", title: "Hip Hinges" },
    { file: "warmup-2.webp", title: "Arm Circles" },
    { file: "warmup-3.webp", title: "Hamstring Sweeps" },
  ],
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
      return lineArrow(64, 70, 64, 48);
    case "deadlift:2":
      return lineArrow(46, 42, 38, 56);
    case "squat:0":
      return lineArrow(70, 40, 70, 28);
    case "squat:1":
      return [
        ...guideLine(46, 32, 40, 52),
        ...lineArrow(74, 48, 74, 64),
      ];
    case "squat:2":
      return lineArrow(64, 62, 64, 42);
    case "row:0":
      return guideLine(62, 30, 40, 46);
    case "row:1":
      return curveArrow("M 58 58 C 50 56, 44 50, 42 42", 42, 40, -1.9);
    case "row:2":
      return lineArrow(54, 48, 58, 68);
    case "gorilla:0":
      return guideLine(62, 30, 40, 46);
    case "gorilla:1":
      return curveArrow("M 62 58 C 54 54, 48 48, 46 40", 46, 38, -1.85);
    case "gorilla:2":
      return lineArrow(56, 50, 60, 70);
    case "swing:0":
      return lineArrow(50, 58, 36, 64);
    case "swing:1":
      return [
        ...curveArrow("M 58 70 C 70 62, 78 50, 76 38", 76, 36, -1.35),
        ...lineArrow(48, 58, 60, 54),
      ];
    case "swing:2":
      return curveArrow("M 70 40 C 62 52, 50 64, 40 68", 38, 70, 2.5);
    case "march:0":
      return guideLine(33, 27, 67, 27, EMERALD, 1.7);
    case "march:1":
      return [
        ...guideLine(33, 27, 67, 27, EMERALD, 1.7),
        ...lineArrow(62, 70, 60, 52),
      ];
    case "march:2":
      return guideLine(33, 27, 67, 27, EMERALD, 1.7);
    case "halo:0":
      return [
        ...lineArrow(38, 42, 44, 38),
        ...lineArrow(62, 42, 56, 38),
      ];
    case "halo:1":
      return curveArrow("M 64 16 C 80 18, 80 32, 66 34", 66, 35, 1.85);
    case "halo:2":
      return [
        ...lineArrow(38, 42, 44, 38),
        ...lineArrow(62, 42, 56, 38),
      ];
    case "plank:0":
      return guideLine(20, 68, 74, 42, EMERALD, 1.7);
    case "plank:1":
      return lineArrow(42, 68, 68, 66);
    case "plank:2":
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
  root.className = `demo-stage${options.compact ? " is-compact" : ""}`;
  root.setAttribute("aria-label", options.label || "Exercise demo");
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
    file: "",
  };
}

export function showDemoStep(view, exerciseId, step, { animate = true } = {}) {
  if (!view || !view.root) return view;
  const frame = demoFrame(exerciseId, step);
  const same = view.exerciseId === exerciseId && view.step === step && view.file === frame.file;
  if (same) {
    paintOverlay(view.overlay, exerciseId, step);
    return view;
  }
  const incoming = view.front === "a" ? view.imgB : view.imgA;
  const outgoing = view.front === "a" ? view.imgA : view.imgB;
  const apply = () => {
    paintOverlay(view.overlay, exerciseId, step);
    if (!animate || !view.file || view.file === frame.file) {
      setImage(view.imgA, frame.file);
      setImage(view.imgB, frame.file);
      view.imgA.classList.add("is-on");
      view.imgB.classList.remove("is-on");
      view.front = "a";
    } else {
      setImage(incoming, frame.file);
      incoming.classList.add("is-on");
      outgoing.classList.remove("is-on");
      view.front = view.front === "a" ? "b" : "a";
    }
    view.exerciseId = exerciseId;
    view.step = step;
    view.file = frame.file;
    view.root.dataset.exercise = exerciseId;
    view.root.dataset.step = String(step);
    view.root.dataset.frame = frame.file;
  };
  if (incoming.getAttribute("src") === demoSrc(frame.file) && incoming.complete) {
    apply();
    return view;
  }
  setImage(incoming, frame.file);
  if (incoming.complete && incoming.naturalWidth) apply();
  else incoming.addEventListener("load", apply, { once: true });
  return view;
}

export function visibleDemoImage(view) {
  if (!view) return null;
  const front = view.front === "b" ? view.imgB : view.imgA;
  if (front && front.classList.contains("is-on")) return front;
  return view.imgA.classList.contains("is-on") ? view.imgA : view.imgB;
}

export { FADE_MS };
