/**
 * Textbook demo joints for the animated coach skeleton.
 * MediaPipe curves still drive coaching metrics; the visible demo is rebuilt
 * from a sagittal kinematic model so hinges, squats, and lockouts stay athletic.
 *
 * Joint order matches motion-curves.json:
 * nose, lEar, rEar, lShoulder, rShoulder, lElbow, rElbow, lWrist, rWrist,
 * lHip, rHip, lKnee, rKnee, lAnkle, rAnkle, lToe, rToe.
 * Coordinates are side-view, X forward, Y down.
 */

const DEG = Math.PI / 180;

const BODY = {
  ankleY: 1.46,
  shin: 0.73,
  thigh: 0.74,
  torso: 1.0,
  neck: 0.22,
  head: 0.2,
  upper: 0.58,
  forearm: 0.52,
  foot: 0.27,
  stance: 0.03,
};

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function ease(t) {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 2 * x * x : 1 - ((-2 * x + 2) ** 2) / 2;
}

function downUp(u, bottom = 0.5) {
  const t = clamp(u, 0, 1);
  if (t <= bottom) return ease(t / Math.max(0.001, bottom));
  return 1 - ease((t - bottom) / Math.max(0.001, 1 - bottom));
}

function solveKnee(hip, ankle, thigh, shin, face = 1) {
  const dx = ankle.x - hip.x;
  const dy = ankle.y - hip.y;
  const dist = Math.hypot(dx, dy) || 1e-6;
  const maxd = thigh + shin - 1e-4;
  const mind = Math.abs(thigh - shin) + 1e-4;
  const d = clamp(dist, mind, maxd);
  const ux = dx / dist;
  const uy = dy / dist;
  const a = (thigh * thigh - shin * shin + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, thigh * thigh - a * a));
  const mx = hip.x + ux * a;
  const my = hip.y + uy * a;
  const k1 = { x: mx - uy * h, y: my + ux * h };
  const k2 = { x: mx + uy * h, y: my - ux * h };
  return k1.x * face >= k2.x * face ? k1 : k2;
}

function armHang(shoulder, length, xBias = 0) {
  return { x: shoulder.x + xBias, y: shoulder.y + length };
}

function armTo(shoulder, wrist, upper, forearm, bend = 1) {
  const dx = wrist.x - shoulder.x;
  const dy = wrist.y - shoulder.y;
  const dist = Math.hypot(dx, dy) || 1e-6;
  const maxd = upper + forearm - 1e-4;
  const d = Math.min(dist, maxd);
  const ux = dx / dist;
  const uy = dy / dist;
  const a = (upper * upper - forearm * forearm + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, upper * upper - a * a));
  return {
    elbow: { x: shoulder.x + ux * a - uy * h * bend, y: shoulder.y + uy * a + ux * h * bend },
    wrist: { x: shoulder.x + ux * d, y: shoulder.y + uy * d },
  };
}

function pack(pose) {
  const pair = (point, side) => [point.x + side * BODY.stance, point.y];
  return [
    [pose.nose.x, pose.nose.y],
    pair(pose.ear, -1),
    pair(pose.ear, 1),
    pair(pose.shoulder, -1),
    pair(pose.shoulder, 1),
    pair(pose.lElbow || pose.elbow, -0.4),
    pair(pose.rElbow || pose.elbow, 0.4),
    pair(pose.lWrist || pose.wrist, -0.4),
    pair(pose.rWrist || pose.wrist, 0.4),
    pair(pose.hip, -1),
    pair(pose.hip, 1),
    pair(pose.lKnee || pose.knee, -1),
    pair(pose.rKnee || pose.knee, 1),
    pair(pose.lAnkle || pose.ankle, -1),
    pair(pose.rAnkle || pose.ankle, 1),
    pair(pose.lToe || pose.toe, -1),
    pair(pose.rToe || pose.toe, 1),
  ];
}

function standingBase() {
  const ankle = { x: 0, y: BODY.ankleY };
  const knee = { x: 0.025, y: BODY.ankleY - BODY.shin };
  const hip = { x: 0.01, y: knee.y - BODY.thigh + 0.01 };
  const shoulder = { x: hip.x + 0.01, y: hip.y - BODY.torso };
  const ear = { x: shoulder.x + 0.03, y: shoulder.y - BODY.neck };
  const nose = { x: ear.x + 0.12, y: ear.y + 0.02 };
  const toe = { x: ankle.x + BODY.foot, y: BODY.ankleY + 0.02 };
  return { ankle, knee, hip, shoulder, ear, nose, toe };
}

function hingePose(amount, options = {}) {
  const h = clamp(amount, 0, 1);
  const stand = standingBase();
  const lean = lerp(2, options.leanDeg ?? 48, h) * DEG;
  const hip = {
    x: lerp(stand.hip.x, options.hipBack ?? -0.56, h),
    y: lerp(stand.hip.y, options.hipDrop ?? 0.16, h),
  };
  const ankle = stand.ankle;
  const knee = h < 0.08 ? stand.knee : solveKnee(hip, ankle, BODY.thigh, BODY.shin, 1);
  const shoulder = {
    x: hip.x + Math.sin(lean) * BODY.torso,
    y: hip.y - Math.cos(lean) * BODY.torso,
  };
  const ear = {
    x: shoulder.x + Math.sin(lean) * BODY.neck + 0.02,
    y: shoulder.y - Math.cos(lean) * BODY.neck,
  };
  const nose = {
    x: ear.x + Math.sin(lean) * 0.18 + 0.05,
    y: ear.y - Math.cos(lean) * 0.16 + 0.03,
  };
  const toe = stand.toe;
  return { ankle, knee, hip, shoulder, ear, nose, toe, lean, h };
}

function deadliftJoints(u) {
  const pose = hingePose(downUp(u, 0.62), { leanDeg: 48, hipBack: -0.56, hipDrop: 0.16 });
  const reach = BODY.upper + BODY.forearm;
  const wristY = Math.min(BODY.ankleY - 0.18, pose.shoulder.y + reach * 0.98);
  const wrist = { x: pose.shoulder.x + 0.01, y: wristY };
  const arm = armTo(pose.shoulder, wrist, BODY.upper, BODY.forearm, 1);
  return pack({ ...pose, elbow: arm.elbow, wrist: arm.wrist });
}

function swingJoints(u) {
  const t = clamp(u, 0, 1);
  let hinge = 0;
  let lift = 1;
  if (t < 0.34) {
    const drop = ease(t / 0.34);
    hinge = drop;
    lift = 1 - drop;
  } else if (t < 0.7) {
    const drive = (t - 0.34) / 0.36;
    hinge = 1 - ease(drive);
    lift = ease(drive);
  }
  const pose = hingePose(hinge, { leanDeg: 47, hipBack: -0.54, hipDrop: 0.15 });
  let wrist;
  let elbow;
  if (lift > 0.02 && hinge < 0.55) {
    wrist = {
      x: pose.shoulder.x + lerp(0.18, 0.9, lift),
      y: pose.shoulder.y + lerp(0.55, 0.1, lift),
    };
    const arm = armTo(pose.shoulder, wrist, BODY.upper, BODY.forearm, 0.15);
    elbow = arm.elbow;
    wrist = arm.wrist;
  } else {
    const hike = hinge;
    wrist = {
      x: lerp(pose.shoulder.x + 0.02, pose.hip.x + 0.08, hike),
      y: lerp(pose.shoulder.y + BODY.upper + BODY.forearm, pose.hip.y + 0.42, hike),
    };
    const arm = armTo(pose.shoulder, wrist, BODY.upper, BODY.forearm, 1);
    elbow = arm.elbow;
    wrist = arm.wrist;
  }
  return pack({ ...pose, elbow, wrist });
}

function squatJoints(u) {
  const s = downUp(u, 0.51);
  const stand = standingBase();
  const lean = lerp(3, 18, s) * DEG;
  const hip = {
    x: lerp(stand.hip.x, -0.14, s),
    y: lerp(stand.hip.y, 0.4, s),
  };
  const ankle = stand.ankle;
  const knee = s < 0.08 ? stand.knee : solveKnee(hip, ankle, BODY.thigh, BODY.shin, 1);
  const shoulder = {
    x: hip.x + Math.sin(lean) * BODY.torso,
    y: hip.y - Math.cos(lean) * BODY.torso,
  };
  const ear = {
    x: shoulder.x + Math.sin(lean) * BODY.neck + 0.02,
    y: shoulder.y - Math.cos(lean) * BODY.neck,
  };
  const nose = {
    x: ear.x + Math.sin(lean) * 0.16 + 0.05,
    y: ear.y - Math.cos(lean) * 0.15 + 0.03,
  };
  const wrist = {
    x: shoulder.x + 0.16,
    y: shoulder.y + 0.28,
  };
  const elbow = {
    x: shoulder.x + 0.08,
    y: shoulder.y + 0.42,
  };
  return pack({
    ankle,
    knee,
    hip,
    shoulder,
    ear,
    nose,
    toe: stand.toe,
    elbow,
    wrist,
  });
}

function rowJoints(u, gorilla = false) {
  const pose = hingePose(1, { leanDeg: gorilla ? 50 : 46, hipBack: gorilla ? -0.52 : -0.54, hipDrop: 0.16 });
  const pull = downUp(u, 0.44);
  const hangWrist = { x: pose.shoulder.x + 0.02, y: pose.shoulder.y + BODY.upper + BODY.forearm * 0.96 };
  const hang = armTo(pose.shoulder, hangWrist, BODY.upper, BODY.forearm, 1);
  const pulledWrist = { x: pose.hip.x + 0.1, y: pose.hip.y + 0.06 };
  const pulled = armTo(pose.shoulder, pulledWrist, BODY.upper, BODY.forearm, -1);
  const work = {
    elbow: { x: lerp(hang.elbow.x, pulled.elbow.x, pull), y: lerp(hang.elbow.y, pulled.elbow.y, pull) },
    wrist: { x: lerp(hang.wrist.x, pulled.wrist.x, pull), y: lerp(hang.wrist.y, pulled.wrist.y, pull) },
  };
  const brace = gorilla
    ? hang
    : {
        elbow: { x: pose.hip.x + 0.16, y: pose.hip.y - 0.08 },
        wrist: { x: pose.hip.x + 0.22, y: pose.hip.y + 0.02 },
      };
  return pack({
    ...pose,
    lElbow: brace.elbow,
    rElbow: work.elbow,
    lWrist: brace.wrist,
    rWrist: work.wrist,
  });
}

function marchJoints(u) {
  const stand = standingBase();
  const phase = (Math.sin(clamp(u, 0, 1) * Math.PI * 2) + 1) / 2;
  const lift = ease(phase);
  const lAnkle = { x: stand.ankle.x, y: stand.ankle.y };
  const rAnkle = { x: stand.ankle.x + 0.04, y: lerp(stand.ankle.y, stand.ankle.y - 0.38, lift) };
  const lKnee = stand.knee;
  const rKnee = {
    x: stand.hip.x + 0.22,
    y: lerp(stand.knee.y, stand.hip.y + 0.28, lift),
  };
  const wrist = { x: stand.hip.x + 0.08, y: stand.hip.y + 0.22 };
  const elbow = { x: stand.shoulder.x + 0.04, y: stand.shoulder.y + 0.5 };
  return pack({
    ...stand,
    lAnkle,
    rAnkle,
    lKnee,
    rKnee,
    lToe: { x: lAnkle.x + BODY.foot, y: lAnkle.y + 0.02 },
    rToe: { x: rAnkle.x + BODY.foot * 0.7, y: rAnkle.y + 0.08 },
    elbow,
    wrist,
  });
}

function haloJoints(u) {
  const stand = standingBase();
  const ang = clamp(u, 0, 1) * Math.PI * 2;
  const cx = stand.shoulder.x + 0.04;
  const cy = stand.ear.y + 0.02;
  const wrist = { x: cx + Math.cos(ang) * 0.16, y: cy + Math.sin(ang) * 0.2 };
  const elbow = {
    x: stand.shoulder.x + 0.18 + Math.cos(ang) * 0.08,
    y: stand.shoulder.y - 0.08 + Math.sin(ang) * 0.16,
  };
  return pack({ ...stand, elbow, wrist });
}

function plankJoints(u) {
  const pull = downUp(u, 0.41);
  const hip = { x: 0, y: 0.02 };
  const shoulder = { x: -1.0, y: -0.08 };
  const ear = { x: -1.2, y: -0.12 };
  const nose = { x: -1.38, y: -0.08 };
  const knee = { x: 0.72, y: 0.18 };
  const ankle = { x: 1.38, y: 0.34 };
  const toe = { x: 1.52, y: 0.5 };
  const plantWrist = { x: -1.02, y: 0.62 };
  const plantElbow = { x: -1.04, y: 0.28 };
  const reachWrist = { x: lerp(-0.2, 0.55, pull), y: 0.58 };
  const reachElbow = { x: lerp(-0.42, 0.18, pull), y: 0.28 };
  return pack({
    hip,
    shoulder,
    ear,
    nose,
    knee,
    ankle,
    toe,
    lElbow: plantElbow,
    rElbow: reachElbow,
    lWrist: plantWrist,
    rWrist: reachWrist,
  });
}

function sweepJoints(u) {
  const pose = hingePose(downUp(u, 0.5), { leanDeg: 46, hipBack: -0.5, hipDrop: 0.14 });
  const step = downUp(u, 0.5);
  const frontAnkle = { x: pose.ankle.x + 0.34 * step, y: pose.ankle.y };
  const frontKnee = step < 0.08 ? pose.knee : solveKnee(pose.hip, frontAnkle, BODY.thigh, BODY.shin, 1);
  const wrist = {
    x: lerp(pose.shoulder.x + 0.06, frontAnkle.x + 0.04, pose.h),
    y: lerp(pose.hip.y + 0.1, frontAnkle.y - 0.08, pose.h),
  };
  const arm = armTo(pose.shoulder, wrist, BODY.upper, BODY.forearm, 1);
  return pack({
    ...pose,
    rAnkle: frontAnkle,
    rKnee: frontKnee,
    rToe: { x: frontAnkle.x + BODY.foot, y: frontAnkle.y + 0.02 },
    elbow: arm.elbow,
    wrist: arm.wrist,
  });
}

function hingeWarmupJoints(u) {
  const pose = hingePose(downUp(u, 0.55), { leanDeg: 45, hipBack: -0.58, hipDrop: 0.14 });
  const wrist = { x: pose.shoulder.x + 0.1, y: pose.hip.y + 0.28 };
  const arm = armTo(pose.shoulder, wrist, BODY.upper, BODY.forearm, 1);
  return pack({ ...pose, elbow: arm.elbow, wrist: arm.wrist });
}

function circlesSideJoints(u) {
  const stand = standingBase();
  const ang = clamp(u, 0, 1) * Math.PI * 2;
  const wrist = {
    x: stand.shoulder.x + 0.08 + Math.cos(ang) * 0.42,
    y: stand.shoulder.y - Math.sin(ang) * 0.62,
  };
  const elbow = {
    x: stand.shoulder.x + 0.04 + Math.cos(ang) * 0.22,
    y: stand.shoulder.y - Math.sin(ang) * 0.34,
  };
  return pack({ ...stand, elbow, wrist });
}

function packFront(pose) {
  const stance = {
    ear: 0.1,
    shoulder: 0.2,
    elbow: 0.26,
    wrist: 0.24,
    hip: 0.12,
    knee: 0.13,
    ankle: 0.12,
    toe: 0.12,
  };
  const midX = pose.hip ? pose.hip.x * 0.15 : 0;
  const y = (point, fallback) => (point || fallback).y;
  const side = (point, fallback, width, sign) => [midX + sign * width, y(point, fallback)];
  const lElbow = pose.lElbow || pose.elbow;
  const rElbow = pose.rElbow || pose.elbow;
  const lWrist = pose.lWrist || pose.wrist;
  const rWrist = pose.rWrist || pose.wrist;
  return [
    [midX, pose.nose.y],
    side(pose.ear, pose.nose, stance.ear, -1),
    side(pose.ear, pose.nose, stance.ear, 1),
    side(pose.shoulder, pose.hip, stance.shoulder, -1),
    side(pose.shoulder, pose.hip, stance.shoulder, 1),
    pose.lElbow ? [Math.abs(pose.lElbow.x) > 0.08 ? pose.lElbow.x : midX - stance.elbow, pose.lElbow.y] : side(lElbow, pose.shoulder, stance.elbow, -1),
    pose.rElbow ? [Math.abs(pose.rElbow.x) > 0.08 ? pose.rElbow.x : midX + stance.elbow, pose.rElbow.y] : side(rElbow, pose.shoulder, stance.elbow, 1),
    pose.lWrist ? [Math.abs(pose.lWrist.x) > 0.08 ? pose.lWrist.x : midX - stance.wrist, pose.lWrist.y] : side(lWrist, pose.shoulder, stance.wrist, -1),
    pose.rWrist ? [Math.abs(pose.rWrist.x) > 0.08 ? pose.rWrist.x : midX + stance.wrist, pose.rWrist.y] : side(rWrist, pose.shoulder, stance.wrist, 1),
    side(pose.hip, pose.knee, stance.hip, -1),
    side(pose.hip, pose.knee, stance.hip, 1),
    side(pose.lKnee || pose.knee, pose.hip, stance.knee, -1),
    side(pose.rKnee || pose.knee, pose.hip, stance.knee, 1),
    side(pose.lAnkle || pose.ankle, pose.knee, stance.ankle, -1),
    side(pose.rAnkle || pose.ankle, pose.knee, stance.ankle, 1),
    [midX - stance.toe, y(pose.lToe || pose.toe, pose.ankle) + 0.01],
    [midX + stance.toe, y(pose.rToe || pose.toe, pose.ankle) + 0.01],
  ];
}

function marchFrontJoints(u) {
  const stand = standingBase();
  const phase = (Math.sin(clamp(u, 0, 1) * Math.PI * 2) + 1) / 2;
  const lift = ease(phase);
  return packFront({
    ...stand,
    nose: { x: 0, y: stand.nose.y },
    lAnkle: { x: stand.ankle.x, y: stand.ankle.y },
    rAnkle: { x: stand.ankle.x, y: lerp(stand.ankle.y, stand.ankle.y - 0.36, lift) },
    lKnee: stand.knee,
    rKnee: { x: stand.knee.x, y: lerp(stand.knee.y, stand.hip.y + 0.26, lift) },
    lToe: { x: stand.ankle.x, y: stand.ankle.y + 0.02 },
    rToe: { x: stand.ankle.x, y: lerp(stand.ankle.y + 0.02, stand.ankle.y - 0.28, lift) },
    lElbow: { x: stand.shoulder.x, y: stand.shoulder.y + 0.5 },
    rElbow: { x: stand.shoulder.x, y: stand.shoulder.y + 0.5 },
    lWrist: { x: stand.hip.x, y: stand.hip.y + 0.22 },
    rWrist: { x: stand.hip.x, y: stand.hip.y + 0.22 },
  });
}

function haloFrontJoints(u) {
  const stand = standingBase();
  const ang = clamp(u, 0, 1) * Math.PI * 2;
  const wrist = {
    x: Math.cos(ang) * 0.22,
    y: stand.ear.y + 0.02 + Math.sin(ang) * 0.18,
  };
  const elbow = {
    x: Math.cos(ang) * 0.28,
    y: stand.shoulder.y - 0.04 + Math.sin(ang) * 0.12,
  };
  return packFront({
    ...stand,
    nose: { x: 0, y: stand.nose.y },
    lElbow: { x: -0.22, y: stand.shoulder.y + 0.18 },
    rElbow: elbow,
    lWrist: { x: wrist.x * 0.35 - 0.04, y: wrist.y + 0.04 },
    rWrist: wrist,
  });
}

function circlesFrontJoints(u) {
  const stand = standingBase();
  const ang = clamp(u, 0, 1) * Math.PI * 2;
  const lift = Math.sin(ang);
  const out = 0.72 + Math.max(0, Math.cos(ang)) * 0.06;
  const wristY = stand.shoulder.y - lift * 0.7;
  const elbowY = stand.shoulder.y - lift * 0.38;
  return packFront({
    ...stand,
    nose: { x: 0, y: stand.nose.y },
    lElbow: { x: -Math.max(0.28, out * 0.62), y: elbowY },
    rElbow: { x: Math.max(0.28, out * 0.62), y: elbowY },
    lWrist: { x: -out, y: wristY },
    rWrist: { x: out, y: wristY },
  });
}

function sweepFrontJoints(u) {
  const drop = downUp(u, 0.5);
  const stand = standingBase();
  return packFront({
    nose: { x: 0, y: lerp(stand.nose.y, stand.nose.y + 0.34, drop) },
    ear: { x: 0, y: lerp(stand.ear.y, stand.ear.y + 0.32, drop) },
    shoulder: { x: 0, y: lerp(stand.shoulder.y, stand.shoulder.y + 0.28, drop) },
    hip: { x: 0, y: lerp(stand.hip.y, stand.hip.y + 0.22, drop) },
    knee: stand.knee,
    ankle: stand.ankle,
    toe: stand.toe,
    lAnkle: stand.ankle,
    rAnkle: stand.ankle,
    lKnee: { x: 0, y: lerp(stand.knee.y, stand.knee.y + 0.06, drop) },
    rKnee: { x: 0, y: lerp(stand.knee.y, stand.knee.y + 0.06, drop) },
    lToe: stand.toe,
    rToe: stand.toe,
    lElbow: { x: -0.22, y: lerp(stand.shoulder.y + 0.5, stand.knee.y - 0.08, drop) },
    rElbow: { x: 0.22, y: lerp(stand.shoulder.y + 0.5, stand.knee.y - 0.08, drop) },
    lWrist: { x: -0.18, y: lerp(stand.hip.y + 0.34, stand.knee.y + 0.18, drop) },
    rWrist: { x: 0.18, y: lerp(stand.hip.y + 0.34, stand.knee.y + 0.18, drop) },
  });
}

function hingeWarmupFrontJoints(u) {
  const h = downUp(u, 0.55);
  const stand = standingBase();
  return packFront({
    nose: { x: 0, y: lerp(stand.nose.y, stand.nose.y + 0.28, h) },
    ear: { x: 0, y: lerp(stand.ear.y, stand.ear.y + 0.26, h) },
    shoulder: { x: 0, y: lerp(stand.shoulder.y, stand.shoulder.y + 0.22, h) },
    hip: { x: 0, y: lerp(stand.hip.y, stand.hip.y + 0.2, h) },
    knee: { x: 0, y: lerp(stand.knee.y, stand.knee.y + 0.08, h) },
    ankle: stand.ankle,
    toe: stand.toe,
    lKnee: { x: 0, y: lerp(stand.knee.y, stand.knee.y - 0.02, h) },
    rKnee: { x: 0, y: lerp(stand.knee.y, stand.knee.y - 0.02, h) },
    lElbow: { x: -0.28, y: lerp(stand.shoulder.y + 0.5, stand.hip.y + 0.28, h) },
    rElbow: { x: 0.28, y: lerp(stand.shoulder.y + 0.5, stand.hip.y + 0.28, h) },
    lWrist: { x: -0.24, y: lerp(stand.hip.y + 0.36, stand.hip.y + 0.42, h) },
    rWrist: { x: 0.24, y: lerp(stand.hip.y + 0.36, stand.hip.y + 0.42, h) },
  });
}

function pressFrontJoints(u) {
  const stand = standingBase();
  const lift = downUp(u, 0.5);
  const wristY = lerp(stand.shoulder.y + 0.22, stand.nose.y - 0.28, lift);
  const elbowY = lerp(stand.shoulder.y + 0.38, stand.shoulder.y - 0.08, lift);
  return packFront({
    ...stand,
    nose: { x: 0, y: stand.nose.y },
    lElbow: { x: stand.shoulder.x, y: elbowY },
    rElbow: { x: stand.shoulder.x, y: elbowY },
    lWrist: { x: stand.shoulder.x, y: wristY },
    rWrist: { x: stand.shoulder.x, y: wristY },
  });
}

function sideJointsFor(exerciseId, u, options = {}) {
  const id = exerciseId || "deadlift";
  if (options.warmupMove === "hinges") return hingeWarmupJoints(u);
  if (options.warmupMove === "shoulders") return circlesSideJoints(u);
  if (options.warmupMove === "sweeps" || (options.warmup && id === "deadlift" && options.warmupMove !== "hinges")) return sweepJoints(u);
  if (id === "deadlift" || id === "hinge") return deadliftJoints(u);
  if (id === "swing") return swingJoints(u);
  if (id === "squat") return squatJoints(u);
  if (id === "row") return rowJoints(u, false);
  if (id === "gorilla") return rowJoints(u, true);
  if (id === "march") return marchJoints(u);
  if (id === "halo") return haloJoints(u);
  if (id === "plank") return plankJoints(u);
  if (id === "press") return pressFrontJoints(u);
  return deadliftJoints(u);
}

function frontJointsFor(exerciseId, u, options = {}) {
  const id = exerciseId || "deadlift";
  if (options.warmupMove === "shoulders") return circlesFrontJoints(u);
  if (options.warmupMove === "sweeps") return sweepFrontJoints(u);
  if (options.warmupMove === "hinges") return hingeWarmupFrontJoints(u);
  if (id === "march") return marchFrontJoints(u);
  if (id === "halo") return haloFrontJoints(u);
  if (id === "press") return pressFrontJoints(u);
  const side = sideJointsFor(id, u, options);
  const rebuilt = {
    nose: { x: 0, y: side[0][1] },
    ear: { x: 0, y: side[1][1] },
    shoulder: { x: 0, y: side[3][1] },
    elbow: { x: 0, y: side[5][1] },
    wrist: { x: 0, y: side[7][1] },
    hip: { x: 0, y: side[9][1] },
    knee: { x: 0, y: side[11][1] },
    ankle: { x: 0, y: side[13][1] },
    toe: { x: 0, y: side[15][1] },
    lElbow: { x: 0, y: side[5][1] },
    rElbow: { x: 0, y: side[6][1] },
    lWrist: { x: 0, y: side[7][1] },
    rWrist: { x: 0, y: side[8][1] },
    lKnee: { x: 0, y: side[11][1] },
    rKnee: { x: 0, y: side[12][1] },
    lAnkle: { x: 0, y: side[13][1] },
    rAnkle: { x: 0, y: side[14][1] },
    lToe: { x: 0, y: side[15][1] },
    rToe: { x: 0, y: side[16][1] },
  };
  return packFront(rebuilt);
}

export function textbookDemoJoints(exerciseId, u, options = {}) {
  if (options.view === "front") return frontJointsFor(exerciseId, u, options);
  return sideJointsFor(exerciseId, u, options);
}

export function demoJointBounds(joints) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [x, y] of joints || []) {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  return { minX, maxX, minY, maxY };
}
