/**
 * Photoreal ivory anatomical skeleton.
 * Three.js WebGL renderer driven by MediaPipe landmarks or demo joints.
 * The mesh is the CC0 tevy.dev Walking Skeleton, posed locally — no CDN.
 */

import * as THREE from "../vendor/three.module.js";
import { completeLowerBody } from "./engine.js";
import { GLTFLoader } from "../vendor/addons/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "../vendor/addons/utils/SkeletonUtils.js";

const MODEL_URL = new URL("../assets/models/ivory-skeleton.glb", import.meta.url);
const IVORY = 0xf3e6cc;
const GOOD_RIM = 0x34d399;
const BAD_RIM = 0xff2e3b;
const DEMO_INDEX = [0, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 31, 32];
const BELL_EXERCISES = new Set(["swing", "deadlift", "squat", "row", "halo", "march", "plank", "overheadPress"]);
const FINGER_CHAIN = ["index", "middle", "ring", "pinky"];

const FAULT_BONES = {
  spine: ["hips", "spine", "spine1", "chest", "neck", "head", "jaw"],
  depth: ["hips", "thigh_L", "thigh_R", "calf_L", "calf_R"],
  knees: ["thigh_L", "thigh_R", "calf_L", "calf_R", "foot_L", "foot_R"],
  lockout: ["hips", "spine", "spine1", "chest", "shoulder_L", "shoulder_R", "upperarm_L", "upperarm_R"],
  level: ["chest", "spine1", "neck", "shoulder_L", "shoulder_R"],
};

let assetPromise = null;

function vis(landmark) {
  if (!landmark) return 0;
  return landmark.visibility ?? landmark.presence ?? 1;
}

function loadAsset() {
  if (!assetPromise) {
    const loader = new GLTFLoader();
    assetPromise = loader.loadAsync(MODEL_URL.href);
  }
  return assetPromise;
}

function demoFacingX(landmarks) {
  const nose = landmarks[0];
  const lShoulder = landmarks[11];
  const rShoulder = landmarks[12];
  const lAnkle = landmarks[27];
  const rAnkle = landmarks[28];
  const lToe = landmarks[31];
  const rToe = landmarks[32];
  let dx = 0;
  let weight = 0;
  if (vis(nose) > 0.4 && vis(lShoulder) > 0.4 && vis(rShoulder) > 0.4) {
    dx += nose.x - (lShoulder.x + rShoulder.x) / 2;
    weight += 1;
  }
  if (vis(lToe) > 0.4 && vis(lAnkle) > 0.4) {
    dx += (lToe.x - lAnkle.x) * 0.8;
    weight += 0.8;
  }
  if (vis(rToe) > 0.4 && vis(rAnkle) > 0.4) {
    dx += (rToe.x - rAnkle.x) * 0.8;
    weight += 0.8;
  }
  if (!weight) return 1;
  return dx / weight >= 0 ? 1 : -1;
}

export function landmarksFromDemoJoints(demoJoints) {
  if (!demoJoints || !demoJoints.length) return null;
  const landmarks = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0, visibility: 0 }));
  const joint3 = !!(demoJoints[0] && demoJoints[0].length >= 3);
  demoJoints.forEach((joint, i) => {
    const id = DEMO_INDEX[i];
    if (id == null || !joint) return;
    landmarks[id] = { x: joint[0], y: joint[1], z: joint3 ? joint[2] || 0 : 0, visibility: 0.99 };
  });
  const face = joint3 ? 1 : demoFacingX(landmarks);
  const nose = landmarks[0];
  if (vis(nose) > 0.5) {
    if (joint3) {
      landmarks[2] = { x: nose.x - 0.025, y: nose.y - 0.015, z: nose.z, visibility: 0.9 };
      landmarks[5] = { x: nose.x + 0.025, y: nose.y - 0.015, z: nose.z, visibility: 0.9 };
    } else {
      landmarks[2] = { x: nose.x - 0.02 * face, y: nose.y - 0.015, z: 0.01, visibility: 0.9 };
      landmarks[5] = { x: nose.x + 0.02 * face, y: nose.y - 0.015, z: -0.01, visibility: 0.9 };
    }
  }
  const lWrist = landmarks[15];
  const rWrist = landmarks[16];
  if (vis(lWrist) > 0.5) {
    landmarks[19] = { x: lWrist.x, y: lWrist.y + 0.05, z: (lWrist.z || 0) + (joint3 ? 0.03 : 0.02), visibility: 0.8 };
  }
  if (vis(rWrist) > 0.5) {
    landmarks[20] = { x: rWrist.x, y: rWrist.y + 0.05, z: (rWrist.z || 0) + (joint3 ? 0.03 : -0.02), visibility: 0.8 };
  }
  if (vis(landmarks[27]) > 0.5 && vis(landmarks[31]) < 0.2) {
    landmarks[31] = { x: landmarks[27].x, y: landmarks[27].y + 0.04, z: (landmarks[27].z || 0) + 0.08, visibility: 0.8 };
  }
  if (vis(landmarks[28]) > 0.5 && vis(landmarks[32]) < 0.2) {
    landmarks[32] = { x: landmarks[28].x, y: landmarks[28].y + 0.04, z: (landmarks[28].z || 0) + 0.08, visibility: 0.8 };
  }
  return landmarks;
}

const DEMO_TARGET_KEYS = ["nose", "lEar", "rEar", "lShoulder", "rShoulder", "lElbow", "rElbow", "lWrist", "rWrist", "lHip", "rHip", "lKnee", "rKnee", "lAnkle", "rAnkle", "lFoot", "rFoot"];

function demoJointPoint(joint, scale) {
  if (!joint) return null;
  const z = joint.length >= 3 ? joint[2] || 0 : 0;
  return new THREE.Vector3(joint[0] * scale, -joint[1] * scale, z * scale);
}

function plantDemoTargets(targets, exerciseId) {
  if (exerciseId === "march" || exerciseId === "plank") return;
  const feet = [targets.lAnkle, targets.rAnkle, targets.lFoot, targets.rFoot].filter(Boolean);
  if (feet.length < 2) return;
  const floor = Math.min(...feet.map((point) => point.y));
  for (const point of feet) point.y = floor;
}

function buildDemoTargets(demoJoints, options) {
  const scale = options.height || 1;
  const targets = {};
  DEMO_TARGET_KEYS.forEach((key, index) => {
    targets[key] = demoJointPoint(demoJoints[index], scale);
  });
  if (targets.lWrist) {
    targets.lIndex = targets.lWrist.clone().add(new THREE.Vector3(0, -0.04 * scale, 0.03 * scale));
    targets.lIndexVis = 0.8;
  }
  if (targets.rWrist) {
    targets.rIndex = targets.rWrist.clone().add(new THREE.Vector3(0, -0.04 * scale, 0.03 * scale));
    targets.rIndexVis = 0.8;
  }
  plantDemoTargets(targets, options.exerciseId);
  targets.hip = midpoint(targets.lHip, targets.rHip);
  targets.shoulder = midpoint(targets.lShoulder, targets.rShoulder);
  targets.ear = midpoint(targets.lEar, targets.rEar) || targets.nose;
  const span = targets.lShoulder && targets.rShoulder ? targets.lShoulder.distanceTo(targets.rShoulder) : 0;
  targets.facing = { forward: new THREE.Vector3(0, 0, 1), sideView: false, span };
  constrainAnatomy(targets);
  return targets;
}

function makeHaloTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
  g.addColorStop(0, "rgba(255,255,255,0.55)");
  g.addColorStop(0.42, "rgba(255,255,255,0.16)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeKettlebell() {
  const group = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({
    color: 0x121212,
    roughness: 0.46,
    metalness: 0.22,
  });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.105, 28, 22), iron);
  body.scale.set(1, 0.9, 1);
  body.position.y = -0.02;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.011, 10, 22, Math.PI), iron);
  handle.rotation.x = Math.PI;
  handle.position.y = 0.1;
  const stripe = new THREE.Mesh(
    new THREE.TorusGeometry(0.102, 0.0075, 8, 28),
    new THREE.MeshStandardMaterial({
      color: 0xff8a1f,
      roughness: 0.34,
      metalness: 0.08,
      emissive: 0xff6a00,
      emissiveIntensity: 0.42,
    }),
  );
  stripe.rotation.x = Math.PI / 2;
  stripe.position.y = -0.028;
  group.add(body, handle, stripe);
  group.visible = false;
  return group;
}

function ivoryMaterial() {
  const material = new THREE.MeshStandardMaterial({
    color: IVORY,
    roughness: 0.6,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  material.userData.faultMask = new Float32Array(64);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uFaultMask = { value: material.userData.faultMask };
    shader.uniforms.uFaultOn = { value: 0 };
    material.userData.shader = shader;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uFaultMask[64];
        varying float vFault;`,
      )
      .replace(
        "#include <skinning_vertex>",
        `#include <skinning_vertex>
        vFault = 0.0;
        vFault += uFaultMask[int(skinIndex.x)] * skinWeight.x;
        vFault += uFaultMask[int(skinIndex.y)] * skinWeight.y;
        vFault += uFaultMask[int(skinIndex.z)] * skinWeight.z;
        vFault += uFaultMask[int(skinIndex.w)] * skinWeight.w;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uFaultOn;
        varying float vFault;`,
      )
      .replace(
        "#include <dithering_fragment>",
        `float fault = clamp(vFault, 0.0, 1.0) * uFaultOn;
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, 0.18, 0.23), fault * 0.55);
        gl_FragColor.rgb += vec3(0.55, 0.04, 0.06) * fault * 0.28;
        #include <dithering_fragment>`,
      );
  };
  material.customProgramCacheKey = () => "ivory-skeleton-fault";
  return material;
}

function captureRest(root) {
  const rest = [];
  root.traverse((node) => {
    if (!node.isBone) return;
    rest.push({
      bone: node,
      quaternion: node.quaternion.clone(),
      position: node.position.clone(),
    });
  });
  return rest;
}

function applyRest(rest) {
  for (const item of rest) {
    item.bone.quaternion.copy(item.quaternion);
    item.bone.position.copy(item.position);
  }
}

function boneMap(root) {
  const bones = {};
  root.traverse((node) => {
    if (node.isBone && node.name) bones[node.name] = node;
  });
  return bones;
}

const _bonePos = new THREE.Vector3();
const _childPos = new THREE.Vector3();
const _from = new THREE.Vector3();
const _to = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _worldQuat = new THREE.Quaternion();
const _parentQuat = new THREE.Quaternion();

function aimBone(bone, child, target) {
  if (!bone || !child || !target) return;
  bone.updateWorldMatrix(true, true);
  bone.getWorldPosition(_bonePos);
  child.getWorldPosition(_childPos);
  _from.copy(_childPos).sub(_bonePos);
  _to.copy(target).sub(_bonePos);
  if (_from.lengthSq() < 1e-10 || _to.lengthSq() < 1e-10) return;
  _from.normalize();
  _to.normalize();
  _quat.setFromUnitVectors(_from, _to);
  bone.getWorldQuaternion(_worldQuat);
  _worldQuat.premultiply(_quat);
  if (bone.parent) {
    bone.parent.getWorldQuaternion(_parentQuat).invert();
    bone.quaternion.copy(_parentQuat.multiply(_worldQuat));
  } else {
    bone.quaternion.copy(_worldQuat);
  }
  bone.updateWorldMatrix(false, true);
}

function midpoint(a, b, out = new THREE.Vector3()) {
  if (a && b) return out.copy(a).add(b).multiplyScalar(0.5);
  if (a) return out.copy(a);
  if (b) return out.copy(b);
  return null;
}

function landmarkPoint(landmark, options) {
  if (!landmark || vis(landmark) < (options.minVis ?? 0.25)) return null;
  const width = options.width || 1;
  const height = options.height || 1;
  const x = (options.mirror ? 1 - landmark.x : landmark.x) * width;
  const y = (options.yDown === false ? landmark.y : 1 - landmark.y) * height;
  const z = (landmark.z || 0) * height;
  return new THREE.Vector3(x, y, z);
}

function facingFromTargets(targets) {
  const nose = targets.nose;
  const shoulder = targets.shoulder || midpoint(targets.lShoulder, targets.rShoulder);
  const ankle = midpoint(targets.lAnkle, targets.rAnkle);
  const toe = midpoint(targets.lFoot, targets.rFoot);
  const forward = new THREE.Vector3();
  if (nose && shoulder) forward.add(nose.clone().sub(shoulder));
  if (toe && ankle) forward.add(toe.clone().sub(ankle).multiplyScalar(0.85));
  forward.z = 0;
  if (forward.lengthSq() < 1e-8) forward.set(0, 0, 1);
  else forward.normalize();
  const span = targets.lShoulder && targets.rShoulder
    ? Math.hypot(targets.lShoulder.x - targets.rShoulder.x, targets.lShoulder.y - targets.rShoulder.y)
    : 0;
  const sideView = span < (targets._height || 1) * 0.14 || Math.abs(forward.x) > Math.abs(forward.z) + 0.15;
  return { forward, sideView, span };
}

function assignSideDepth(targets, options) {
  const height = options.height || 1;
  targets._height = height;
  const facing = facingFromTargets(targets);
  if (options.viewAngle === "front") {
    facing.sideView = false;
    facing.forward.set(0, 0, 1);
  } else if (options.viewAngle === "side") {
    facing.sideView = true;
  }
  const sideZ = (options.sideZ ?? 0.045) * height;
  const leftSign = facing.sideView ? (facing.forward.x >= 0 ? -1 : 1) : 1;
  const depth = facing.sideView ? sideZ : sideZ * 0.42;
  const assignZ = (pt, z) => {
    if (pt) pt.z = z;
  };
  assignZ(targets.lEar, leftSign * depth);
  assignZ(targets.rEar, -leftSign * depth);
  assignZ(targets.lShoulder, leftSign * depth);
  assignZ(targets.rShoulder, -leftSign * depth);
  assignZ(targets.lElbow, leftSign * depth * 1.05);
  assignZ(targets.rElbow, -leftSign * depth * 1.05);
  assignZ(targets.lWrist, leftSign * depth * 1.1);
  assignZ(targets.rWrist, -leftSign * depth * 1.1);
  assignZ(targets.lIndex, leftSign * depth * 1.12);
  assignZ(targets.rIndex, -leftSign * depth * 1.12);
  assignZ(targets.lHip, leftSign * depth * 0.7);
  assignZ(targets.rHip, -leftSign * depth * 0.7);
  assignZ(targets.lKnee, leftSign * depth * 0.75);
  assignZ(targets.rKnee, -leftSign * depth * 0.75);
  assignZ(targets.lAnkle, leftSign * depth * 0.7);
  assignZ(targets.rAnkle, -leftSign * depth * 0.7);
  assignZ(targets.lFoot, leftSign * depth * 0.7);
  assignZ(targets.rFoot, -leftSign * depth * 0.7);
  if (targets.nose && facing.sideView) {
    targets.nose.z = facing.forward.x * depth * 0.35;
  } else if (targets.nose && options.viewAngle === "front") {
    targets.nose.z = depth * 0.9;
  }
  targets.facing = facing;
}

function buildTargets(landmarks, worldLandmarks, options) {
  const src = completeLowerBody(landmarks) || landmarks;
  const point = (i) => landmarkPoint(src[i], options);
  const world = (i) => {
    const lm = worldLandmarks && worldLandmarks[i];
    if (!lm) return null;
    return new THREE.Vector3(options.mirror ? -lm.x : lm.x, -(lm.y || 0), -(lm.z || 0));
  };
  const targets = {
    nose: point(0),
    lEar: point(7),
    rEar: point(8),
    lShoulder: point(11),
    rShoulder: point(12),
    lElbow: point(13),
    rElbow: point(14),
    lWrist: point(15),
    rWrist: point(16),
    lIndex: point(19),
    rIndex: point(20),
    lIndexVis: vis(src[19]),
    rIndexVis: vis(src[20]),
    lHip: point(23),
    rHip: point(24),
    lKnee: point(25),
    rKnee: point(26),
    lAnkle: point(27),
    rAnkle: point(28),
    lFoot: point(31) || point(29),
    rFoot: point(32) || point(30),
  };
  if (worldLandmarks && worldLandmarks.length >= 29) {
    const wHip = midpoint(world(23), world(24));
    const sHip = midpoint(targets.lHip, targets.rHip);
    if (wHip && sHip) {
      const lift = (screen, worldPt) => {
        if (!screen || !worldPt) return screen;
        screen.z = (worldPt.z - wHip.z) * (options.depthScale || 1);
        return screen;
      };
      lift(targets.nose, world(0));
      lift(targets.lShoulder, world(11));
      lift(targets.rShoulder, world(12));
      lift(targets.lElbow, world(13));
      lift(targets.rElbow, world(14));
      lift(targets.lWrist, world(15));
      lift(targets.rWrist, world(16));
      lift(targets.lIndex, world(19));
      lift(targets.rIndex, world(20));
      lift(targets.lHip, world(23));
      lift(targets.rHip, world(24));
      lift(targets.lKnee, world(25));
      lift(targets.rKnee, world(26));
      if (!(src[27] && src[27].synthesized)) lift(targets.lAnkle, world(27));
      if (!(src[28] && src[28].synthesized)) lift(targets.rAnkle, world(28));
    }
  } else {
    assignSideDepth(targets, options);
  }
  targets.hip = midpoint(targets.lHip, targets.rHip);
  targets.shoulder = midpoint(targets.lShoulder, targets.rShoulder);
  targets.ear = midpoint(targets.lEar, targets.rEar) || targets.nose;
  targets.viewAngle = options.viewAngle;
  if (!targets.facing) targets.facing = facingFromTargets({ ...targets, _height: options.height || 1 });
  constrainAnatomy(targets);
  return targets;
}

function jointFlex(a, b, c) {
  if (!a || !b || !c) return 180;
  const ab = a.clone().sub(b);
  const cb = c.clone().sub(b);
  const mag = ab.length() * cb.length();
  if (!mag) return 180;
  return (Math.acos(THREE.MathUtils.clamp(ab.dot(cb) / mag, -1, 1)) * 180) / Math.PI;
}

function pullToward(from, to, amount) {
  return from.clone().lerp(to, amount);
}

function constrainAnatomy(targets) {
  const clampLimb = (root, mid, end, minAngle, maxAngle) => {
    if (!root || !mid || !end) return;
    const angle = jointFlex(root, mid, end);
    if (angle > maxAngle) {
      const straight = root.clone().add(end).multiplyScalar(0.5);
      mid.lerp(straight, Math.min(0.55, (angle - maxAngle) / 40));
    } else if (angle < minAngle) {
      const away = mid.clone().sub(root).normalize();
      mid.add(away.multiplyScalar(root.distanceTo(mid) * 0.08));
    }
  };
  clampLimb(targets.lHip, targets.lKnee, targets.lAnkle, 38, 178);
  clampLimb(targets.rHip, targets.rKnee, targets.rAnkle, 38, 178);
  clampLimb(targets.lShoulder, targets.lElbow, targets.lWrist, 28, 178);
  clampLimb(targets.rShoulder, targets.rElbow, targets.rWrist, 28, 178);
  if (targets.hip && targets.shoulder && targets.nose) {
    const spine = jointFlex(targets.nose, targets.shoulder, targets.hip);
    if (spine < 128) {
      targets.nose.copy(pullToward(targets.nose, targets.shoulder.clone().add(targets.shoulder.clone().sub(targets.hip)), 0.18));
    }
  }
}

function recenterHips(view) {
  view.root.updateWorldMatrix(true, true);
  const hip = view.bones.hips.getWorldPosition(new THREE.Vector3());
  view.root.position.sub(hip);
  view.root.updateWorldMatrix(true, true);
}

function rotateRootToward(root, fromDir, toDir) {
  if (fromDir.lengthSq() < 1e-8 || toDir.lengthSq() < 1e-8) return;
  const q = new THREE.Quaternion().setFromUnitVectors(fromDir.clone().normalize(), toDir.clone().normalize());
  root.quaternion.premultiply(q);
  root.updateWorldMatrix(true, true);
}

const _worldUp = new THREE.Vector3(0, 1, 0);
const _headEuler = new THREE.Euler();
const _headQuat = new THREE.Quaternion();
const _headTarget = new THREE.Quaternion();
const DEG = Math.PI / 180;

function restOf(view, bone) {
  return view.rest.find((item) => item.bone === bone) || null;
}

function clampAngle(value, maxDeg) {
  const max = maxDeg * DEG;
  return Math.max(-max, Math.min(max, value));
}

function poseHeadNeck(view, targets) {
  const { bones } = view;
  const neckRest = restOf(view, bones.neck);
  const headRest = restOf(view, bones.head);
  if (neckRest) {
    bones.neck.position.copy(neckRest.position);
    bones.neck.quaternion.copy(neckRest.quaternion);
  }
  if (headRest) {
    bones.head.position.copy(headRest.position);
    bones.head.quaternion.copy(headRest.quaternion);
  }
  if (bones.jaw) {
    const jawRest = restOf(view, bones.jaw);
    if (jawRest) {
      bones.jaw.position.copy(jawRest.position);
      bones.jaw.quaternion.copy(jawRest.quaternion);
    }
  }

  const look = targets.nose || targets.ear;
  const lEar = targets.lEar;
  const rEar = targets.rEar;
  let pitch = 0;
  let yaw = 0;
  let roll = 0;
  if (lEar && rEar) {
    const span = Math.max(0.04, Math.hypot(lEar.x - rEar.x, lEar.y - rEar.y));
    roll = clampAngle(Math.atan2(lEar.y - rEar.y, span), 15);
    yaw = clampAngle(Math.atan2((lEar.z || 0) - (rEar.z || 0), span), 35);
  }
  if (look && targets.shoulder) {
    const rise = look.y - targets.shoulder.y;
    const reach = Math.max(0.08, Math.hypot(look.x - targets.shoulder.x, rise));
    pitch = clampAngle(Math.atan2(look.x - targets.shoulder.x, Math.max(0.05, rise)) * 0.35, 25);
    if (targets.ear) pitch = clampAngle(Math.atan2(targets.ear.y - look.y, reach), targets.mode === "live" ? 25 : 12);
  }

  _headEuler.set(pitch * 0.35, yaw * 0.35, roll * 0.35, "XYZ");
  _headQuat.setFromEuler(_headEuler);
  if (neckRest) bones.neck.quaternion.copy(neckRest.quaternion).multiply(_headQuat);

  _headEuler.set(pitch, yaw, roll, "XYZ");
  _headTarget.setFromEuler(_headEuler);
  if (headRest) _headTarget.premultiply(headRest.quaternion);
  if (!view.headQuat) view.headQuat = _headTarget.clone();
  else view.headQuat.slerp(_headTarget, targets.mode === "live" ? 0.22 : 0.7);
  bones.head.quaternion.copy(view.headQuat);
  bones.neck.updateWorldMatrix(false, true);
}

function poseWrists(view, targets) {
  for (const side of ["L", "R"]) {
    const hand = view.bones[`hand_${side}`];
    const rest = restOf(view, hand);
    if (!hand || !rest) continue;
    hand.position.copy(rest.position);
    hand.quaternion.copy(rest.quaternion);
    const wrist = side === "L" ? targets.lWrist : targets.rWrist;
    const elbow = side === "L" ? targets.lElbow : targets.rElbow;
    const index = side === "L" ? targets.lIndex : targets.rIndex;
    const indexVis = side === "L" ? targets.lIndexVis : targets.rIndexVis;
    if (wrist && elbow && index && indexVis >= 0.7) {
      const forearm = wrist.clone().sub(elbow);
      const handDir = index.clone().sub(wrist);
      if (forearm.lengthSq() > 1e-6 && handDir.lengthSq() > 1e-6) {
            const flex = clampAngle(forearm.normalize().angleTo(handDir.normalize()) - 0.15, 20);
        if (view.allowWristFlex) hand.rotateX(flex);
      }
    }
    hand.updateWorldMatrix(false, true);
  }
}

const _curlAxis = new THREE.Vector3();
const _curlLocal = new THREE.Vector3();
const _curlQuat = new THREE.Quaternion();

function curlBoneAround(bone, worldAxis, angle) {
  if (!bone || !worldAxis || worldAxis.lengthSq() < 1e-8 || !angle) return;
  bone.updateWorldMatrix(true, false);
  bone.getWorldQuaternion(_curlQuat).invert();
  _curlLocal.copy(worldAxis).applyQuaternion(_curlQuat).normalize();
  bone.rotateOnAxis(_curlLocal, angle);
  bone.updateWorldMatrix(false, true);
}

function knuckleAxis(view, side) {
  const index = view.bones[`index_01_${side}`];
  const pinky = view.bones[`pinky_01_${side}`];
  if (!index || !pinky) return null;
  const a = index.getWorldPosition(new THREE.Vector3());
  const b = pinky.getWorldPosition(new THREE.Vector3());
  return _curlAxis.copy(a).sub(b).normalize().clone();
}

function tipDistance(bone, palm) {
  if (!bone || !palm) return Infinity;
  return bone.getWorldPosition(new THREE.Vector3()).distanceTo(palm);
}

function curlTowardPalm(bone, tipBone, palm, axis, angle) {
  if (!bone || !tipBone || !palm || !axis) return;
  const before = tipDistance(tipBone, palm);
  curlBoneAround(bone, axis, angle);
  const plus = tipDistance(tipBone, palm);
  curlBoneAround(bone, axis, -angle);
  curlBoneAround(bone, axis, -angle);
  const minus = tipDistance(tipBone, palm);
  if (plus <= minus && plus <= before) {
    curlBoneAround(bone, axis, angle);
    curlBoneAround(bone, axis, angle);
  } else if (minus < before) {
    /* already at minus */
  } else if (plus <= minus) {
    curlBoneAround(bone, axis, angle);
    curlBoneAround(bone, axis, angle);
  }
}

function worldAxis(bone, local) {
  const axis = local.clone();
  const quat = bone.getWorldQuaternion(new THREE.Quaternion());
  return axis.applyQuaternion(quat).normalize();
}

function fingerFlexAxis(prox, tip, palmNormal) {
  if (!prox || !tip) return null;
  const dir = tip.getWorldPosition(new THREE.Vector3()).sub(prox.getWorldPosition(new THREE.Vector3()));
  if (dir.lengthSq() < 1e-8) return null;
  const axis = dir.normalize().cross(palmNormal);
  if (axis.lengthSq() < 1e-8) return null;
  return axis.normalize();
}

function poseHands(view, grip) {
  for (const side of ["L", "R"]) {
    const hold = grip === "both" || grip === side;
    const hand = view.bones[`hand_${side}`];
    if (!hand) continue;
    hand.updateWorldMatrix(true, true);
    const palm = hand.getWorldPosition(new THREE.Vector3());
    const across = worldAxis(hand, new THREE.Vector3(1, 0, 0));
    const probeBone = view.bones[`index_01_${side}`];
    const probeTip = view.bones[`index_03_${side}`] || probeBone;
    let sign = 1;
    if (probeBone && probeTip) {
      const before = tipDistance(probeTip, palm);
      curlBoneAround(probeBone, across, 0.7);
      const plus = tipDistance(probeTip, palm);
      curlBoneAround(probeBone, across, -1.4);
      const minus = tipDistance(probeTip, palm);
      curlBoneAround(probeBone, across, 0.7);
      sign = plus <= minus ? 1 : -1;
    }
    for (const finger of FINGER_CHAIN) {
      const prox = view.bones[`${finger}_01_${side}`];
      const mid = view.bones[`${finger}_02_${side}`];
      const dist = view.bones[`${finger}_03_${side}`];
      if (hold) {
        curlBoneAround(prox, across, 1.75 * sign);
        curlBoneAround(mid, across, 1.85 * sign);
        curlBoneAround(dist, across, 1.25 * sign);
      } else {
        curlBoneAround(prox, across, 0.62 * sign);
        curlBoneAround(mid, across, 0.55 * sign);
        curlBoneAround(dist, across, 0.35 * sign);
      }
    }
    if (hold) {
      curlBoneAround(view.bones[`thumb_01_${side}`], across, 0.8 * sign);
      curlBoneAround(view.bones[`thumb_02_${side}`], across, 0.75 * sign);
      curlBoneAround(view.bones[`thumb_03_${side}`], across, 0.45 * sign);
    }
  }
}

function footContactY(view, side) {
  const foot = view.bones[`foot_${side}`];
  const toe = view.bones[`toe_${side}`];
  if (!foot) return null;
  const heel = foot.getWorldPosition(new THREE.Vector3());
  const tip = toe ? toe.getWorldPosition(new THREE.Vector3()) : heel;
  return Math.min(heel.y, tip.y);
}

function flattenFoot(view, side) {
  const foot = view.bones[`foot_${side}`];
  const toe = view.bones[`toe_${side}`];
  if (!foot || !toe) return;
  foot.updateWorldMatrix(true, true);
  const heel = foot.getWorldPosition(new THREE.Vector3());
  const tip = toe.getWorldPosition(new THREE.Vector3());
  const flat = new THREE.Vector3(tip.x, heel.y, tip.z);
  if (flat.distanceToSquared(heel) < 1e-8) flat.x += 0.04;
  aimBone(foot, toe, flat);
  const toeRest = restOf(view, toe);
  if (toeRest) {
    toe.quaternion.copy(toeRest.quaternion);
    toe.updateWorldMatrix(false, true);
  }
}

function plantedSides(view, exerciseId) {
  if (exerciseId !== "march") return ["L", "R"];
  const left = view.bones.foot_L.getWorldPosition(new THREE.Vector3());
  const right = view.bones.foot_R.getWorldPosition(new THREE.Vector3());
  if (Math.abs(left.y - right.y) < 0.035) return ["L", "R"];
  return left.y < right.y ? ["L"] : ["R"];
}

function flattenPlantedFeet(view, exerciseId, plantFeet) {
  if (!plantFeet) return;
  for (const side of plantedSides(view, exerciseId)) flattenFoot(view, side);
}

function anchorFeetToFloor(view, options) {
  if (!options.plantFeet || !view.bones.foot_L || !view.bones.foot_R) return;
  view.root.updateWorldMatrix(true, true);
  const height = Math.max(1, view.canvas.clientHeight || 1);
  const sides = plantedSides(view, options.exerciseId);
  let lowest = Infinity;
  for (const side of sides) {
    const y = footContactY(view, side);
    if (y != null) lowest = Math.min(lowest, y);
  }
  if (!Number.isFinite(lowest)) return;
  if (options.mode === "live") {
    const other = sides.length === 1 ? (sides[0] === "L" ? "R" : "L") : null;
    if (!other) {
      const left = footContactY(view, "L");
      const right = footContactY(view, "R");
      if (left != null && right != null && Math.abs(left - right) > 0.004) {
        const floor = Math.min(left, right);
        view.root.position.y += floor - lowest;
        view.root.updateWorldMatrix(true, true);
      }
    }
    return;
  }
  const floorY = -height * 0.37;
  view.root.position.y += floorY - lowest;
  view.root.updateWorldMatrix(true, true);
}

function stabilizeDemoFeet(landmarks, exerciseId, plantFeet) {
  if (!plantFeet || !landmarks || exerciseId === "march" || exerciseId === "plank") return landmarks;
  const next = landmarks.map((landmark) => (landmark ? { ...landmark } : landmark));
  const feet = [27, 28, 29, 30, 31, 32].map((index) => next[index]).filter((item) => item && (item.visibility ?? 1) > 0.2);
  if (feet.length < 2) return next;
  const floor = Math.max(...feet.map((item) => item.y));
  for (const index of [27, 28, 29, 30, 31, 32]) {
    if (!next[index]) continue;
    next[index] = { ...next[index], y: floor, visibility: Math.max(next[index].visibility ?? 0.8, 0.8) };
  }
  return next;
}

function poseSkeleton(view, targets, fault) {
  const { bones, rest, root } = view;
  applyRest(rest);
  root.position.set(0, 0, 0);
  root.quaternion.identity();
  root.scale.set(1, 1, 1);
  root.updateWorldMatrix(true, true);

  if (!targets.hip || !targets.shoulder) return false;

  const restHip = bones.hips.getWorldPosition(new THREE.Vector3());
  const restShoulder = midpoint(
    bones.upperarm_L.getWorldPosition(new THREE.Vector3()),
    bones.upperarm_R.getWorldPosition(new THREE.Vector3()),
  );
  const restSpan = restHip.distanceTo(restShoulder) || 0.5;
  const targetSpan = targets.hip.distanceTo(targets.shoulder) || restSpan;
  const scale = restSpan / targetSpan;

  const scaled = {};
  for (const [key, value] of Object.entries(targets)) {
    if (value && value.isVector3) {
      scaled[key] = value.clone().sub(targets.hip).multiplyScalar(scale);
    } else {
      scaled[key] = value;
    }
  }

  const hipWorld = bones.hips.getWorldPosition(new THREE.Vector3());
  root.position.copy(hipWorld).multiplyScalar(-1);
  root.updateWorldMatrix(true, true);

  const restUp = restShoulder.clone().sub(restHip).normalize();
  const targetUp = scaled.shoulder.clone().normalize();
  rotateRootToward(root, restUp, targetUp);
  recenterHips(view);

  if (scaled.lHip && scaled.rHip) {
    const restRight = bones.thigh_R.getWorldPosition(new THREE.Vector3())
      .sub(bones.thigh_L.getWorldPosition(new THREE.Vector3()));
    const targetRight = scaled.mode !== "live" && scaled.facing && scaled.facing.forward && scaled.facing.forward.z > 0.5
      ? scaled.lHip.clone().sub(scaled.rHip)
      : scaled.rHip.clone().sub(scaled.lHip);
    const axis = targetUp.clone().normalize();
    restRight.addScaledVector(axis, -restRight.dot(axis));
    targetRight.addScaledVector(axis, -targetRight.dot(axis));
    if (restRight.lengthSq() > 1e-6 && targetRight.lengthSq() > 1e-6) {
      rotateRootToward(root, restRight, targetRight);
      recenterHips(view);
    }
  }

  if (fault === "spine") {
    bones.spine.rotateX(0.18);
    bones.spine1.rotateX(0.16);
    bones.chest.rotateX(0.1);
    root.updateWorldMatrix(true, true);
  }

  poseHeadNeck(view, scaled);
  if (scaled.lElbow) aimBone(bones.upperarm_L, bones.forearm_L, scaled.lElbow);
  if (scaled.lWrist) aimBone(bones.forearm_L, bones.hand_L, scaled.lWrist);
  if (scaled.rElbow) aimBone(bones.upperarm_R, bones.forearm_R, scaled.rElbow);
  if (scaled.rWrist) aimBone(bones.forearm_R, bones.hand_R, scaled.rWrist);
  poseWrists(view, scaled);

  if (scaled.lKnee) aimBone(bones.thigh_L, bones.calf_L, scaled.lKnee);
  if (scaled.lAnkle) aimBone(bones.calf_L, bones.foot_L, scaled.lAnkle);
  if (scaled.lFoot) aimBone(bones.foot_L, bones.toe_L, scaled.lFoot);
  if (scaled.rKnee) aimBone(bones.thigh_R, bones.calf_R, scaled.rKnee);
  if (scaled.rAnkle) aimBone(bones.calf_R, bones.foot_R, scaled.rAnkle);
  if (scaled.rFoot) aimBone(bones.foot_R, bones.toe_R, scaled.rFoot);
  flattenPlantedFeet(view, scaled.exerciseId, scaled.plantFeet);
  poseHands(view, scaled.grip || "open");

  correctFacing(view, scaled);
  if (scaled.mode !== "live") {
    const leftThigh = bones.thigh_L.getWorldPosition(new THREE.Vector3());
    const rightThigh = bones.thigh_R.getWorldPosition(new THREE.Vector3());
    if (leftThigh.x > rightThigh.x) {
      for (const key of ["Ear", "Shoulder", "Elbow", "Wrist", "Index", "Hip", "Knee", "Ankle", "Foot"]) {
        const leftKey = `l${key}`;
        const rightKey = `r${key}`;
        const swap = scaled[leftKey];
        scaled[leftKey] = scaled[rightKey];
        scaled[rightKey] = swap;
      }
      const leftVis = scaled.lIndexVis;
      scaled.lIndexVis = scaled.rIndexVis;
      scaled.rIndexVis = leftVis;
      reaimLimbs(view, scaled);
      poseHands(view, scaled.grip || "open");
    }
  }
  root.updateWorldMatrix(true, true);
  const demoMode = scaled.mode !== "live";
  smoothPose(view, scaled.mode === "live" ? 0.38 : 0.92, demoMode);
  flattenPlantedFeet(view, scaled.exerciseId, scaled.plantFeet);
  poseHands(view, scaled.grip || "open");
  view.lastTargets = scaled;
  return true;
}

function skeletonForward(view) {
  const head = view.bones.head.getWorldPosition(new THREE.Vector3());
  const jaw = (view.bones.jaw || view.bones.head).getWorldPosition(new THREE.Vector3());
  const chest = (view.bones.chest || view.bones.spine1 || view.bones.spine).getWorldPosition(new THREE.Vector3());
  const hip = view.bones.hips.getWorldPosition(new THREE.Vector3());
  const face = jaw.sub(head);
  const torso = chest.sub(hip);
  return face.multiplyScalar(0.7).add(torso.multiplyScalar(0.3));
}

function reaimLimbs(view, scaled) {
  const { bones } = view;
  poseHeadNeck(view, scaled);
  if (scaled.lElbow) aimBone(bones.upperarm_L, bones.forearm_L, scaled.lElbow);
  if (scaled.lWrist) aimBone(bones.forearm_L, bones.hand_L, scaled.lWrist);
  if (scaled.rElbow) aimBone(bones.upperarm_R, bones.forearm_R, scaled.rElbow);
  if (scaled.rWrist) aimBone(bones.forearm_R, bones.hand_R, scaled.rWrist);
  poseWrists(view, scaled);
  if (scaled.lKnee) aimBone(bones.thigh_L, bones.calf_L, scaled.lKnee);
  if (scaled.lAnkle) aimBone(bones.calf_L, bones.foot_L, scaled.lAnkle);
  if (scaled.lFoot) aimBone(bones.foot_L, bones.toe_L, scaled.lFoot);
  if (scaled.rKnee) aimBone(bones.thigh_R, bones.calf_R, scaled.rKnee);
  if (scaled.rAnkle) aimBone(bones.calf_R, bones.foot_R, scaled.rAnkle);
  if (scaled.rFoot) aimBone(bones.foot_R, bones.toe_R, scaled.rFoot);
}

function correctFacing(view, scaled) {
  const { root, bones } = view;
  if (!scaled.nose || !scaled.shoulder || !bones.head) return;
  const want = scaled.nose.clone().sub(scaled.shoulder);
  const have = skeletonForward(view);
  const side = Math.abs(want.x) >= Math.abs(want.z) * 0.55;
  const mismatch = side
    ? have.x * want.x < 0 && Math.abs(want.x) > 0.02
    : have.z < -0.01 && Math.abs(want.x) < 0.08;
  if (!mismatch) return;
  root.rotateOnWorldAxis(_worldUp, Math.PI);
  recenterHips(view);
  reaimLimbs(view, scaled);
}

function capturePose(view) {
  const pose = [];
  view.root.traverse((node) => {
    if (!node.isBone) return;
    pose.push({ bone: node, quaternion: node.quaternion.clone() });
  });
  return pose;
}

function poseJump(prev, next) {
  if (!prev || !next || prev.length !== next.length) return 1;
  let max = 0;
  for (let i = 0; i < next.length; i += 1) {
    if (!prev[i] || prev[i].bone !== next[i].bone) return 1;
    max = Math.max(max, prev[i].quaternion.angleTo(next[i].quaternion));
  }
  return max;
}

function smoothPose(view, alpha, snapOnJump = false) {
  const next = capturePose(view);
  if (!view.prevPose || view.prevPose.length !== next.length) {
    view.prevPose = next;
    return;
  }
  if (snapOnJump && poseJump(view.prevPose, next) > 0.42) {
    view.prevPose = next;
    return;
  }
  for (let i = 0; i < next.length; i += 1) {
    const bone = next[i].bone;
    const prev = view.prevPose[i];
    if (!prev || prev.bone !== bone) continue;
    bone.quaternion.copy(prev.quaternion).slerp(next[i].quaternion, alpha);
  }
  view.root.updateWorldMatrix(true, true);
  view.prevPose = capturePose(view);
}

function placeDemoCamera(view, viewAngle) {
  const { camera } = view;
  if (viewAngle === "side") camera.position.set(12, 0, 0);
  else camera.position.set(0, 0, 12);
  camera.up.set(0, 1, 0);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld(true);
}

function boneWorldBox(view) {
  const bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  const point = new THREE.Vector3();
  const inv = view.camera.matrixWorldInverse;
  view.root.updateWorldMatrix(true, true);
  const consider = (object) => {
    object.getWorldPosition(point);
    point.applyMatrix4(inv);
    bounds.minX = Math.min(bounds.minX, point.x);
    bounds.maxX = Math.max(bounds.maxX, point.x);
    bounds.minY = Math.min(bounds.minY, point.y);
    bounds.maxY = Math.max(bounds.maxY, point.y);
  };
  const keep = ["hips", "spine", "spine1", "chest", "neck", "head", "upperarm_L", "upperarm_R", "forearm_L", "forearm_R", "hand_L", "hand_R", "thigh_L", "thigh_R", "calf_L", "calf_R", "foot_L", "foot_R", "toe_L", "toe_R"];
  for (const name of keep) if (view.bones[name]) consider(view.bones[name]);
  bounds.width = Math.max(0.05, bounds.maxX - bounds.minX);
  bounds.height = Math.max(0.05, bounds.maxY - bounds.minY);
  bounds.cx = (bounds.minX + bounds.maxX) / 2;
  bounds.cy = (bounds.minY + bounds.maxY) / 2;
  return bounds;
}

function fitDemoSimple(view, width, height) {
  const { root, camera } = view;
  root.scale.setScalar(1);
  root.position.set(0, 0, 0);
  root.updateWorldMatrix(true, true);
  camera.updateMatrixWorld(true);
  const box = boneWorldBox(view);
  const scale = Math.min((width * 0.56) / box.width, (height * 0.62) / box.height);
  root.scale.setScalar(scale);
  root.updateWorldMatrix(true, true);
  const fitted = boneWorldBox(view);
  const camRight = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).normalize();
  const camUp = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1).normalize();
  root.position.addScaledVector(camRight, -fitted.cx);
  root.position.addScaledVector(camUp, -fitted.cy - height * 0.12);
  root.updateWorldMatrix(true, true);
  view.halo.quaternion.copy(camera.quaternion);
  const haloBack = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  view.halo.position.copy(haloBack.multiplyScalar(1.4));
  view.halo.scale.set(fitted.width * 1.35, fitted.height * 1.2, 1);
}

function fitToCanvas(view, landmarks, options) {
  const { camera, root, canvas } = view;
  const width = Math.max(1, canvas.clientWidth || canvas.width || 1);
  const height = Math.max(1, canvas.clientHeight || canvas.height || 1);
  camera.left = -width / 2;
  camera.right = width / 2;
  camera.top = height / 2;
  camera.bottom = -height / 2;
  camera.near = -4000;
  camera.far = 4000;
  if (options.mode !== "live") {
    placeDemoCamera(view, options.viewAngle === "front" ? "front" : "side");
  } else {
    camera.position.set(0, 0, 12);
    camera.rotation.set(0, 0, 0);
    camera.up.set(0, 1, 0);
    camera.updateMatrixWorld(true);
  }
  camera.updateProjectionMatrix();

  if (options.mode !== "live") {
    fitDemoSimple(view, width, height);
    return;
  }

  const box = options.box;
  const screenHip = (() => {
    const l = landmarks[23];
    const r = landmarks[24];
    if (!l || !r || !box) return null;
    const lx = options.mirror ? 1 - l.x : l.x;
    const rx = options.mirror ? 1 - r.x : r.x;
    return {
      x: box.x + ((lx + rx) / 2) * box.w - width / 2,
      y: height / 2 - (box.y + ((l.y + r.y) / 2) * box.h),
    };
  })();
  const screenShoulder = (() => {
    const l = landmarks[11];
    const r = landmarks[12];
    if (!l || !r || !box) return null;
    const lx = options.mirror ? 1 - l.x : l.x;
    const rx = options.mirror ? 1 - r.x : r.x;
    return {
      x: box.x + ((lx + rx) / 2) * box.w - width / 2,
      y: height / 2 - (box.y + ((l.y + r.y) / 2) * box.h),
    };
  })();

  root.updateWorldMatrix(true, true);
  const hip = view.bones.hips.getWorldPosition(new THREE.Vector3());
  const shoulder = midpoint(
    view.bones.upperarm_L.getWorldPosition(new THREE.Vector3()),
    view.bones.upperarm_R.getWorldPosition(new THREE.Vector3()),
  );
  const currentSpan = Math.max(0.05, hip.distanceTo(shoulder));

  let targetSpan = height * 0.22;
  let targetHip = { x: 0, y: -height * 0.06 };
  if (screenHip && screenShoulder) {
    targetSpan = Math.max(24, Math.hypot(screenShoulder.x - screenHip.x, screenShoulder.y - screenHip.y));
    targetHip = screenHip;
    const calib = options.calibration;
    if (calib && Number.isFinite(calib.height) && calib.height > 0.2) {
      const calibratedSpan = Math.max(24, calib.height * height * 0.28);
      targetSpan = targetSpan * 0.35 + calibratedSpan * 0.65;
      if (Number.isFinite(calib.centerX) && Number.isFinite(calib.centerY) && box) {
        const cx = options.mirror ? 1 - calib.centerX : calib.centerX;
        targetHip = {
          x: box.x + cx * box.w - width / 2,
          y: height / 2 - (box.y + calib.centerY * box.h),
        };
      }
    }
  } else if (options.mode !== "live") {
    targetSpan = height * 0.24;
    targetHip = { x: 0, y: -height * 0.08 };
  }

  const scale = targetSpan / currentSpan;
  root.scale.setScalar(scale);
  root.updateWorldMatrix(true, true);
  const hipAfter = view.bones.hips.getWorldPosition(new THREE.Vector3());
  root.position.x += targetHip.x - hipAfter.x;
  root.position.y += targetHip.y - hipAfter.y;
  root.updateWorldMatrix(true, true);

  view.halo.position.set(targetHip.x, targetHip.y + targetSpan * 0.7, -0.4);
  view.halo.scale.set(targetSpan * 3.4, targetSpan * 4.6, 1);
}

function placeKettlebell(view, exerciseId, grip, warmup) {
  const bell = view.kettlebell;
  const show = !warmup && BELL_EXERCISES.has(exerciseId);
  bell.visible = show;
  if (!show) return;
  const left = view.bones.hand_L.getWorldPosition(new THREE.Vector3());
  const right = view.bones.hand_R.getWorldPosition(new THREE.Vector3());
  const hold = grip === "R" ? right.clone() : grip === "L" ? left.clone() : left.clone().add(right).multiplyScalar(0.5);
  const scale = view.root.scale.x || 1;
  const target = hold.clone();
  target.y -= 0.085 * scale;
  view.bellPos = target.clone();
  view.bellExercise = exerciseId;
  view.bellExercise = exerciseId;
  bell.position.copy(view.bellPos);
  bell.scale.setScalar(scale);
}

function applyFormLighting(view, tone, fault) {
  const bad = tone === "bad";
  view.rim.color.setHex(bad ? BAD_RIM : GOOD_RIM);
  view.rim.intensity = bad ? 1.35 : 1.45;
  view.fill.color.setHex(0xfff4e4);
  view.key.color.setHex(0xffe2b8);
  view.halo.material.color.setHex(bad ? BAD_RIM : GOOD_RIM);
  view.halo.material.opacity = bad ? 0.7 : 0.42;
  const mask = view.material.userData.faultMask;
  mask.fill(0);
  if (bad) {
    const names = FAULT_BONES[fault] || FAULT_BONES.spine;
    const bones = view.skinned.skeleton.bones;
    bones.forEach((bone, index) => {
      if (names.includes(bone.name) && index < mask.length) mask[index] = 1;
    });
  }
  const shader = view.material.userData.shader;
  if (shader) {
    shader.uniforms.uFaultOn.value = bad ? 1 : 0;
    shader.uniforms.uFaultMask.value = mask;
  }
}

function resizeView(view) {
  const canvas = view.canvas;
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.round(rect.width * dpr));
  const height = Math.max(1, Math.round(rect.height * dpr));
  if (canvas.width !== width || canvas.height !== height) {
    view.renderer.setPixelRatio(dpr);
    view.renderer.setSize(rect.width, rect.height, false);
  }
}

export function createSkeletonView(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    premultipliedAlpha: false,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -20, 20);
  const hemi = new THREE.HemisphereLight(0xfff1d6, 0x1a1f27, 0.62);
  const key = new THREE.DirectionalLight(0xffe2b8, 1.85);
  key.position.set(1.4, 2.2, 2.4);
  const rim = new THREE.DirectionalLight(GOOD_RIM, 1.25);
  rim.position.set(-2.1, 1.3, -1.8);
  const fill = new THREE.DirectionalLight(0xfff6ea, 0.38);
  fill.position.set(-1.1, 0.4, 1.8);
  scene.add(hemi, key, rim, fill);

  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: makeHaloTexture(),
      color: GOOD_RIM,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  scene.add(halo);

  const kettlebell = makeKettlebell();
  scene.add(kettlebell);

  const view = {
    canvas,
    renderer,
    scene,
    camera,
    rim,
    fill,
    key,
    halo,
    kettlebell,
    ready: false,
    failed: false,
    root: null,
    bones: null,
    rest: null,
    material: null,
    skinned: null,
    disposed: false,
  };

  loadAsset()
    .then((gltf) => {
      if (view.disposed) return;
      const root = cloneSkinned(gltf.scene);
      const material = ivoryMaterial();
      let skinned = null;
      root.traverse((node) => {
        if (node.isMesh) {
          node.material = material;
          node.frustumCulled = false;
          node.castShadow = false;
          node.receiveShadow = false;
          if (node.isSkinnedMesh) skinned = node;
        }
      });
      const pivot = new THREE.Group();
      pivot.add(root);
      view.model = root;
      view.root = pivot;
      view.material = material;
      view.skinned = skinned;
      view.bones = boneMap(root);
      view.rest = captureRest(root);
      scene.add(pivot);
      view.ready = true;
    view.headQuat = null;
    })
    .catch((error) => {
      view.failed = true;
      console.error("skeleton load failed", error);
    });

  view.render = (options = {}) => {
    if (view.disposed) return;
    resizeView(view);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    if (!view.ready || !view.root) {
      renderer.render(scene, camera);
      return;
    }
    const poseFrame = options.poseFrame;
    const demoJoints = poseFrame && poseFrame.demoJoints;
    const useDemo3d = options.mode !== "live" && demoJoints && demoJoints.length && demoJoints[0] && demoJoints[0].length >= 3;
    let landmarks = poseFrame && poseFrame.landmarks ? completeLowerBody(poseFrame.landmarks) : poseFrame && poseFrame.landmarks;
    let yDown = true;
    if (!useDemo3d && (!landmarks || !landmarks.length) && demoJoints) {
      landmarks = landmarksFromDemoJoints(demoJoints);
      yDown = true;
    }
    if (!useDemo3d && landmarks && options.mode !== "live") {
      landmarks = stabilizeDemoFeet(landmarks, options.exerciseId, options.plantFeet !== false);
    }
    if (!useDemo3d && !landmarks) {
      view.root.visible = false;
      view.kettlebell.visible = false;
      renderer.render(scene, camera);
      return;
    }
    view.root.visible = true;
    const mirror = !!options.mirror;
    const canvasHeight = view.canvas.clientHeight || 1;
    const targets = useDemo3d
      ? buildDemoTargets(demoJoints, { height: canvasHeight, exerciseId: options.exerciseId })
      : buildTargets(landmarks, poseFrame && poseFrame.worldLandmarks, {
        mirror,
        yDown,
        width: view.canvas.clientWidth || 1,
        height: canvasHeight,
        minVis: options.mode === "live" ? 0.3 : 0.15,
        depthScale: options.mode === "live" ? 0.55 : 1,
        sideZ: 0.045,
        viewAngle: options.viewAngle,
      });
    view.allowWristFlex = options.mode === "live";
    targets.mode = options.mode;
    targets.viewAngle = options.viewAngle;
    targets.exerciseId = options.exerciseId;
    targets.grip = options.warmup ? "open" : (options.grip || "both");
    targets.plantFeet = options.plantFeet !== false && options.exerciseId !== "plank";
    const posed = poseSkeleton(view, targets, options.tone === "bad" ? options.fault : null);
    if (!posed) {
      view.root.visible = false;
      renderer.render(scene, camera);
      return;
    }
    fitToCanvas(view, landmarks, options);
    flattenPlantedFeet(view, options.exerciseId, targets.plantFeet);
    anchorFeetToFloor(view, { ...options, plantFeet: targets.plantFeet });
    applyFormLighting(view, options.tone === "bad" ? "bad" : "good", options.fault);
    placeKettlebell(view, options.exerciseId, targets.grip, !!options.warmup);
    renderer.render(scene, camera);
  };

  view.dispose = () => {
    view.disposed = true;
    renderer.dispose();
    view.material?.dispose();
    halo.material.map?.dispose();
    halo.material.dispose();
    halo.geometry.dispose();
  };

  return view;
}

export function skeletonAssetReady() {
  return !!assetPromise;
}
