/**
 * 2D body-point overlay for the live camera stage.
 * Maps MediaPipe landmarks through the same object-fit transform as the <video>.
 */

import { landmarkDrawAlpha } from "./engine.js";

export const OVERLAY_JOINTS = [
  0, 7, 8,
  11, 12, 13, 14, 15, 16,
  19, 20, 21, 22,
  23, 24, 25, 26, 27, 28,
  29, 30, 31, 32,
];
export const LIVE_OVERLAY_CLEAN = true;

export const OVERLAY_EDGES = [
  [7, 0], [0, 8],
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [15, 19], [15, 21], [16, 20], [16, 22],
  [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [24, 26], [26, 28],
  [27, 29], [27, 31], [29, 31],
  [28, 30], [28, 32], [30, 32],
];

const FAULT_JOINTS = {
  spine: [0, 7, 8, 11, 12, 23, 24],
  knees: [23, 24, 25, 26, 27, 28],
  level: [0, 7, 8, 11, 12],
  depth: [23, 24, 25, 26],
  lockout: [11, 12, 13, 14, 15, 16],
};

const GOOD = "#10B981";
const BAD = "#FF2E3B";
const NEUTRAL = "#D5DDE6";
const SIDE_FAR = {
  left: [8, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32],
  right: [7, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31],
};

export const CALIB_SNAP_MS = 260;
export const CALIB_SNAP_VIS = 0.4;
export const CALIB_FLOAT_VIS = 0.22;
const CALIB_YELLOW = "#FFD600";
const CALIB_LINE = "rgba(244, 251, 255, 0.92)";
const CALIB_LINE_CYAN = "rgba(94, 224, 255, 0.88)";
const CALIB_DOT_STROKE = "#1A1C1E";

const CALIB_FRONT_JOINTS = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
const CALIB_SIDE_JOINTS = {
  left: [0, 11, 13, 15, 23, 25, 27],
  right: [0, 12, 14, 16, 24, 26, 28],
};
const CALIB_UPPER_EDGES = {
  front: [[0, 11], [0, 12], [11, 12]],
  left: [[0, 11]],
  right: [[0, 12]],
};
const CALIB_LOWER_EDGES = {
  front: [[23, 24], [23, 25], [24, 26]],
  left: [[23, 25]],
  right: [[24, 26]],
};

function vis(landmark) {
  if (!landmark) return 0;
  return landmark.visibility ?? landmark.presence ?? 1;
}

export function videoFitBox(videoWidth, videoHeight, canvasWidth, canvasHeight, fit = "cover") {
  if (!videoWidth || !videoHeight) return { x: 0, y: 0, w: canvasWidth, h: canvasHeight };
  const scale = fit === "contain"
    ? Math.min(canvasWidth / videoWidth, canvasHeight / videoHeight)
    : Math.max(canvasWidth / videoWidth, canvasHeight / videoHeight);
  const w = videoWidth * scale;
  const h = videoHeight * scale;
  return { x: (canvasWidth - w) / 2, y: (canvasHeight - h) / 2, w, h };
}

export function projectLandmark(landmark, box, canvasWidth, canvasHeight, mirror) {
  const nx = mirror ? 1 - landmark.x : landmark.x;
  return {
    x: box.x + nx * box.w,
    y: box.y + landmark.y * box.h,
    nx: (box.x + nx * box.w) / canvasWidth,
    ny: (box.y + landmark.y * box.h) / canvasHeight,
  };
}

export function overlayMirrorForVideo({ cssMirrored = false, facing = "environment" } = {}) {
  // Live video and canvas share the same CSS scaleX(-1) when mirroring is on,
  // so landmarks stay in camera space. If CSS mirroring is off, flip the
  // projection for the front camera so dots still sit on the preview.
  if (cssMirrored) return false;
  return facing === "user";
}

export function easeOutBack(t) {
  const x = Math.max(0, Math.min(1, t));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * ((x - 1) ** 3) + c1 * ((x - 1) ** 2);
}

export function easeOutCubic(t) {
  const x = Math.max(0, Math.min(1, t));
  return 1 - ((1 - x) ** 3);
}

export function createOneEuro(minCutoff = 1.15, beta = 0.018, dCutoff = 1.0) {
  let hatX = null;
  let hatDx = 0;
  let lastT = 0;
  const alpha = (cutoff, dt) => {
    const tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / Math.max(0.001, dt));
  };
  return {
    reset() {
      hatX = null;
      hatDx = 0;
      lastT = 0;
    },
    filter(value, now) {
      if (!Number.isFinite(value)) return hatX;
      if (hatX == null) {
        hatX = value;
        lastT = now;
        return hatX;
      }
      const dt = Math.max(0.001, (now - lastT) / 1000);
      lastT = now;
      const dx = (value - hatX) / dt;
      const ad = alpha(dCutoff, dt);
      hatDx = ad * dx + (1 - ad) * hatDx;
      const cutoff = minCutoff + beta * Math.abs(hatDx);
      const a = alpha(cutoff, dt);
      hatX = a * value + (1 - a) * hatX;
      return hatX;
    },
  };
}

export function calibSnapJointIds(cameraAngle = "front", workingSide = "left") {
  if (cameraAngle === "side") return CALIB_SIDE_JOINTS[workingSide === "right" ? "right" : "left"];
  return CALIB_FRONT_JOINTS;
}

export function createCalibSnapState() {
  return { joints: {}, seenAt: 0 };
}

function faultSet(checks, primary) {
  const bad = new Set();
  const keys = [];
  if (checks && typeof checks === "object") {
    for (const key of ["spine", "knees", "level", "depth", "lockout"]) {
      if (checks[key] === "fail") keys.push(key);
    }
  }
  if (!keys.length && primary) keys.push(primary);
  for (const key of keys) {
    for (const index of FAULT_JOINTS[key] || []) bad.add(index);
  }
  return bad;
}

function resizeCanvas(canvas) {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cssW = Math.max(1, rect.width);
  const cssH = Math.max(1, rect.height);
  const width = Math.max(1, Math.round(cssW * dpr));
  const height = Math.max(1, Math.round(cssH * dpr));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, width: cssW, height: cssH };
}

function prefersReducedMotion() {
  return typeof window !== "undefined"
    && typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function regionKey(cameraAngle, workingSide) {
  if (cameraAngle === "side") return workingSide === "right" ? "right" : "left";
  return "front";
}

function ensureSnapJoint(state, index, target, now, reduced) {
  const current = state.joints[index];
  if (current) return current;
  const drift = reduced ? 0 : 16 + (index % 5) * 3;
  const angle = (index * 1.7) % (Math.PI * 2);
  const joint = {
    x: target.x + Math.cos(angle) * drift,
    y: target.y + Math.sin(angle) * drift,
    fromX: target.x + Math.cos(angle) * drift,
    fromY: target.y + Math.sin(angle) * drift,
    phase: "float",
    snapAt: 0,
    pulseAt: 0,
    euroX: createOneEuro(),
    euroY: createOneEuro(),
    bornAt: now,
  };
  state.joints[index] = joint;
  return joint;
}

function updateSnapJoint(joint, target, confirmed, now, reduced) {
  if (joint.phase === "float") {
    if (!reduced) {
      const wobble = Math.sin((now - joint.bornAt) / 280 + joint.bornAt) * 3.2;
      joint.x += (target.x + wobble - joint.x) * 0.08;
      joint.y += (target.y - wobble * 0.4 - joint.y) * 0.08;
    } else {
      joint.x = target.x;
      joint.y = target.y;
    }
    if (confirmed) {
      joint.phase = "snap";
      joint.snapAt = now;
      joint.fromX = joint.x;
      joint.fromY = joint.y;
    }
    return;
  }
  if (joint.phase === "snap") {
    const t = Math.max(0, Math.min(1, (now - joint.snapAt) / CALIB_SNAP_MS));
    const eased = reduced ? easeOutCubic(t) : easeOutBack(t);
    joint.x = joint.fromX + (target.x - joint.fromX) * eased;
    joint.y = joint.fromY + (target.y - joint.fromY) * eased;
    if (t >= 1) {
      joint.phase = "track";
      joint.pulseAt = now;
      joint.euroX.reset();
      joint.euroY.reset();
      joint.x = joint.euroX.filter(target.x, now);
      joint.y = joint.euroY.filter(target.y, now);
    }
    return;
  }
  joint.x = joint.euroX.filter(target.x, now);
  joint.y = joint.euroY.filter(target.y, now);
}

function drawCalibSnapOverlay(ctx, options) {
  const {
    landmarks, box, width, height, mirror, now, cameraAngle, workingSide,
    snapState, upperLocked, lowerLocked,
  } = options;
  const reduced = prefersReducedMotion();
  const state = snapState || createCalibSnapState();
  const ids = calibSnapJointIds(cameraAngle, workingSide);
  const points = {};
  if (landmarks && landmarks.length) {
    for (const index of ids) {
      const landmark = landmarks[index];
      if (!landmark || landmark.synthesized) continue;
      const visibility = vis(landmark);
      if (visibility < CALIB_FLOAT_VIS) continue;
      if ((index === 27 || index === 28) && visibility < 0.34) continue;
      const projected = projectLandmark(landmark, box, width, height, mirror);
      const joint = ensureSnapJoint(state, index, projected, now, reduced);
      updateSnapJoint(joint, projected, visibility >= CALIB_SNAP_VIS, now, reduced);
      points[index] = joint;
    }
  }
  for (const key of Object.keys(state.joints)) {
    if (!points[key]) delete state.joints[key];
  }

  const key = regionKey(cameraAngle, workingSide);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const drawEdges = (edges, locked) => {
    if (!locked) return;
    ctx.beginPath();
    let drew = false;
    for (const [a, b] of edges) {
      const pa = points[a];
      const pb = points[b];
      if (!pa || !pb || pa.phase === "float" || pb.phase === "float") continue;
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      drew = true;
    }
    if (!drew) return;
    ctx.strokeStyle = CALIB_LINE;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.strokeStyle = CALIB_LINE_CYAN;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  };
  drawEdges(CALIB_UPPER_EDGES[key], !!upperLocked);
  drawEdges(CALIB_LOWER_EDGES[key], !!lowerLocked);

  for (const index of ids) {
    const joint = points[index];
    if (!joint) continue;
    const locked = joint.phase === "track" || joint.phase === "snap";
    const radius = locked ? (index === 0 ? 6.2 : 5.4) : (index === 0 ? 4.2 : 3.6);
    if (locked && joint.pulseAt && now - joint.pulseAt < 420 && !reduced) {
      const pulse = (now - joint.pulseAt) / 420;
      ctx.beginPath();
      ctx.arc(joint.x, joint.y, radius + 4 + pulse * 10, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 214, 0, ${0.55 * (1 - pulse)})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(joint.x, joint.y, radius, 0, Math.PI * 2);
    if (locked) {
      ctx.fillStyle = CALIB_YELLOW;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = CALIB_DOT_STROKE;
      ctx.stroke();
    } else {
      ctx.fillStyle = "rgba(26, 28, 30, 0.28)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = CALIB_YELLOW;
      ctx.stroke();
    }
  }

  return { width, height, box, points: Object.values(points), fit: options.fit, mirror, calibrating: true, snapState: state };
}

export function drawPoseOverlay(canvas, options = {}) {
  if (!canvas) return null;
  const { ctx, width, height } = resizeCanvas(canvas);
  ctx.clearRect(0, 0, width, height);
  if (options.hidden) return { width, height, points: [] };

  const landmarks = options.landmarks;
  const video = options.video;
  const fit = options.fit || (video ? getComputedStyle(video).objectFit : "cover") || "cover";
  const box = videoFitBox(video && video.videoWidth, video && video.videoHeight, width, height, fit === "contain" ? "contain" : "cover");
  const cssMirrored = !!(video && video.classList && video.classList.contains("is-mirrored"));
  const mirror = options.mirror != null
    ? !!options.mirror
    : overlayMirrorForVideo({ cssMirrored, facing: options.facing });
  const calibrating = !!options.calibrating;
  if (calibrating) {
    return drawCalibSnapOverlay(ctx, {
      landmarks,
      box,
      width,
      height,
      mirror,
      now: options.now || 0,
      cameraAngle: options.cameraAngle === "side" ? "side" : "front",
      workingSide: options.workingSide === "right" ? "right" : "left",
      snapState: options.snapState,
      upperLocked: !!options.upperLocked,
      lowerLocked: !!options.lowerLocked,
      fit,
    });
  }

  if (!landmarks || !landmarks.length) return { width, height, points: [] };

  const tone = options.tone === "good" || options.tone === "bad" ? options.tone : "idle";
  const badJoints = tone === "bad" ? faultSet(options.checks, options.fault) : new Set();
  const minVis = options.minVis ?? 0.45;
  const cameraAngle = options.cameraAngle === "front" ? "front" : (options.cameraAngle === "side" ? "side" : null);
  const nearSide = options.workingSide === "right" ? "right" : (options.workingSide === "left" ? "left" : null);
  const farJoints = cameraAngle === "side" && nearSide
    ? new Set(nearSide === "left" ? SIDE_FAR.left : SIDE_FAR.right)
    : new Set();
  const now = options.now || 0;
  const faultPulse = tone === "bad" ? 0.55 + 0.45 * Math.sin(now / 130) : 0;
  const points = [];
  const cleanTone = tone === "bad" ? "good" : tone;

  const pointAt = (index) => {
    const landmark = landmarks[index];
    if (!landmark || landmark.synthesized) return null;
    const visibility = vis(landmark);
    const alpha = landmarkDrawAlpha(visibility, { minVis });
    if (alpha <= 0.02) return null;
    const far = farJoints.has(index);
    const projected = projectLandmark(landmark, box, width, height, mirror);
    const ghost = visibility < minVis || (far && visibility < 0.55);
    return {
      index,
      ...projected,
      bad: badJoints.has(index),
      dim: far,
      vis: visibility,
      alpha: far ? alpha * 0.42 : alpha,
      ghost,
    };
  };

  const strokeFor = (bad) => {
    if (bad) return { line: "rgba(255, 46, 59, 0.92)", glow: "rgba(255, 46, 59, 0.55)", width: 1.7, blur: 5 };
    if (cleanTone === "good") return { line: "rgba(16, 185, 129, 0.82)", glow: "rgba(16, 185, 129, 0.35)", width: 1.25, blur: 3 };
    return { line: "rgba(213, 221, 230, 0.78)", glow: "rgba(213, 221, 230, 0.18)", width: 1.15, blur: 2 };
  };

  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [a, b] of OVERLAY_EDGES) {
    const pa = pointAt(a);
    const pb = pointAt(b);
    if (!pa || !pb) continue;
    const bad = pa.bad || pb.bad;
    const stroke = strokeFor(bad);
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.strokeStyle = stroke.line;
    ctx.lineWidth = pa.dim || pb.dim ? Math.max(0.9, stroke.width - 0.25) : stroke.width;
    ctx.shadowColor = stroke.glow;
    ctx.shadowBlur = pa.dim || pb.dim ? 1 : stroke.blur;
    const edgeAlpha = Math.min(pa.alpha, pb.alpha);
    ctx.globalAlpha = pa.ghost || pb.ghost ? Math.max(0.1, edgeAlpha * 0.7) : edgeAlpha;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  ctx.shadowBlur = 0;
  for (const index of OVERLAY_JOINTS) {
    const point = pointAt(index);
    if (!point) continue;
    points.push(point);
    const radius = (index === 0 ? 2.7 : index >= 19 ? 2.05 : 2.35) + (point.bad ? 0.35 + faultPulse * 0.55 : 0);
    const fill = point.bad ? BAD : cleanTone === "good" ? GOOD : NEUTRAL;
    ctx.globalAlpha = point.ghost ? Math.max(0.12, point.alpha) : point.alpha;
    if (point.bad) {
      ctx.beginPath();
      ctx.arc(point.x, point.y, radius + 2.6 + faultPulse * 1.6, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 46, 59, ${0.16 + faultPulse * 0.16})`;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(point.x, point.y, point.ghost ? Math.max(1.1, radius - 0.7) : radius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.shadowColor = point.bad ? "rgba(255, 46, 59, 0.7)" : cleanTone === "good" ? "rgba(16, 185, 129, 0.55)" : "rgba(213, 221, 230, 0.28)";
    ctx.shadowBlur = point.ghost ? 0 : cleanTone === "idle" && !point.bad ? 2 : 3.5;
    ctx.fill();
    ctx.shadowBlur = 0;
    if (!point.ghost) {
      ctx.beginPath();
      ctx.arc(point.x, point.y, Math.max(0.7, radius - 1.15), 0, Math.PI * 2);
      ctx.fillStyle = point.bad || cleanTone === "good" ? "#F4FFF9" : "#F7FAFC";
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  return { width, height, box, points, fit, mirror, tone };
}
