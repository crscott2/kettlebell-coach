/**
 * Camera pose loop and demo driver.
 * MediaPipe is loaded only when a real camera session starts.
 * Video never leaves the device.
 * Camera permission is requested before the tracker loads so iOS Safari
 * still treats the Start tap as a user gesture.
 */

import { demoPose, poseFromLandmarks } from "./engine.js";

const VISION_VERSION = "0.10.21";
const VISION_MODULE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VISION_VERSION}/vision_bundle.mjs`;
const WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VISION_VERSION}/wasm`;
const MODEL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

function createOneEuro(minCutoff = 1.15, beta = 0.018, dCutoff = 1.0) {
  let xPrev = null;
  let dxPrev = 0;
  let tPrev = null;
  const alpha = (cutoff, dt) => {
    const tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / dt);
  };
  return (value, now) => {
    if (!Number.isFinite(value)) return xPrev ?? 0;
    if (xPrev == null) {
      xPrev = value;
      tPrev = now;
      return value;
    }
    const dt = Math.max(1 / 90, Math.min(0.08, (now - tPrev) / 1000));
    tPrev = now;
    const dx = (value - xPrev) / dt;
    const edx = dxPrev + alpha(dCutoff, dt) * (dx - dxPrev);
    dxPrev = edx;
    const cutoff = minCutoff + beta * Math.abs(edx);
    const a = alpha(cutoff, dt);
    xPrev += a * (value - xPrev);
    return xPrev;
  };
}

function createLandmarkSmoother() {
  const filters = [];
  const ensure = (index, key) => {
    const id = `${index}:${key}`;
    if (!filters[id]) filters[id] = createOneEuro(key === "z" ? 0.9 : 1.2, key === "z" ? 0.012 : 0.02);
    return filters[id];
  };
  return {
    reset() {
      for (const key of Object.keys(filters)) delete filters[key];
    },
    apply(landmarks, now) {
      if (!landmarks || !landmarks.length) return landmarks;
      return landmarks.map((landmark, index) => {
        if (!landmark) return landmark;
        return {
          ...landmark,
          x: ensure(index, "x")(landmark.x, now),
          y: ensure(index, "y")(landmark.y, now),
          z: ensure(index, "z")(landmark.z || 0, now),
        };
      });
    },
  };
}

export function createPoseController(onFrame, onStatus) {
  const options = {
    form: "good",
    out: false,
    hand: false,
    speed: 1,
    frozen: false,
    pin: null,
    pattern: "hinge",
    exerciseId: "deadlift",
    calibration: null,
  };
  let running = false;
  let raf = 0;
  let video = null;
  let landmarker = null;
  let demoT = 0;
  let lastNow = 0;
  let lastEmit = 0;
  let stream = null;
  let usingDemo = true;
  let facing = "user";
  let trackerLoading = false;
  let lastVideoTime = -1;
  let lastLivePose = null;
  let fpsStamp = performance.now();
  let fpsFrames = 0;
  let fps = 30;
  let lastStatus = "";
  const landmarkSmoother = createLandmarkSmoother();
  const worldSmoother = createLandmarkSmoother();

  function setOptions(partial) {
    Object.assign(options, partial);
  }

  function snapshotStatus(extra = {}) {
    const streamActive = !!(stream && stream.getVideoTracks().some((track) => track.readyState === "live"));
    return {
      usingDemo,
      streamActive,
      trackerLoading,
      trackerReady: !!landmarker,
      facing,
      videoReady: !!(video && video.readyState >= 2),
      ...extra,
    };
  }

  function emitStatus(extra = {}) {
    if (typeof onStatus !== "function") return;
    const status = snapshotStatus(extra);
    const key = JSON.stringify(status);
    if (key === lastStatus) return;
    lastStatus = key;
    onStatus(status);
  }

  async function loadLandmarker() {
    if (landmarker) return landmarker;
    trackerLoading = true;
    emitStatus();
    let visionModule;
    try {
      visionModule = await import(VISION_MODULE);
    } catch (error) {
      trackerLoading = false;
      emitStatus();
      const wrapped = new Error("Body tracker failed to load. Check your connection and try again.");
      wrapped.cause = error;
      throw wrapped;
    }
    const { FilesetResolver, PoseLandmarker } = visionModule;
    const files = await FilesetResolver.forVisionTasks(WASM);
    const base = { modelAssetPath: MODEL };
    try {
      landmarker = await PoseLandmarker.createFromOptions(files, {
        baseOptions: { ...base, delegate: "GPU" },
        runningMode: "VIDEO",
        numPoses: 1,
      });
    } catch {
      landmarker = await PoseLandmarker.createFromOptions(files, {
        baseOptions: { ...base, delegate: "CPU" },
        runningMode: "VIDEO",
        numPoses: 1,
      });
    }
    trackerLoading = false;
    emitStatus();
    return landmarker;
  }

  async function requestStream(nextFacing) {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
      const error = new Error("Camera API unavailable");
      error.name = "NotFoundError";
      throw error;
    }
    const preferred = {
      audio: false,
      video: {
        facingMode: nextFacing,
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
    };
    try {
      return await navigator.mediaDevices.getUserMedia(preferred);
    } catch (error) {
      if (error && (error.name === "OverconstrainedError" || error.name === "NotFoundError" || error.name === "ConstraintNotSatisfiedError")) {
        return navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      throw error;
    }
  }

  function attachVideo(videoEl, mediaStream) {
    video = videoEl;
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    video.setAttribute("muted", "");
    video.setAttribute("autoplay", "");
    video.muted = true;
    video.playsInline = true;
    video.autoplay = true;
    video.srcObject = mediaStream;
  }

  async function playVideo() {
    if (!video) return;
    const pending = video.play();
    if (pending && typeof pending.then === "function") await pending;
    if (video.readyState >= 2) return;
    await new Promise((resolve, reject) => {
      const started = performance.now();
      const tick = () => {
        if (!video) {
          reject(new Error("Camera preview closed"));
          return;
        }
        if (video.readyState >= 2) {
          resolve();
          return;
        }
        if (performance.now() - started > 4000) {
          resolve();
          return;
        }
        requestAnimationFrame(tick);
      };
      tick();
    });
  }

  async function startCamera(videoEl, nextFacing = "user") {
    stopTracks();
    usingDemo = false;
    facing = nextFacing === "environment" ? "environment" : "user";
    video = videoEl;
    emitStatus();
    stream = await requestStream(facing);
    attachVideo(videoEl, stream);
    await playVideo();
    emitStatus();
    await loadLandmarker();
    running = true;
    lastNow = 0;
    lastVideoTime = -1;
    landmarkSmoother.reset();
    worldSmoother.reset();
    loop(performance.now());
    emitStatus();
  }

  async function flipCamera() {
    if (usingDemo || !video) return facing;
    const next = facing === "user" ? "environment" : "user";
    stopTracks();
    facing = next;
    stream = await requestStream(facing);
    attachVideo(video, stream);
    await playVideo();
    emitStatus();
    return facing;
  }

  function startDemo() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    stopTracks();
    usingDemo = true;
    trackerLoading = false;
    video = null;
    running = true;
    lastNow = 0;
    demoT = 0;
    emitStatus();
    loop(performance.now());
  }

  function stopTracks() {
    if (stream) {
      for (const track of stream.getTracks()) track.stop();
      stream = null;
    }
    if (video) video.srcObject = null;
  }

  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    stopTracks();
    trackerLoading = false;
    landmarkSmoother.reset();
    worldSmoother.reset();
    emitStatus();
  }

  function emptyCameraPose() {
    const pose = poseFromLandmarks(null);
    pose.source = "camera";
    pose.streamActive = snapshotStatus().streamActive;
    pose.trackerReady = !!landmarker;
    pose.bodyLocked = false;
    return pose;
  }

  function loop(now) {
    if (!running) return;
    const dt = lastNow ? now - lastNow : 0;
    lastNow = now;
    if (now - lastEmit >= 32) {
      lastEmit = now;
      fpsFrames += 1;
      if (now - fpsStamp >= 1000) {
        fps = fpsFrames;
        fpsFrames = 0;
        fpsStamp = now;
      }
      let pose;
      if (usingDemo) {
        if (!options.frozen) demoT += dt * (options.speed || 1);
        pose = demoPose(demoT, options);
        pose.bodyLocked = !!pose.inFrame;
        pose.streamActive = false;
        pose.trackerReady = false;
        pose.framing = { head: !!pose.inFrame, hips: !!pose.inFrame, ankles: !!pose.inFrame, full: !!pose.inFrame };
      } else if (video && video.readyState >= 2 && landmarker) {
        if (video.currentTime !== lastVideoTime) {
          lastVideoTime = video.currentTime;
          const result = landmarker.detectForVideo(video, now);
          const rawLandmarks = result && result.landmarks && result.landmarks[0];
          const landmarks = landmarkSmoother.apply(rawLandmarks, now);
          pose = poseFromLandmarks(landmarks, options.calibration || null);
          const rawWorld = (result && result.worldLandmarks && result.worldLandmarks[0]) || null;
          pose.worldLandmarks = worldSmoother.apply(rawWorld, now);
          lastLivePose = pose;
        } else if (lastLivePose) {
          pose = { ...lastLivePose };
        } else {
          pose = emptyCameraPose();
        }
        pose.source = "camera";
        pose.streamActive = snapshotStatus().streamActive;
        pose.trackerReady = true;
        pose.bodyLocked = !!(pose.bodyLocked && pose.landmarks && pose.inFrame);
        if (options.hand) pose.handRaised = true;
        if (options.out) {
          pose.inFrame = false;
          pose.visibility = 0.05;
          pose.bodyLocked = false;
        }
      } else {
        pose = emptyCameraPose();
      }
      pose.fps = fps;
      onFrame(pose, now);
    }
    raf = requestAnimationFrame(loop);
  }

  return {
    setOptions,
    startCamera,
    startDemo,
    flipCamera,
    stop,
    getFacing() {
      return facing;
    },
    getStatus: snapshotStatus,
    setDemoTime(value) {
      demoT = value;
    },
  };
}

export function cameraErrorMessage(error) {
  const name = error && error.name;
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "Camera blocked — enable Camera for Safari in iPhone Settings → Safari → Camera";
  }
  if (name === "NotFoundError" || name === "OverconstrainedError") {
    return "No usable camera found on this device.";
  }
  if (name === "NotReadableError") {
    return "The camera is busy in another app. Close it, then tap Allow Camera.";
  }
  if (error && /tracker|MediaPipe|wasm|model/i.test(String(error.message || ""))) {
    return error.message;
  }
  return "Camera unavailable. Tap Allow Camera to try again.";
}
