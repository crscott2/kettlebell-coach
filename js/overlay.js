/**
 * 2D body-point overlay for the live camera stage.
 * Maps MediaPipe landmarks through the same object-fit transform as the <video>.
 */

export const OVERLAY_JOINTS = [0, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
export const LIVE_OVERLAY_CLEAN = true;

export const OVERLAY_EDGES = [
  [7, 0], [0, 8], [7, 8],
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [24, 26], [26, 28],
];

const FAULT_JOINTS = {
  spine: [0, 7, 8, 11, 12, 23, 24],
  knees: [23, 24, 25, 26, 27, 28],
  level: [11, 12],
  depth: [23, 24, 25, 26],
  lockout: [11, 12, 23, 24],
};

const GOOD = "#10B981";
const BAD = "#FF2E3B";
const NEUTRAL = "#D5DDE6";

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
    ? new Set(nearSide === "left" ? [8, 12, 14, 16, 24, 26, 28] : [7, 11, 13, 15, 23, 25, 27])
    : new Set();
  const calibrating = !!options.calibrating;
  const pulse = calibrating ? 0.55 + 0.45 * Math.sin((options.now || 0) / 180) : 0;
  const lockJoints = cameraAngle === "front"
    ? new Set([0, 11, 12, 23, 24, 25, 26])
    : new Set(nearSide === "right" ? [0, 12, 24, 26] : [0, 11, 23, 25]);
  const points = [];

  const pointAt = (index) => {
    const landmark = landmarks[index];
    if (!landmark || vis(landmark) < minVis) return null;
    if (farJoints.has(index) && vis(landmark) < 0.55) return null;
    const projected = projectLandmark(landmark, box, width, height, mirror);
    return { index, ...projected, bad: badJoints.has(index), dim: farJoints.has(index) };
  };

  const strokeFor = (bad) => {
    if (bad) return { line: "rgba(255, 46, 59, 0.92)", glow: "rgba(255, 46, 59, 0.85)", width: 3.4, blur: 12 };
    if (tone === "good") return { line: "rgba(16, 185, 129, 0.88)", glow: "rgba(16, 185, 129, 0.7)", width: 2.6, blur: 8 };
    return { line: "rgba(213, 221, 230, 0.9)", glow: "rgba(213, 221, 230, 0.35)", width: 2.4, blur: 4 };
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
    ctx.lineWidth = pa.dim || pb.dim ? Math.max(1.6, stroke.width - 0.8) : stroke.width;
    ctx.shadowColor = stroke.glow;
    ctx.shadowBlur = pa.dim || pb.dim ? 2 : stroke.blur;
    ctx.globalAlpha = pa.dim || pb.dim ? 0.38 : 1;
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
    ctx.strokeStyle = "rgba(16, 185, 129, 0.92)";
    ctx.lineWidth = 3.2;
    ctx.shadowColor = "rgba(16, 185, 129, 0.85)";
    ctx.shadowBlur = 12;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  ctx.shadowBlur = 0;
  for (const index of OVERLAY_JOINTS) {
    const point = pointAt(index);
    if (!point) continue;
    points.push(point);
    const locked = calibrating && lockJoints.has(index) && !point.dim;
    const radius = (index === 0 ? 6.2 : 5.2) + (locked ? 2.4 : 0);
    const fill = point.bad ? BAD : locked ? "#34D399" : tone === "good" ? GOOD : NEUTRAL;
    ctx.globalAlpha = point.dim ? 0.38 : 1;
    if (point.bad) {
      ctx.beginPath();
      ctx.arc(point.x, point.y, radius + 7, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 46, 59, 0.22)";
      ctx.fill();
    }
    if (locked) {
      ctx.beginPath();
      ctx.arc(point.x, point.y, radius + 8 + pulse * 3, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(16, 185, 129, ${0.16 + pulse * 0.16})`;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(point.x, point.y, radius + 2.4, 0, Math.PI * 2);
    ctx.fillStyle = point.bad ? "rgba(255, 46, 59, 0.35)" : (locked || tone === "good") ? "rgba(16, 185, 129, 0.28)" : "rgba(213, 221, 230, 0.22)";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.shadowColor = point.bad ? "rgba(255, 46, 59, 0.95)" : (locked || tone === "good") ? "rgba(16, 185, 129, 0.9)" : "rgba(213, 221, 230, 0.55)";
    ctx.shadowBlur = locked ? 14 : tone === "idle" && !point.bad ? 6 : 10;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(point.x, point.y, Math.max(1.6, radius - 2.6), 0, Math.PI * 2);
    ctx.fillStyle = point.bad || locked || tone === "good" ? "#F4FFF9" : "#F7FAFC";
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  return { width, height, box, points, fit, mirror, tone };
}
