/**
 * Shaded anatomical skeleton driven by MediaPipe pose landmarks
 * or demo joint samples. Canvas-only; no DOM.
 */

const IVORY = "#f3ead7";
const IVORY_HI = "#fff8ea";
const IVORY_MID = "#e4d3b0";
const IVORY_LO = "#b9a27a";
const SOCKET = "#1a1410";
const GOOD_GLOW = "16, 185, 129";
const BAD = "#FF2E3B";
const BAD_GLOW = "255, 46, 59";

const FAULT_PARTS = {
  spine: ["spine", "ribs", "skull", "neck"],
  depth: ["pelvis", "femur", "knee", "hip"],
  knees: ["knee", "tibia", "femur"],
  lockout: ["spine", "hip", "shoulder"],
  level: ["clavicle", "shoulder", "spine"],
};

function vis(landmark) {
  if (!landmark) return 0;
  return landmark.visibility ?? landmark.presence ?? 1;
}

function mid(a, b) {
  if (!a || !b) return a || b || null;
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

function dist(a, b) {
  if (!a || !b) return 0;
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function lerp(a, b, t) {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function norm(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len, len };
}

function perp(n) {
  return { x: -n.y, y: n.x };
}

function hot(fault, part) {
  if (!fault) return false;
  const parts = FAULT_PARTS[fault] || [fault];
  return parts.includes(part);
}

function glowColor(tone, fault, part) {
  if (tone === "bad" && hot(fault, part)) return BAD_GLOW;
  if (tone === "bad") return "180, 90, 90";
  return GOOD_GLOW;
}

function boneFill(ctx, a, b, tone, fault, part) {
  const n = norm(a, b);
  const p = perp(n);
  const g = ctx.createLinearGradient(a.x + p.x * 8, a.y + p.y * 8, a.x - p.x * 8, a.y - p.y * 8);
  if (tone === "bad" && hot(fault, part)) {
    g.addColorStop(0, "#ffd0d3");
    g.addColorStop(0.45, BAD);
    g.addColorStop(1, "#8a1218");
  } else {
    g.addColorStop(0, IVORY_HI);
    g.addColorStop(0.38, IVORY);
    g.addColorStop(0.72, IVORY_MID);
    g.addColorStop(1, IVORY_LO);
  }
  return g;
}

function drawTaperedBone(ctx, a, b, w0, w1, tone, fault, part) {
  if (!a || !b) return;
  const n = norm(a, b);
  const p = perp(n);
  ctx.save();
  ctx.shadowColor = `rgba(${glowColor(tone, fault, part)}, ${tone === "bad" && hot(fault, part) ? 0.85 : 0.45})`;
  ctx.shadowBlur = tone === "bad" && hot(fault, part) ? 18 : 10;
  ctx.beginPath();
  ctx.moveTo(a.x + p.x * w0, a.y + p.y * w0);
  ctx.lineTo(b.x + p.x * w1, b.y + p.y * w1);
  ctx.arc(b.x, b.y, w1, Math.atan2(p.y, p.x), Math.atan2(-p.y, -p.x), false);
  ctx.lineTo(a.x - p.x * w0, a.y - p.y * w0);
  ctx.arc(a.x, a.y, w0, Math.atan2(-p.y, -p.x), Math.atan2(p.y, p.x), false);
  ctx.closePath();
  ctx.fillStyle = boneFill(ctx, a, b, tone, fault, part);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = tone === "bad" && hot(fault, part) ? "rgba(255, 80, 90, 0.7)" : "rgba(90, 70, 40, 0.28)";
  ctx.lineWidth = 1;
  ctx.stroke();
  const hi0 = lerp(a, b, 0.18);
  const hi1 = lerp(a, b, 0.82);
  ctx.beginPath();
  ctx.moveTo(hi0.x + p.x * w0 * 0.28, hi0.y + p.y * w0 * 0.28);
  ctx.lineTo(hi1.x + p.x * w1 * 0.22, hi1.y + p.y * w1 * 0.22);
  ctx.strokeStyle = tone === "bad" && hot(fault, part) ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.42)";
  ctx.lineWidth = Math.max(1.2, Math.min(w0, w1) * 0.28);
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.restore();
}

function drawSocket(ctx, p, r, tone, fault, part) {
  if (!p) return;
  ctx.save();
  ctx.shadowColor = `rgba(${glowColor(tone, fault, part)}, 0.7)`;
  ctx.shadowBlur = tone === "bad" && hot(fault, part) ? 16 : 8;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fillStyle = tone === "bad" && hot(fault, part) ? "#5a1014" : SOCKET;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 0.62, 0, Math.PI * 2);
  ctx.fillStyle = tone === "bad" && hot(fault, part) ? BAD : IVORY_MID;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(p.x - r * 0.18, p.y - r * 0.18, r * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.fill();
  ctx.restore();
}

function drawSkull(ctx, nose, lEar, rEar, lEye, rEye, tone, fault) {
  const ears = lEar && rEar ? mid(lEar, rEar) : nose;
  if (!nose && !ears) return;
  const left = lEar || (nose ? { x: nose.x - 18, y: nose.y } : ears);
  const right = rEar || (nose ? { x: nose.x + 18, y: nose.y } : ears);
  const center = mid(left, right) || nose;
  const width = Math.max(28, dist(left, right) * 1.35);
  const height = width * 1.28;
  const angle = Math.atan2((right.y - left.y), (right.x - left.x));
  const tilt = nose && center ? Math.atan2(nose.y - center.y, nose.x - center.x) + Math.PI / 2 : angle;
  ctx.save();
  ctx.translate(center.x, center.y - height * 0.08);
  ctx.rotate(tilt * 0.35 + angle * 0.65);
  ctx.shadowColor = `rgba(${glowColor(tone, fault, "skull")}, 0.55)`;
  ctx.shadowBlur = tone === "bad" && hot(fault, "skull") ? 18 : 12;
  const skullGrad = ctx.createRadialGradient(-width * 0.18, -height * 0.22, width * 0.1, 0, 0, width * 0.7);
  if (tone === "bad" && hot(fault, "skull")) {
    skullGrad.addColorStop(0, "#ffd5d8");
    skullGrad.addColorStop(0.55, BAD);
    skullGrad.addColorStop(1, "#7a1016");
  } else {
    skullGrad.addColorStop(0, IVORY_HI);
    skullGrad.addColorStop(0.55, IVORY);
    skullGrad.addColorStop(1, IVORY_LO);
  }
  ctx.beginPath();
  ctx.ellipse(0, 0, width * 0.52, height * 0.58, 0, 0, Math.PI * 2);
  ctx.fillStyle = skullGrad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.ellipse(0, height * 0.38, width * 0.34, height * 0.22, 0, 0, Math.PI);
  ctx.fillStyle = tone === "bad" && hot(fault, "skull") ? "#c4232d" : IVORY_MID;
  ctx.fill();
  ctx.fillStyle = SOCKET;
  const eyeY = -height * 0.04;
  ctx.beginPath();
  ctx.ellipse(-width * 0.16, eyeY, width * 0.09, height * 0.07, 0, 0, Math.PI * 2);
  ctx.ellipse(width * 0.16, eyeY, width * 0.09, height * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
  if (lEye || rEye) {
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = IVORY_HI;
    ctx.beginPath();
    ctx.arc(-width * 0.16, eyeY, 1.4, 0, Math.PI * 2);
    ctx.arc(width * 0.16, eyeY, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawSpine(ctx, neck, pelvis, tone, fault) {
  if (!neck || !pelvis) return;
  const n = norm(neck, pelvis);
  const p = perp(n);
  const bend = hot(fault, "spine") && tone === "bad" ? 10 : 4;
  const ctrl = {
    x: (neck.x + pelvis.x) / 2 + p.x * bend,
    y: (neck.y + pelvis.y) / 2 + p.y * bend,
  };
  const samples = 9;
  for (let i = 0; i < samples; i += 1) {
    const t = i / (samples - 1);
    const a = (1 - t) * (1 - t);
    const b = 2 * (1 - t) * t;
    const c = t * t;
    const x = a * neck.x + b * ctrl.x + c * pelvis.x;
    const y = a * neck.y + b * ctrl.y + c * pelvis.y;
    const w = 8.4 - t * 1.4;
    const h = 6.6;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(n.y, n.x) + Math.PI / 2);
    ctx.shadowColor = `rgba(${glowColor(tone, fault, "spine")}, 0.7)`;
    ctx.shadowBlur = tone === "bad" && hot(fault, "spine") ? 14 : 7;
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") ctx.roundRect(-w, -h / 2, w * 2, h, 2);
    else ctx.rect(-w, -h / 2, w * 2, h);
    ctx.fillStyle = tone === "bad" && hot(fault, "spine") ? BAD : i < 3 ? IVORY : IVORY_MID;
    ctx.fill();
    ctx.restore();
  }
}

function drawRibcage(ctx, lShoulder, rShoulder, lHip, rHip, tone, fault) {
  const shoulders = mid(lShoulder, rShoulder);
  const hips = mid(lHip, rHip);
  if (!shoulders || !hips) return;
  const chest = lerp(shoulders, hips, 0.28);
  const waist = lerp(shoulders, hips, 0.62);
  const width = Math.max(dist(lShoulder, rShoulder), dist(lHip, rHip) * 1.05, 28);
  ctx.save();
  ctx.shadowColor = `rgba(${glowColor(tone, fault, "ribs")}, 0.45)`;
  ctx.shadowBlur = tone === "bad" && hot(fault, "ribs") ? 16 : 8;
  ctx.lineCap = "round";
  for (let i = 0; i < 6; i += 1) {
    const t = i / 5;
    const y = chest.y + (waist.y - chest.y) * t;
    const rx = width * (0.48 - t * 0.07);
    const ry = 9 + t * 1.8;
    ctx.beginPath();
    ctx.ellipse(chest.x, y, rx, ry, 0, 0.12, Math.PI - 0.12);
    ctx.strokeStyle = tone === "bad" && hot(fault, "ribs") ? BAD : IVORY_MID;
    ctx.lineWidth = 4.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(chest.x, y, rx, ry, 0, Math.PI + 0.12, Math.PI * 2 - 0.12);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(chest.x, y - 1.2, rx, ry, 0, 0.18, Math.PI - 0.18);
    ctx.strokeStyle = tone === "bad" && hot(fault, "ribs") ? "#ffd0d3" : IVORY_HI;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(chest.x, chest.y - 8);
  ctx.lineTo(waist.x, waist.y + 2);
  ctx.lineWidth = 5;
  ctx.strokeStyle = tone === "bad" && hot(fault, "ribs") ? "#ffd0d3" : IVORY;
  ctx.stroke();
  ctx.restore();
}

function drawClavicles(ctx, neck, lShoulder, rShoulder, tone, fault) {
  if (!neck) return;
  drawTaperedBone(ctx, neck, lShoulder, 4.6, 6.2, tone, fault, "clavicle");
  drawTaperedBone(ctx, neck, rShoulder, 4.6, 6.2, tone, fault, "clavicle");
}

function drawPelvis(ctx, lHip, rHip, tone, fault) {
  if (!lHip || !rHip) return;
  const c = mid(lHip, rHip);
  const width = Math.max(36, dist(lHip, rHip) * 1.35);
  const angle = Math.atan2(rHip.y - lHip.y, rHip.x - lHip.x);
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(angle);
  ctx.shadowColor = `rgba(${glowColor(tone, fault, "pelvis")}, 0.55)`;
  ctx.shadowBlur = tone === "bad" && hot(fault, "pelvis") ? 16 : 9;
  ctx.beginPath();
  ctx.moveTo(-width * 0.52, -4);
  ctx.quadraticCurveTo(-width * 0.5, -16, -width * 0.18, -14);
  ctx.quadraticCurveTo(0, -8, width * 0.18, -14);
  ctx.quadraticCurveTo(width * 0.5, -16, width * 0.52, -4);
  ctx.quadraticCurveTo(width * 0.28, 16, 0, 18);
  ctx.quadraticCurveTo(-width * 0.28, 16, -width * 0.52, -4);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, -16, 0, 18);
  if (tone === "bad" && hot(fault, "pelvis")) {
    g.addColorStop(0, "#ffd0d3");
    g.addColorStop(1, BAD);
  } else {
    g.addColorStop(0, IVORY_HI);
    g.addColorStop(1, IVORY_LO);
  }
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
}

function drawHand(ctx, wrist, elbow, tone, fault) {
  if (!wrist || !elbow) return;
  const n = norm(elbow, wrist);
  const tip = { x: wrist.x + n.x * 12, y: wrist.y + n.y * 12 };
  drawTaperedBone(ctx, wrist, tip, 5.2, 3.4, tone, fault, "hand");
}

function drawFoot(ctx, ankle, knee, heel, toe, tone, fault) {
  const base = ankle;
  if (!base) return;
  const tip = toe || (knee ? { x: base.x + (base.x - knee.x) * 0.15 + 14, y: base.y + 6 } : { x: base.x + 14, y: base.y + 4 });
  const back = heel || { x: base.x - 8, y: base.y + 4 };
  drawTaperedBone(ctx, back, tip, 5.4, 3.6, tone, fault, "foot");
}

function haloBehind(ctx, points, width, height, tone) {
  const usable = points.filter(Boolean);
  if (!usable.length) return;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of usable) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const rx = Math.max(40, (maxX - minX) * 0.72);
  const ry = Math.max(60, (maxY - minY) * 0.62);
  const rgb = tone === "bad" ? BAD_GLOW : GOOD_GLOW;
  const g = ctx.createRadialGradient(cx, cy, rx * 0.15, cx, cy, Math.max(rx, ry));
  g.addColorStop(0, `rgba(${rgb}, 0.34)`);
  g.addColorStop(0.55, `rgba(${rgb}, 0.12)`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
}

export function landmarksFromDemoJoints(demoJoints, project) {
  if (!demoJoints || !demoJoints.length) return null;
  const index = [0, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 31, 32];
  const landmarks = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0 }));
  demoJoints.forEach((joint, i) => {
    const id = index[i];
    const point = project ? project(joint, i) : { x: joint[0], y: joint[1] };
    landmarks[id] = { x: point.x, y: point.y, visibility: 0.99 };
  });
  const nose = landmarks[0];
  landmarks[2] = { x: nose.x - 0.012, y: nose.y - 0.01, visibility: 0.9 };
  landmarks[5] = { x: nose.x + 0.012, y: nose.y - 0.01, visibility: 0.9 };
  return landmarks;
}

export function drawAnatomicalSkeleton(ctx, options) {
  const {
    width,
    height,
    point,
    tone = "good",
    fault = null,
  } = options;
  if (!ctx || typeof point !== "function") return;
  const p = (i) => point(i);
  const nose = p(0);
  const lEye = p(2);
  const rEye = p(5);
  const lEar = p(7);
  const rEar = p(8);
  const lShoulder = p(11);
  const rShoulder = p(12);
  const lElbow = p(13);
  const rElbow = p(14);
  const lWrist = p(15);
  const rWrist = p(16);
  const lHip = p(23);
  const rHip = p(24);
  const lKnee = p(25);
  const rKnee = p(26);
  const lAnkle = p(27);
  const rAnkle = p(28);
  const lHeel = p(29);
  const rHeel = p(30);
  const lFoot = p(31);
  const rFoot = p(32);
  const neck = mid(lShoulder, rShoulder) && (lEar || rEar || nose)
    ? lerp(mid(lShoulder, rShoulder), mid(lEar, rEar) || nose, 0.35)
    : mid(lShoulder, rShoulder);
  const pelvis = mid(lHip, rHip);
  const shoulderW = Math.max(42, dist(lShoulder, rShoulder) || 56);

  ctx.save();
  haloBehind(ctx, [nose, lShoulder, rShoulder, lHip, rHip, lAnkle, rAnkle], width, height, tone);

  drawPelvis(ctx, lHip, rHip, tone, fault);
  drawRibcage(ctx, lShoulder, rShoulder, lHip, rHip, tone, fault);
  drawSpine(ctx, neck, pelvis, tone, fault);
  drawClavicles(ctx, neck, lShoulder, rShoulder, tone, fault);

  const limb = Math.max(1.15, shoulderW / 28);
  drawTaperedBone(ctx, neck, mid(lShoulder, rShoulder) || neck, 5.4 * limb, 6.2 * limb, tone, fault, "neck");
  drawTaperedBone(ctx, lShoulder, lElbow, 8.4 * limb, 6.2 * limb, tone, fault, "humerus");
  drawTaperedBone(ctx, rShoulder, rElbow, 8.4 * limb, 6.2 * limb, tone, fault, "humerus");
  drawTaperedBone(ctx, lElbow, lWrist, 5.8 * limb, 4.2 * limb, tone, fault, "radius");
  drawTaperedBone(ctx, rElbow, rWrist, 5.8 * limb, 4.2 * limb, tone, fault, "radius");
  if (lElbow && lWrist) {
    const n = norm(lElbow, lWrist);
    const p = perp(n);
    drawTaperedBone(ctx, { x: lElbow.x + p.x * 3, y: lElbow.y + p.y * 3 }, { x: lWrist.x + p.x * 2, y: lWrist.y + p.y * 2 }, 2.4 * limb, 1.8 * limb, tone, fault, "radius");
  }
  if (rElbow && rWrist) {
    const n = norm(rElbow, rWrist);
    const p = perp(n);
    drawTaperedBone(ctx, { x: rElbow.x - p.x * 3, y: rElbow.y - p.y * 3 }, { x: rWrist.x - p.x * 2, y: rWrist.y - p.y * 2 }, 2.4 * limb, 1.8 * limb, tone, fault, "radius");
  }
  drawTaperedBone(ctx, lHip, lKnee, 11.2 * limb, 8.2 * limb, tone, fault, "femur");
  drawTaperedBone(ctx, rHip, rKnee, 11.2 * limb, 8.2 * limb, tone, fault, "femur");
  drawTaperedBone(ctx, lKnee, lAnkle, 7.6 * limb, 5.2 * limb, tone, fault, "tibia");
  drawTaperedBone(ctx, rKnee, rAnkle, 7.6 * limb, 5.2 * limb, tone, fault, "tibia");
  if (lKnee && lAnkle) {
    const n = norm(lKnee, lAnkle);
    const p = perp(n);
    drawTaperedBone(ctx, { x: lKnee.x + p.x * 4, y: lKnee.y + p.y * 4 }, { x: lAnkle.x + p.x * 3, y: lAnkle.y + p.y * 3 }, 2.6 * limb, 2.0 * limb, tone, fault, "tibia");
  }
  if (rKnee && rAnkle) {
    const n = norm(rKnee, rAnkle);
    const p = perp(n);
    drawTaperedBone(ctx, { x: rKnee.x - p.x * 4, y: rKnee.y - p.y * 4 }, { x: rAnkle.x - p.x * 3, y: rAnkle.y - p.y * 3 }, 2.6 * limb, 2.0 * limb, tone, fault, "tibia");
  }

  drawHand(ctx, lWrist, lElbow, tone, fault);
  drawHand(ctx, rWrist, rElbow, tone, fault);
  drawFoot(ctx, lAnkle, lKnee, lHeel, lFoot, tone, fault);
  drawFoot(ctx, rAnkle, rKnee, rHeel, rFoot, tone, fault);

  drawSkull(ctx, nose, lEar, rEar, lEye, rEye, tone, fault);

  const joints = [
    [lShoulder, 8.2 * limb, "shoulder"],
    [rShoulder, 8.2 * limb, "shoulder"],
    [lElbow, 6.4 * limb, "elbow"],
    [rElbow, 6.4 * limb, "elbow"],
    [lWrist, 4.8 * limb, "wrist"],
    [rWrist, 4.8 * limb, "wrist"],
    [lHip, 7.4 * limb, "hip"],
    [rHip, 7.4 * limb, "hip"],
    [lKnee, 7.2 * limb, "knee"],
    [rKnee, 7.2 * limb, "knee"],
    [lAnkle, 5.6 * limb, "ankle"],
    [rAnkle, 5.6 * limb, "ankle"],
  ];
  for (const [pt, r, part] of joints) drawSocket(ctx, pt, r, tone, fault, part);
  drawPelvis(ctx, lHip, rHip, tone, fault);

  if (tone === "good") {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = "rgba(16, 185, 129, 0.18)";
    ctx.lineWidth = 10;
    ctx.beginPath();
    if (lShoulder && rAnkle) {
      ctx.moveTo(lShoulder.x, lShoulder.y);
      ctx.lineTo((pelvis || lShoulder).x, (pelvis || lShoulder).y);
    }
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

export function canvasPointFromLandmark(landmark, box, minVis = 0.35) {
  if (!landmark || vis(landmark) < minVis) return null;
  return { x: box.x + landmark.x * box.w, y: box.y + landmark.y * box.h };
}
