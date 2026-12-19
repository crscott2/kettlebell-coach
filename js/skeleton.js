/**
 * Photoreal ivory anatomical skeleton.
 * Three.js WebGL renderer driven by MediaPipe landmarks or demo joints.
 * The mesh is the CC0 tevy.dev Walking Skeleton, posed locally — no CDN.
 */

import * as THREE from "../vendor/three.module.js";
import { GLTFLoader } from "../vendor/addons/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "../vendor/addons/utils/SkeletonUtils.js";

const MODEL_URL = new URL("../assets/models/ivory-skeleton.glb", import.meta.url);
const IVORY = 0xf3e6cc;
const GOOD_RIM = 0x34d399;
const BAD_RIM = 0xff2e3b;
const DEMO_INDEX = [0, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 31, 32];
const BELL_EXERCISES = new Set(["swing", "deadlift", "squat", "row", "gorilla", "halo"]);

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

export function landmarksFromDemoJoints(demoJoints) {
  if (!demoJoints || !demoJoints.length) return null;
  const landmarks = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0, visibility: 0 }));
  demoJoints.forEach((joint, i) => {
    const id = DEMO_INDEX[i];
    if (id == null || !joint) return;
    landmarks[id] = { x: joint[0], y: joint[1], z: 0, visibility: 0.99 };
  });
  const nose = landmarks[0];
  if (vis(nose) > 0.5) {
    landmarks[2] = { x: nose.x - 0.02, y: nose.y - 0.015, z: 0.01, visibility: 0.9 };
    landmarks[5] = { x: nose.x + 0.02, y: nose.y - 0.015, z: -0.01, visibility: 0.9 };
  }
  const lWrist = landmarks[15];
  const rWrist = landmarks[16];
  if (vis(lWrist) > 0.5) {
    landmarks[19] = { x: lWrist.x + 0.04, y: lWrist.y + 0.05, z: 0.02, visibility: 0.8 };
  }
  if (vis(rWrist) > 0.5) {
    landmarks[20] = { x: rWrist.x + 0.04, y: rWrist.y + 0.05, z: -0.02, visibility: 0.8 };
  }
  if (vis(landmarks[27]) > 0.5 && vis(landmarks[31]) < 0.2) {
    landmarks[31] = { x: landmarks[27].x + 0.08, y: landmarks[27].y + 0.04, z: 0.02, visibility: 0.8 };
  }
  if (vis(landmarks[28]) > 0.5 && vis(landmarks[32]) < 0.2) {
    landmarks[32] = { x: landmarks[28].x + 0.08, y: landmarks[28].y + 0.04, z: -0.02, visibility: 0.8 };
  }
  return landmarks;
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

function buildTargets(landmarks, worldLandmarks, options) {
  const src = landmarks;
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
      lift(targets.lAnkle, world(27));
      lift(targets.rAnkle, world(28));
    }
  } else {
    const sideZ = (options.sideZ ?? 0.045) * (options.height || 1);
    const assignZ = (pt, z) => {
      if (pt) pt.z = z;
    };
    assignZ(targets.lEar, sideZ);
    assignZ(targets.rEar, -sideZ);
    assignZ(targets.lShoulder, sideZ);
    assignZ(targets.rShoulder, -sideZ);
    assignZ(targets.lElbow, sideZ * 1.05);
    assignZ(targets.rElbow, -sideZ * 1.05);
    assignZ(targets.lWrist, sideZ * 1.1);
    assignZ(targets.rWrist, -sideZ * 1.1);
    assignZ(targets.lIndex, sideZ * 1.12);
    assignZ(targets.rIndex, -sideZ * 1.12);
    assignZ(targets.lHip, sideZ * 0.7);
    assignZ(targets.rHip, -sideZ * 0.7);
    assignZ(targets.lKnee, sideZ * 0.75);
    assignZ(targets.rKnee, -sideZ * 0.75);
    assignZ(targets.lAnkle, sideZ * 0.7);
    assignZ(targets.rAnkle, -sideZ * 0.7);
    assignZ(targets.lFoot, sideZ * 0.7);
    assignZ(targets.rFoot, -sideZ * 0.7);
  }
  targets.hip = midpoint(targets.lHip, targets.rHip);
  targets.shoulder = midpoint(targets.lShoulder, targets.rShoulder);
  targets.ear = midpoint(targets.lEar, targets.rEar) || targets.nose;
  return targets;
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
    if (targets.ear) pitch = clampAngle(Math.atan2(targets.ear.y - look.y, reach), 25);
  }

  _headEuler.set(pitch * 0.35, yaw * 0.35, roll * 0.35, "XYZ");
  _headQuat.setFromEuler(_headEuler);
  if (neckRest) bones.neck.quaternion.copy(neckRest.quaternion).multiply(_headQuat);

  _headEuler.set(pitch, yaw, roll, "XYZ");
  _headTarget.setFromEuler(_headEuler);
  if (headRest) _headTarget.premultiply(headRest.quaternion);
  if (!view.headQuat) view.headQuat = _headTarget.clone();
  else view.headQuat.slerp(_headTarget, 0.22);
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
    const targetRight = scaled.rHip.clone().sub(scaled.lHip);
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

  root.updateWorldMatrix(true, true);
  view.lastTargets = scaled;
  return true;
}

function boneWorldBox(view) {
  const bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  const point = new THREE.Vector3();
  view.root.updateWorldMatrix(true, true);
  const consider = (object) => {
    object.getWorldPosition(point);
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
  const { root } = view;
  root.scale.setScalar(1);
  root.position.set(0, 0, 0);
  root.updateWorldMatrix(true, true);
  const box = boneWorldBox(view);
  const scale = Math.min((width * 0.56) / box.width, (height * 0.62) / box.height);
  root.scale.setScalar(scale);
  root.position.set(-box.cx * scale, -box.cy * scale - height * 0.12, 0);
  root.updateWorldMatrix(true, true);
  view.halo.position.set(0, 0, -1.4);
  view.halo.scale.set(box.width * scale * 1.35, box.height * scale * 1.2, 1);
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
  camera.position.set(0, 0, 12);
  camera.rotation.set(0, 0, 0);
  camera.up.set(0, 1, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);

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

function placeKettlebell(view, exerciseId) {
  const bell = view.kettlebell;
  const show = BELL_EXERCISES.has(exerciseId);
  bell.visible = show;
  if (!show) return;
  const left = view.bones.hand_L.getWorldPosition(new THREE.Vector3());
  const right = view.bones.hand_R.getWorldPosition(new THREE.Vector3());
  const mid = left.add(right).multiplyScalar(0.5);
  const scale = view.root.scale.x || 1;
  bell.position.copy(mid);
  bell.position.y -= 0.16 * scale;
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
    let landmarks = poseFrame && poseFrame.landmarks;
    let yDown = true;
    if ((!landmarks || !landmarks.length) && poseFrame && poseFrame.demoJoints) {
      landmarks = landmarksFromDemoJoints(poseFrame.demoJoints);
      yDown = true;
    }
    if (!landmarks) {
      view.root.visible = false;
      view.kettlebell.visible = false;
      renderer.render(scene, camera);
      return;
    }
    view.root.visible = true;
    const mirror = !!options.mirror;
    const targets = buildTargets(landmarks, poseFrame && poseFrame.worldLandmarks, {
      mirror,
      yDown,
      width: view.canvas.clientWidth || 1,
      height: view.canvas.clientHeight || 1,
      minVis: options.mode === "live" ? 0.3 : 0.15,
      depthScale: options.mode === "live" ? 0.55 : 1,
      sideZ: 0.045,
    });
    view.allowWristFlex = options.mode === "live";
    const posed = poseSkeleton(view, targets, options.tone === "bad" ? options.fault : null);
    if (!posed) {
      view.root.visible = false;
      renderer.render(scene, camera);
      return;
    }
    fitToCanvas(view, landmarks, options);
    applyFormLighting(view, options.tone === "bad" ? "bad" : "good", options.fault);
    placeKettlebell(view, options.exerciseId);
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
