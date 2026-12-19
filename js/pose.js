/**
 * Camera pose loop and demo driver.
 * MediaPipe is loaded only when a real camera session starts.
 * Video never leaves the device.
 */

import { demoPose, poseFromLandmarks } from "./engine.js";

const VISION_VERSION = "0.10.21";
const WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VISION_VERSION}/wasm`;
const MODEL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

export function createPoseController(onFrame) {
  const options = {
    form: "good",
    out: false,
    hand: false,
    speed: 1,
    frozen: false,
    pin: null,
    pattern: "hinge",
    exerciseId: "deadlift",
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
  let fpsStamp = performance.now();
  let fpsFrames = 0;
  let fps = 30;

  function setOptions(partial) {
    Object.assign(options, partial);
  }

  async function loadLandmarker() {
    if (landmarker) return landmarker;
    let visionModule;
    try {
      visionModule = await import(`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VISION_VERSION}`);
    } catch (error) {
      const wrapped = new Error("Pose tracker failed to load. Practice mode is available.");
      wrapped.cause = error;
      throw wrapped;
    }
    const { FilesetResolver, PoseLandmarker } = visionModule;
    const files = await FilesetResolver.forVisionTasks(WASM);
    const base = {
      modelAssetPath: MODEL,
    };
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
    return landmarker;
  }

  async function startCamera(videoEl, facing = "user") {
    stopTracks();
    video = videoEl;
    usingDemo = false;
    await loadLandmarker();
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: facing,
        width: { ideal: 1280 },
        height: { ideal: 720 },
        frameRate: { ideal: 30 },
      },
    });
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    await video.play();
    running = true;
    lastNow = 0;
    loop(performance.now());
  }

  function startDemo() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    stopTracks();
    usingDemo = true;
    video = null;
    running = true;
    lastNow = 0;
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
      if (usingDemo || (options.frozen && options.pin)) {
        if (!options.frozen) demoT += dt * (options.speed || 1);
        pose = demoPose(demoT, options);
      } else if (video && video.readyState >= 2 && landmarker) {
        const time = video.currentTime;
        const result = landmarker.detectForVideo(video, now);
        const landmarks = result && result.landmarks && result.landmarks[0];
        pose = poseFromLandmarks(landmarks);
        if (options.hand) pose.handRaised = true;
        if (options.out) {
          pose.inFrame = false;
          pose.visibility = 0.05;
        }
      } else {
        pose = demoPose(0, { out: true });
        pose.source = "camera";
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
    stop,
    setDemoTime(value) {
      demoT = value;
    },
  };
}

export function cameraErrorMessage(error) {
  const name = error && error.name;
  if (name === "NotAllowedError" || name === "SecurityError") return "Camera permission is off. You can practice without it.";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "No usable camera found. Practice mode is on.";
  if (name === "NotReadableError") return "The camera is busy in another app. Practice mode is on.";
  return "Camera unavailable. Practice mode is on.";
}
