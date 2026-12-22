/**
 * 2D body-point overlay for the live camera stage.
 * Maps MediaPipe landmarks through the same object-fit transform as the <video>.
 */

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
  knees: [23, 24, 25, 26, 27, 28, 29, 30, 31, 32],
  level: [11, 12],
  depth: [23, 24, 25, 26],
  lockout: [11, 12, 15, 16, 23, 24],
};

const GOOD = "#10B981";
const BAD = "#FF2E3B";
const NEUTRAL = "#D5DDE6";
const SIDE_FAR = {
  left: [8, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32],
  right: [7, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31],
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

export function drawPoseOverlay(canvas, options = {}) {
  if (!canvas) return null;
  const { ctx, width, height } = resizeCanvas(canvas);
  ctx.clearRect(0, 0, width, height);
  if (options.hidden) return { width, height, points: [] };

  const landmarks = options.landmarks;
  if (!landmarks || !landmarks.length) return { width, height, points: [] };

  const video = options.video;
  const fit = options.fit || (video ? getComputedStyle(video).objectFit : "cover") || "cover";
  const box = videoFitBox(video && video.videoWidth, video && video.videoHeight, width, height, fit === "contain" ? "contain" : "cover");
  const mirror = !!options.mirror;
  const tone = options.tone === "good" || options.tone === "bad" ? options.tone : "idle";
  const badJoints = tone === "bad" ? faultSet(options.checks, options.fault) : new Set();
  const minVis = options.minVis ?? 0.45;
  const cameraAngle = options.cameraAngle === "front" ? "front" : (options.cameraAngle === "side" ? "side" : null);
  const nearSide = options.workingSide === "right" ? "right" : (options.workingSide === "left" ? "left" : null);
  const farJoints = cameraAngle === "side" && nearSide
    ? new Set(nearSide === "left" ? SIDE_FAR.left : SIDE_FAR.right)
    : new Set();
  const calibrating = !!options.calibrating;
  const pulse = calibrating ? 0.55 + 0.45 * Math.sin((options.now || 0) / 180) : 0;
  const lockJoints = cameraAngle === "front"
    ? new Set([0, 11, 12, 23, 24, 25, 26])
    : new Set(nearSide === "right" ? [0, 12, 24, 26] : [0, 11, 23, 25]);
  const points = [];

  const pointAt = (index) => {
    const landmark = landmarks[index];
    if (!landmark || landmark.synthesized) return null;
    if (vis(landmark) < minVis) return null;
    if (farJoints.has(index) && vis(landmark) < 0.55) return null;
    const projected = projectLandmark(landmark, box, width, height, mirror);
    return { index, ...projected, bad: badJoints.has(index), dim: farJoints.has(index), vis: vis(landmark) };
  };

  const strokeFor = (bad) => {
    if (bad) return { line: "rgba(255, 46, 59, 0.88)", glow: "rgba(255, 46, 59, 0.45)", width: 1.5, blur: 4 };
    if (tone === "good") return { line: "rgba(16, 185, 129, 0.82)", glow: "rgba(16, 185, 129, 0.35)", width: 1.25, blur: 3 };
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
    ctx.globalAlpha = pa.dim || pb.dim ? 0.34 : Math.min(1, 0.55 + Math.min(pa.vis, pb.vis) * 0.45);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  if (calibrating && cameraAngle === "side") {
    const chain = nearSide === "right" ? [0, 12, 24, 26] : [0, 11, 23, 25];
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    let started = false;
    for (const index of chain) {
      const point = pointAt(index);
      if (!point) {
        started = false;
        continue;
      }
      if (!started) {
        ctx.moveTo(point.x, point.y);
        started = true;
      } else {
        ctx.lineTo(point.x, point.y);
      }
    }
    ctx.strokeStyle = "rgba(16, 185, 129, 0.88)";
    ctx.lineWidth = 1.7;
    ctx.shadowColor = "rgba(16, 185, 129, 0.4)";
    ctx.shadowBlur = 4;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  ctx.shadowBlur = 0;
  for (const index of OVERLAY_JOINTS) {
    const point = pointAt(index);
    if (!point) continue;
    points.push(point);
    const locked = calibrating && lockJoints.has(index) && !point.dim;
    const radius = (index === 0 ? 2.7 : index >= 19 ? 2.05 : 2.35) + (locked ? 0.7 : 0);
    const fill = point.bad ? BAD : locked ? "#34D399" : tone === "good" ? GOOD : NEUTRAL;
    ctx.globalAlpha = point.dim ? 0.34 : Math.min(1, 0.62 + point.vis * 0.38);
    if (point.bad) {
      ctx.beginPath();
      ctx.arc(point.x, point.y, radius + 2.4, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 46, 59, 0.18)";
      ctx.fill();
    }
    if (locked) {
      ctx.beginPath();
      ctx.arc(point.x, point.y, radius + 2.8 + pulse * 1.2, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(16, 185, 129, ${0.12 + pulse * 0.1})`;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.shadowColor = point.bad ? "rgba(255, 46, 59, 0.7)" : (locked || tone === "good") ? "rgba(16, 185, 129, 0.55)" : "rgba(213, 221, 230, 0.28)";
    ctx.shadowBlur = locked ? 5 : tone === "idle" && !point.bad ? 2 : 3.5;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(point.x, point.y, Math.max(0.7, radius - 1.15), 0, Math.PI * 2);
    ctx.fillStyle = point.bad || locked || tone === "good" ? "#F4FFF9" : "#F7FAFC";
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  return { width, height, box, points, fit, mirror, tone };
}
