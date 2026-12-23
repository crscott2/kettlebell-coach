/**
 * Textbook demo joints for the animated coach skeleton.
 * MediaPipe curves still drive coaching metrics; the visible demo is a true
 * 3D kinematic pose. Side view and Front view only orbit the camera.
 *
 * Joint order matches motion-curves.json:
 * nose, lEar, rEar, lShoulder, rShoulder, lElbow, rElbow, lWrist, rWrist,
 * lHip, rHip, lKnee, rKnee, lAnkle, rAnkle, lToe, rToe.
 * Coordinates: X left/right, Y down, Z forward. The figure faces +Z.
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
  hip: 0.11,
  knee: 0.12,
  ankle: 0.12,
  shoulder: 0.19,
  ear: 0.08,
  handle: 0.045,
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

function vec(x, y, z) {
  return { x, y, z };
}

function add(a, b) {
  return vec(a.x + b.x, a.y + b.y, a.z + b.z);
}

function sub(a, b) {
  return vec(a.x - b.x, a.y - b.y, a.z - b.z);
}

function scale(a, s) {
  return vec(a.x * s, a.y * s, a.z * s);
}

function cross(a, b) {
  return vec(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
}

function length(a) {
  return Math.hypot(a.x, a.y, a.z);
}

function normalize(a) {
  const mag = length(a) || 1e-6;
  return scale(a, 1 / mag);
}

function lerp3(a, b, t) {
  return vec(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t));
}

function solveKnee(hip, ankle, thigh, shin) {
  const dz = ankle.z - hip.z;
  const dy = ankle.y - hip.y;
  const dist = Math.hypot(dz, dy) || 1e-6;
  const maxd = thigh + shin - 1e-4;
  const mind = Math.abs(thigh - shin) + 1e-4;
  const d = clamp(dist, mind, maxd);
  const uz = dz / dist;
  const uy = dy / dist;
  const a = (thigh * thigh - shin * shin + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, thigh * thigh - a * a));
  const mz = hip.z + uz * a;
  const my = hip.y + uy * a;
  const k1 = { z: mz - uy * h, y: my + uz * h };
  const k2 = { z: mz + uy * h, y: my - uz * h };
  const pick = k1.z >= k2.z ? k1 : k2;
  return vec(ankle.x, pick.y, pick.z);
}

function armHang(shoulder, length, zBias = 0.02) {
  return vec(shoulder.x, shoulder.y + length, shoulder.z + zBias);
}

function armTo(shoulder, wrist, upper, forearm, bend = 1) {
  const delta = sub(wrist, shoulder);
  const dist = length(delta) || 1e-6;
  const maxd = upper + forearm - 1e-4;
  const d = Math.min(dist, maxd);
  const dir = scale(delta, 1 / dist);
  const target = add(shoulder, scale(dir, d));
  const a = (upper * upper - forearm * forearm + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, upper * upper - a * a));
  const mid = add(shoulder, scale(dir, a));
  let pole = vec(bend >= 0 ? Math.sign(shoulder.x || 1) * 0.15 : 0, 0.15, -1);
  if (Math.abs(shoulder.x) < 0.02) pole = vec(0, 0.2, -1);
  let axis = cross(dir, pole);
  if (length(axis) < 1e-5) axis = cross(dir, vec(1, 0, 0));
  axis = normalize(axis);
  const side = bend >= 0 ? 1 : -1;
  return {
    elbow: add(mid, scale(axis, h * side)),
    wrist: target,
  };
}

function pack(pose) {
  const lShoulder = pose.lShoulder || vec(pose.shoulder.x - BODY.shoulder, pose.shoulder.y, pose.shoulder.z);
  const rShoulder = pose.rShoulder || vec(pose.shoulder.x + BODY.shoulder, pose.shoulder.y, pose.shoulder.z);
  const lHip = pose.lHip || vec(pose.hip.x - BODY.hip, pose.hip.y, pose.hip.z);
  const rHip = pose.rHip || vec(pose.hip.x + BODY.hip, pose.hip.y, pose.hip.z);
  const lKnee = pose.lKnee || vec(pose.knee.x - BODY.knee, pose.knee.y, pose.knee.z);
  const rKnee = pose.rKnee || vec(pose.knee.x + BODY.knee, pose.knee.y, pose.knee.z);
  const lAnkle = pose.lAnkle || vec(pose.ankle.x - BODY.ankle, pose.ankle.y, pose.ankle.z);
  const rAnkle = pose.rAnkle || vec(pose.ankle.x + BODY.ankle, pose.ankle.y, pose.ankle.z);
  const lToe = pose.lToe || vec(lAnkle.x, lAnkle.y + 0.02, lAnkle.z + BODY.foot);
  const rToe = pose.rToe || vec(rAnkle.x, rAnkle.y + 0.02, rAnkle.z + BODY.foot);
  const lEar = pose.lEar || vec(pose.ear.x - BODY.ear, pose.ear.y, pose.ear.z);
  const rEar = pose.rEar || vec(pose.ear.x + BODY.ear, pose.ear.y, pose.ear.z);
  const lWrist = pose.lWrist || pose.wrist;
  const rWrist = pose.rWrist || pose.wrist;
  const lElbow = pose.lElbow || pose.elbow;
  const rElbow = pose.rElbow || pose.elbow;
  const out = (p) => [p.x, p.y, p.z];
  return [
    out(pose.nose),
    out(lEar),
    out(rEar),
    out(lShoulder),
    out(rShoulder),
    out(lElbow),
    out(rElbow),
    out(lWrist),
    out(rWrist),
    out(lHip),
    out(rHip),
    out(lKnee),
    out(rKnee),
    out(lAnkle),
    out(rAnkle),
    out(lToe),
    out(rToe),
  ];
}

function standingBase() {
  const ankle = vec(0, BODY.ankleY, 0);
  const knee = vec(0, BODY.ankleY - BODY.shin, 0.025);
  const hip = vec(0, knee.y - BODY.thigh + 0.01, 0.01);
  const shoulder = vec(0, hip.y - BODY.torso, hip.z + 0.01);
  const ear = vec(0, shoulder.y - BODY.neck, shoulder.z + 0.03);
  const nose = vec(0, ear.y + 0.02, ear.z + 0.12);
  const toe = vec(0, BODY.ankleY + 0.02, ankle.z + BODY.foot);
  return { ankle, knee, hip, shoulder, ear, nose, toe };
}

function hingePose(amount, options = {}) {
  const h = clamp(amount, 0, 1);
  const stand = standingBase();
  const lean = lerp(2, options.leanDeg ?? 48, h) * DEG;
  const hip = vec(
    0,
    lerp(stand.hip.y, stand.hip.y + (options.hipDrop ?? 0.16), h),
    lerp(stand.hip.z, options.hipBack ?? -0.56, h),
  );
  const ankle = stand.ankle;
  const knee = h < 0.08 ? stand.knee : solveKnee(hip, ankle, BODY.thigh, BODY.shin);
  const shoulder = vec(
    0,
    hip.y - Math.cos(lean) * BODY.torso,
    hip.z + Math.sin(lean) * BODY.torso,
  );
  const ear = vec(
    0,
    shoulder.y - Math.cos(lean) * BODY.neck,
    shoulder.z + Math.sin(lean) * BODY.neck + 0.02,
  );
  const nose = vec(
    0,
    ear.y - Math.cos(lean) * 0.16 + 0.03,
    ear.z + Math.sin(lean) * 0.18 + 0.05,
  );
  return { ankle, knee, hip, shoulder, ear, nose, toe: stand.toe, lean, h };
}

function clampReach(shoulder, wrist) {
  const delta = sub(wrist, shoulder);
  const dist = length(delta);
  const maxd = BODY.upper + BODY.forearm - 0.02;
  if (dist <= maxd) return wrist;
  return add(shoulder, scale(delta, maxd / dist));
}

function bothHands(shoulder, wrist, bend = 1) {
  const lShoulder = vec(-BODY.shoulder, shoulder.y, shoulder.z);
  const rShoulder = vec(BODY.shoulder, shoulder.y, shoulder.z);
  const lWrist = clampReach(lShoulder, vec(wrist.x - BODY.handle, wrist.y, wrist.z));
  const rWrist = clampReach(rShoulder, vec(wrist.x + BODY.handle, wrist.y, wrist.z));
  const left = armTo(lShoulder, lWrist, BODY.upper, BODY.forearm, bend);
  const right = armTo(rShoulder, rWrist, BODY.upper, BODY.forearm, bend);
  return {
    lShoulder,
    rShoulder,
    lElbow: left.elbow,
    rElbow: right.elbow,
    lWrist: left.wrist,
    rWrist: right.wrist,
  };
}

function deadliftJoints(u) {
  const pose = hingePose(downUp(u, 0.62), { leanDeg: 48, hipBack: -0.56, hipDrop: 0.16 });
  const reach = BODY.upper + BODY.forearm;
  const wrist = vec(0, Math.min(BODY.ankleY - 0.18, pose.shoulder.y + reach * 0.98), pose.shoulder.z + 0.02);
  return pack({ ...pose, ...bothHands(pose.shoulder, wrist, 1) });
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
  if (lift > 0.02 && hinge < 0.55) {
    wrist = vec(
      0,
      pose.shoulder.y + lerp(0.55, 0.1, lift),
      pose.shoulder.z + lerp(0.18, 0.9, lift),
    );
    return pack({ ...pose, ...bothHands(pose.shoulder, wrist, 0.15) });
  }
  const hike = hinge;
  wrist = vec(
    0,
    lerp(pose.shoulder.y + BODY.upper + BODY.forearm, pose.hip.y + 0.42, hike),
    lerp(pose.shoulder.z + 0.02, pose.hip.z + 0.08, hike),
  );
  return pack({ ...pose, ...bothHands(pose.shoulder, wrist, 1) });
}

function squatJoints(u) {
  const s = downUp(u, 0.51);
  const stand = standingBase();
  const lean = lerp(3, 18, s) * DEG;
  const hip = vec(0, lerp(stand.hip.y, 0.4, s), lerp(stand.hip.z, -0.14, s));
  const ankle = stand.ankle;
  const knee = s < 0.08 ? stand.knee : solveKnee(hip, ankle, BODY.thigh, BODY.shin);
  const shoulder = vec(
    0,
    hip.y - Math.cos(lean) * BODY.torso,
    hip.z + Math.sin(lean) * BODY.torso,
  );
  const ear = vec(
    0,
    shoulder.y - Math.cos(lean) * BODY.neck,
    shoulder.z + Math.sin(lean) * BODY.neck + 0.02,
  );
  const nose = vec(
    0,
    ear.y - Math.cos(lean) * 0.15 + 0.03,
    ear.z + Math.sin(lean) * 0.16 + 0.05,
  );
  const wrist = vec(0, shoulder.y + 0.28, shoulder.z + 0.16);
  return pack({
    ankle,
    knee,
    hip,
    shoulder,
    ear,
    nose,
    toe: stand.toe,
    ...bothHands(shoulder, wrist, 1),
  });
}

function rowJoints(u, gorilla = false) {
  const pose = hingePose(1, { leanDeg: gorilla ? 50 : 46, hipBack: gorilla ? -0.52 : -0.54, hipDrop: 0.16 });
  const pull = downUp(u, 0.44);
  const lShoulder = vec(-BODY.shoulder, pose.shoulder.y, pose.shoulder.z);
  const rShoulder = vec(BODY.shoulder, pose.shoulder.y, pose.shoulder.z);
  const hangWrist = vec(BODY.shoulder, pose.shoulder.y + BODY.upper + BODY.forearm * 0.96, pose.shoulder.z + 0.02);
  const hang = armTo(rShoulder, hangWrist, BODY.upper, BODY.forearm, 1);
  const pulledWrist = vec(BODY.hip, pose.hip.y + 0.06, pose.hip.z + 0.1);
  const pulled = armTo(rShoulder, pulledWrist, BODY.upper, BODY.forearm, -1);
  const work = {
    elbow: lerp3(hang.elbow, pulled.elbow, pull),
    wrist: lerp3(hang.wrist, pulled.wrist, pull),
  };
  const braceWrist = gorilla
    ? vec(-BODY.shoulder, pose.shoulder.y + BODY.upper + BODY.forearm * 0.96, pose.shoulder.z + 0.02)
    : vec(-BODY.hip, pose.hip.y + 0.02, pose.hip.z + 0.22);
  const brace = armTo(lShoulder, braceWrist, BODY.upper, BODY.forearm, 1);
  return pack({
    ...pose,
    lShoulder,
    rShoulder,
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
  const lAnkle = vec(-BODY.ankle, stand.ankle.y, stand.ankle.z);
  const rAnkle = vec(BODY.ankle, lerp(stand.ankle.y, stand.ankle.y - 0.38, lift), stand.ankle.z + 0.04);
  const lKnee = vec(-BODY.knee, stand.knee.y, stand.knee.z);
  const rKnee = vec(BODY.knee, lerp(stand.knee.y, stand.hip.y + 0.28, lift), stand.hip.z + 0.22);
  const lShoulder = vec(-BODY.shoulder, stand.shoulder.y, stand.shoulder.z);
  const rShoulder = vec(BODY.shoulder, stand.shoulder.y, stand.shoulder.z);
  const lWrist = vec(-BODY.hip - 0.04, stand.hip.y + 0.28, stand.hip.z + 0.04);
  const rWrist = vec(BODY.hip + 0.08, stand.hip.y + 0.22, stand.hip.z + 0.08);
  const left = armTo(lShoulder, lWrist, BODY.upper, BODY.forearm, 1);
  const right = armTo(rShoulder, rWrist, BODY.upper, BODY.forearm, 1);
  return pack({
    ...stand,
    lAnkle,
    rAnkle,
    lKnee,
    rKnee,
    lToe: vec(lAnkle.x, lAnkle.y + 0.02, lAnkle.z + BODY.foot),
    rToe: vec(rAnkle.x, rAnkle.y + 0.08, rAnkle.z + BODY.foot * 0.7),
    lShoulder,
    rShoulder,
    lElbow: left.elbow,
    rElbow: right.elbow,
    lWrist: left.wrist,
    rWrist: right.wrist,
  });
}

function haloJoints(u) {
  const stand = standingBase();
  const ang = clamp(u, 0, 1) * Math.PI * 2;
  const wrist = vec(Math.cos(ang) * 0.16, stand.ear.y + 0.02 + Math.sin(ang) * 0.2, stand.shoulder.z + 0.12);
  return pack({
    ...stand,
    ...bothHands(stand.shoulder, wrist, 1),
  });
}

function plankJoints(u) {
  const pull = downUp(u, 0.41);
  const hip = vec(0, 0.02, 0);
  const shoulder = vec(0, -0.08, -1.0);
  const ear = vec(0, -0.12, -1.2);
  const nose = vec(0, -0.08, -1.38);
  const knee = vec(0, 0.18, 0.72);
  const ankle = vec(0, 0.34, 1.38);
  const toe = vec(0, 0.5, 1.52);
  const plantWrist = vec(-BODY.shoulder, 0.62, -1.02);
  const plantElbow = vec(-BODY.shoulder, 0.28, -1.04);
  const reachWrist = vec(BODY.shoulder, 0.58, lerp(-0.2, 0.55, pull));
  const reachElbow = vec(BODY.shoulder, 0.28, lerp(-0.42, 0.18, pull));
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
  const frontAnkle = vec(BODY.ankle, pose.ankle.y, pose.ankle.z + 0.34 * step);
  const frontKnee = step < 0.08 ? vec(BODY.knee, pose.knee.y, pose.knee.z) : solveKnee(vec(BODY.hip, pose.hip.y, pose.hip.z), frontAnkle, BODY.thigh, BODY.shin);
  const wrist = vec(
    0,
    lerp(pose.hip.y + 0.1, frontAnkle.y - 0.08, pose.h),
    lerp(pose.shoulder.z + 0.06, frontAnkle.z + 0.04, pose.h),
  );
  return pack({
    ...pose,
    rAnkle: frontAnkle,
    rKnee: frontKnee,
    rToe: vec(frontAnkle.x, frontAnkle.y + 0.02, frontAnkle.z + BODY.foot),
    ...bothHands(pose.shoulder, wrist, 1),
  });
}

function hingeWarmupJoints(u) {
  const pose = hingePose(downUp(u, 0.55), { leanDeg: 45, hipBack: -0.58, hipDrop: 0.14 });
  const wrist = vec(0, pose.hip.y + 0.28, pose.shoulder.z + 0.1);
  return pack({ ...pose, ...bothHands(pose.shoulder, wrist, 1) });
}

function circlesJoints(u) {
  const stand = standingBase();
  const ang = clamp(u, 0, 1) * Math.PI * 2;
  const lift = Math.sin(ang);
  const out = 0.72 + Math.max(0, Math.cos(ang)) * 0.06;
  const wristY = stand.shoulder.y - lift * 0.7;
  const lShoulder = vec(-BODY.shoulder, stand.shoulder.y, stand.shoulder.z);
  const rShoulder = vec(BODY.shoulder, stand.shoulder.y, stand.shoulder.z);
  const lWrist = vec(-out, wristY, stand.shoulder.z + 0.04);
  const rWrist = vec(out, wristY, stand.shoulder.z + 0.04);
  const left = armTo(lShoulder, lWrist, BODY.upper, BODY.forearm, 1);
  const right = armTo(rShoulder, rWrist, BODY.upper, BODY.forearm, 1);
  return pack({
    ...stand,
    lShoulder,
    rShoulder,
    lElbow: left.elbow,
    rElbow: right.elbow,
    lWrist: left.wrist,
    rWrist: right.wrist,
  });
}

function pressJoints(u) {
  const stand = standingBase();
  const lift = downUp(u, 0.5);
  const wrist = vec(0, lerp(stand.shoulder.y + 0.22, stand.nose.y - 0.28, lift), stand.shoulder.z + 0.08);
  return pack({ ...stand, ...bothHands(stand.shoulder, wrist, 1) });
}

function kneelingBase() {
  const ankle = vec(0, BODY.ankleY, -0.18);
  const knee = vec(0, BODY.ankleY - 0.02, 0.02);
  const hip = vec(0, knee.y - BODY.thigh + 0.02, 0.01);
  const shoulder = vec(0, hip.y - BODY.torso, hip.z + 0.01);
  const ear = vec(0, shoulder.y - BODY.neck, shoulder.z + 0.03);
  const nose = vec(0, ear.y + 0.02, ear.z + 0.12);
  const toe = vec(0, BODY.ankleY + 0.02, ankle.z - 0.12);
  return { ankle, knee, hip, shoulder, ear, nose, toe };
}

function seatedBase(lean = 0.18) {
  const hip = vec(0, 0.78, 0);
  const shoulder = vec(0, hip.y - BODY.torso * Math.cos(lean), hip.z - Math.sin(lean) * BODY.torso);
  const ear = vec(0, shoulder.y - BODY.neck * Math.cos(lean), shoulder.z + 0.03);
  const nose = vec(0, ear.y + 0.02, ear.z + 0.12);
  return { hip, shoulder, ear, nose };
}

function pushupJoints(u, offset = false) {
  const dip = downUp(u, 0.5);
  const hip = vec(0, lerp(0.02, 0.08, dip), 0);
  const shoulder = vec(0, lerp(-0.08, 0.16, dip), -1.0);
  const ear = vec(0, lerp(-0.12, 0.12, dip), -1.2);
  const nose = vec(0, lerp(-0.08, 0.16, dip), -1.38);
  const knee = vec(0, 0.18, 0.72);
  const ankle = vec(0, 0.34, 1.38);
  const toe = vec(0, 0.5, 1.52);
  const floorY = lerp(0.62, 0.42, dip);
  const lWrist = vec(-BODY.shoulder, floorY, -1.02);
  const rWrist = vec(offset ? BODY.shoulder + 0.08 : BODY.shoulder, offset ? floorY - 0.08 : floorY, offset ? -0.92 : -1.02);
  const lElbow = vec(-BODY.shoulder - lerp(0.02, 0.12, dip), lerp(0.28, 0.3, dip), -1.04);
  const rElbow = vec(BODY.shoulder + lerp(0.02, 0.12, dip), lerp(0.28, 0.3, dip), offset ? -0.96 : -1.04);
  return pack({
    hip, shoulder, ear, nose, knee, ankle, toe,
    lElbow, rElbow, lWrist, rWrist,
  });
}

function curlJoints(u, kneeling = false) {
  const pose = kneeling ? kneelingBase() : standingBase();
  const curl = downUp(u, 0.5);
  const wrist = vec(0, lerp(pose.hip.y + 0.18, pose.shoulder.y + 0.22, curl), pose.shoulder.z + 0.16);
  return pack({ ...pose, ...bothHands(pose.shoulder, wrist, 1) });
}

function handToHandCurlJoints(u) {
  const stand = standingBase();
  const curl = downUp(u, 0.5);
  const side = u < 0.5 ? 1 : -1;
  const lShoulder = vec(-BODY.shoulder, stand.shoulder.y, stand.shoulder.z);
  const rShoulder = vec(BODY.shoulder, stand.shoulder.y, stand.shoulder.z);
  const workShoulder = side > 0 ? rShoulder : lShoulder;
  const hang = vec(workShoulder.x, stand.hip.y + 0.2, stand.hip.z + 0.08);
  const top = vec(workShoulder.x, stand.shoulder.y + 0.18, stand.shoulder.z + 0.16);
  const workWrist = lerp3(hang, top, curl);
  const work = armTo(workShoulder, workWrist, BODY.upper, BODY.forearm, 1);
  const restShoulder = side > 0 ? lShoulder : rShoulder;
  const rest = armTo(restShoulder, vec(restShoulder.x, stand.hip.y + 0.22, stand.hip.z + 0.06), BODY.upper, BODY.forearm, 1);
  return pack({
    ...stand,
    lShoulder,
    rShoulder,
    lElbow: side > 0 ? rest.elbow : work.elbow,
    rElbow: side > 0 ? work.elbow : rest.elbow,
    lWrist: side > 0 ? rest.wrist : work.wrist,
    rWrist: side > 0 ? work.wrist : rest.wrist,
  });
}

function thrusterJoints(u) {
  const t = clamp(u, 0, 1);
  const squatU = t < 0.55 ? t / 0.55 : 1 - (t - 0.55) / 0.45;
  const squat = squatJoints(Math.min(0.99, squatU));
  if (t < 0.55) return squat;
  const drive = ease((t - 0.55) / 0.45);
  const stand = standingBase();
  const wrist = vec(0, lerp(stand.shoulder.y + 0.22, stand.nose.y - 0.32, drive), stand.shoulder.z + 0.08);
  return pack({ ...stand, ...bothHands(stand.shoulder, wrist, 1) });
}

function tridentJoints(u) {
  const press = downUp(u, 0.5);
  const base = seatedBase(0.42);
  const hip = base.hip;
  const knee = vec(0, hip.y - 0.22, 0.46);
  const ankle = vec(0, hip.y - 0.08, 0.92);
  const toe = vec(0, ankle.y + 0.02, ankle.z + 0.16);
  const wrist = vec(0, base.shoulder.y + lerp(0.22, 0.08, press), base.shoulder.z + lerp(0.16, 0.62, press));
  return pack({
    ...base,
    knee,
    ankle,
    toe,
    ...bothHands(base.shoulder, wrist, 1),
  });
}

function russianTwistJoints(u) {
  const twist = Math.sin(clamp(u, 0, 1) * Math.PI * 2);
  const base = seatedBase(0.38);
  const hip = base.hip;
  const knee = vec(0, hip.y - 0.2, 0.44);
  const ankle = vec(0, hip.y - 0.06, 0.88);
  const toe = vec(0, ankle.y + 0.02, ankle.z + 0.16);
  const shoulder = vec(twist * 0.12, base.shoulder.y, base.shoulder.z);
  const wrist = vec(twist * 0.28, shoulder.y + 0.22, shoulder.z + 0.18);
  return pack({
    hip,
    shoulder,
    ear: vec(twist * 0.08, base.ear.y, base.ear.z),
    nose: vec(twist * 0.1, base.nose.y, base.nose.z),
    knee,
    ankle,
    toe,
    ...bothHands(shoulder, wrist, 1),
  });
}

function seatedLegRaiseJoints(u) {
  const lift = downUp(u, 0.5);
  const base = seatedBase(0.55);
  const hip = base.hip;
  const knee = vec(0, lerp(hip.y + 0.42, hip.y - 0.18, lift), lerp(0.62, 0.48, lift));
  const ankle = vec(0, lerp(hip.y + 0.46, hip.y - 0.12, lift), lerp(1.18, 0.98, lift));
  const toe = vec(0, ankle.y + 0.02, ankle.z + 0.16);
  const lShoulder = vec(-BODY.shoulder, base.shoulder.y, base.shoulder.z);
  const rShoulder = vec(BODY.shoulder, base.shoulder.y, base.shoulder.z);
  const lWrist = vec(-0.28, hip.y + 0.08, hip.z - 0.22);
  const rWrist = vec(0.28, hip.y + 0.08, hip.z - 0.22);
  const left = armTo(lShoulder, lWrist, BODY.upper, BODY.forearm, 1);
  const right = armTo(rShoulder, rWrist, BODY.upper, BODY.forearm, 1);
  return pack({
    ...base,
    knee,
    ankle,
    toe,
    lShoulder,
    rShoulder,
    lElbow: left.elbow,
    rElbow: right.elbow,
    lWrist: left.wrist,
    rWrist: right.wrist,
  });
}

function woodchopJoints(u) {
  const chop = downUp(u, 0.5);
  const pose = kneelingBase();
  const side = 1;
  const high = vec(0.28 * side, pose.shoulder.y - 0.28, pose.shoulder.z + 0.12);
  const low = vec(-0.26 * side, pose.hip.y + 0.18, pose.hip.z + 0.22);
  const wrist = lerp3(high, low, chop);
  return pack({ ...pose, ...bothHands(pose.shoulder, wrist, 1) });
}

function kickbackJoints(u) {
  const pose = hingePose(1, { leanDeg: 48, hipBack: -0.52, hipDrop: 0.16 });
  const kick = downUp(u, 0.5);
  const lShoulder = vec(-BODY.shoulder, pose.shoulder.y, pose.shoulder.z);
  const rShoulder = vec(BODY.shoulder, pose.shoulder.y, pose.shoulder.z);
  const bent = vec(BODY.shoulder, pose.shoulder.y + 0.28, pose.shoulder.z - 0.08);
  const extended = vec(BODY.shoulder, pose.hip.y - 0.02, pose.hip.z - 0.42);
  const workWrist = lerp3(bent, extended, kick);
  const work = armTo(rShoulder, workWrist, BODY.upper, BODY.forearm, -1);
  const brace = armTo(lShoulder, vec(-BODY.hip, pose.knee.y + 0.08, pose.knee.z + 0.08), BODY.upper, BODY.forearm, 1);
  return pack({
    ...pose,
    lShoulder,
    rShoulder,
    lElbow: brace.elbow,
    rElbow: work.elbow,
    lWrist: brace.wrist,
    rWrist: work.wrist,
  });
}

function curlPulloverJoints(u) {
  const t = clamp(u, 0, 1);
  const pose = kneelingBase();
  let wrist;
  if (t < 0.5) {
    const curl = t / 0.5;
    wrist = vec(0, lerp(pose.hip.y + 0.18, pose.shoulder.y + 0.18, curl), pose.shoulder.z + 0.16);
  } else {
    const extend = (t - 0.5) / 0.5;
    wrist = vec(0, lerp(pose.shoulder.y + 0.18, pose.ear.y - 0.08, extend), lerp(pose.shoulder.z + 0.16, pose.shoulder.z - 0.22, extend));
  }
  return pack({ ...pose, ...bothHands(pose.shoulder, wrist, 1) });
}

function jointsFor(exerciseId, u, options = {}) {
  const id = exerciseId || "deadlift";
  if (options.warmupMove === "hinges") return hingeWarmupJoints(u);
  if (options.warmupMove === "shoulders") return circlesJoints(u);
  if (options.warmupMove === "sweeps" || (options.warmup && id === "deadlift" && options.warmupMove !== "hinges")) return sweepJoints(u);
  if (id === "deadlift" || id === "hinge") return deadliftJoints(u);
  if (id === "swing") return swingJoints(u);
  if (id === "squat") return squatJoints(u);
  if (id === "row" || id === "twoHandRow") return rowJoints(u, false);
  if (id === "gorilla") return rowJoints(u, true);
  if (id === "march") return marchJoints(u);
  if (id === "halo" || id === "kneelingHalo") return haloJoints(u);
  if (id === "plank" || id === "plankPass") return plankJoints(u);
  if (id === "press") return pressJoints(u);
  if (id === "pushup") return pushupJoints(u, false);
  if (id === "offsetPushup") return pushupJoints(u, true);
  if (id === "hornCurl") return curlJoints(u, false);
  if (id === "kneelingHornCurl") return curlJoints(u, true);
  if (id === "handToHandCurl") return handToHandCurlJoints(u);
  if (id === "thruster") return thrusterJoints(u);
  if (id === "trident") return tridentJoints(u);
  if (id === "russianTwist") return russianTwistJoints(u);
  if (id === "seatedLegRaise") return seatedLegRaiseJoints(u);
  if (id === "woodchop") return woodchopJoints(u);
  if (id === "kickback") return kickbackJoints(u);
  if (id === "curlPullover") return curlPulloverJoints(u);
  return deadliftJoints(u);
}

export function textbookDemoJoints(exerciseId, u, options = {}) {
  return jointsFor(exerciseId, u, options);
}

export function demoJointBounds(joints) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const joint of joints || []) {
    const [x, y, z = 0] = joint;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
    minZ = Math.min(minZ, z);
    maxZ = Math.max(maxZ, z);
  }
  return { minX, maxX, minY, maxY, minZ, maxZ };
}
