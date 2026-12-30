/**
 * Camera pose loop and demo driver.
 * MediaPipe is loaded only when a real camera session starts.
 * Video never leaves the device.
 * Camera permission is requested before the tracker loads so iOS Safari
 * still treats the Start tap as a user gesture.
 */

import { completeLowerBody, demoPose, pickWorkingSide, poseFromLandmarks } from "./engine.js";

const VISION_VERSION = "0.10.21";
const VISION_MODULE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VISION_VERSION}/vision_bundle.mjs`;
const WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VISION_VERSION}/wasm`;
const MODEL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
const TRACKER_ATTEMPT_MS = 12000;

function isIOSDevice() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  if (/iP(hone|ad|od)/.test(ua)) return true;
  return navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
}

function withTimeout(promise, ms, message) {
  let timer = 0;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const error = new Error(message);
      error.name = "TimeoutError";
      reject(error);
    }, ms);
  });
  return Promise.race([Promise.resolve(promise), timeout]).finally(() => clearTimeout(timer));
}

function shortTrackerError(error) {
  const text = String((error && error.message) || error || "");
  if (error && error.name === "TimeoutError") return "Body tracker timed out on this phone.";
  if (/timed out|timeout/i.test(text)) return "Body tracker timed out on this phone.";
  if (/Failed to fetch|NetworkError|Load failed|cdn|wasm|module|import/i.test(text)) {
    return "Body tracker failed to load. Check your connection.";
  }
  if (text && text.length <= 90 && /tracker|MediaPipe|GPU|CPU|delegate/i.test(text)) return text;
  return "Body tracker could not start on this phone.";
}

export function createLandmarkSmoother() {
  const prev = [];
  return {
    reset() {
      prev.length = 0;
    },
    apply(landmarks) {
      if (!landmarks || !landmarks.length) return landmarks;
      return landmarks.map((landmark, index) => {
        if (!landmark) return landmark;
        const vis = landmark.visibility ?? landmark.presence ?? 0;
        const last = prev[index];
        if (!last) {
          const seeded = { ...landmark };
          prev[index] = seeded;
          return { ...seeded };
        }
        const alpha = vis >= 0.5 ? 0.4 : 0.12;
        const maxJump = vis >= 0.5 ? 0.11 : 0.04;
        let x = last.x + alpha * ((landmark.x ?? last.x) - last.x);
        let y = last.y + alpha * ((landmark.y ?? last.y) - last.y);
        const dx = x - last.x;
        const dy = y - last.y;
        const dist = Math.hypot(dx, dy);
        if (dist > maxJump && dist > 0) {
          x = last.x + dx * (maxJump / dist);
          y = last.y + dy * (maxJump / dist);
        }
        const z = last.z + alpha * (((landmark.z || 0) - last.z));
        const next = {
          ...landmark,
          x,
          y,
          z,
        };
        prev[index] = next;
        return { ...next };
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
    cameraAngle: "side",
    handPrompt: false,
    activeSide: null,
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
  let facing = "environment";
  let cameraWide = false;
  let cameraLabel = "Back camera";
  let trackerLoading = false;
  let trackerError = "";
  let landmarkerPromise = null;
  let loadGeneration = 0;
  let lastVideoTime = -1;
  let lastDetectAt = 0;
  let lastDetectTs = 0;
  let lastLivePose = null;
  let detectCanvas = null;
  let detectCtx = null;
  let fpsStamp = performance.now();
  let fpsFrames = 0;
  let fps = 30;
  let lastStatus = "";
  let cameraTicket = 0;
  let lastWorkingSide = null;
  const landmarkSmoother = createLandmarkSmoother();
  const worldSmoother = createLandmarkSmoother();

  function resetTracking() {
    landmarkSmoother.reset();
    worldSmoother.reset();
    lastWorkingSide = null;
    lastLivePose = null;
    lastVideoTime = -1;
    lastDetectAt = 0;
    lastDetectTs = 0;
  }

  function videoHasFrame(videoEl) {
    return !!(videoEl && videoEl.readyState >= 2 && videoEl.videoWidth > 0 && videoEl.videoHeight > 0);
  }

  function nextDetectTimestamp(now) {
    const ts = Number.isFinite(now) ? now : performance.now();
    lastDetectTs = ts <= lastDetectTs ? lastDetectTs + 1 : ts;
    return lastDetectTs;
  }

  function detectCanvasFor(videoEl) {
    if (!detectCanvas) {
      detectCanvas = document.createElement("canvas");
      detectCtx = detectCanvas.getContext("2d", { willReadFrequently: true });
    }
    if (detectCanvas.width !== videoEl.videoWidth || detectCanvas.height !== videoEl.videoHeight) {
      detectCanvas.width = videoEl.videoWidth;
      detectCanvas.height = videoEl.videoHeight;
    }
    detectCtx.drawImage(videoEl, 0, 0, detectCanvas.width, detectCanvas.height);
    return detectCanvas;
  }

  function detectPose(videoEl, now) {
    const ts = nextDetectTimestamp(now);
    try {
      return landmarker.detectForVideo(videoEl, ts);
    } catch (error) {
      try {
        return landmarker.detectForVideo(detectCanvasFor(videoEl), nextDetectTimestamp(now + 1));
      } catch {
        trackerError = shortTrackerError(error);
        return null;
      }
    }
  }

  function setOptions(partial) {
    const prevExercise = options.exerciseId;
    const prevAngle = options.cameraAngle || options.view;
    Object.assign(options, partial);
    if (partial && (partial.exerciseId && partial.exerciseId !== prevExercise)) resetTracking();
    if (partial && ((partial.cameraAngle && partial.cameraAngle !== prevAngle) || (partial.view && partial.view !== prevAngle))) {
      lastWorkingSide = null;
    }
  }

  function snapshotStatus(extra = {}) {
    const streamActive = !!(stream && stream.getVideoTracks().some((track) => track.readyState === "live"));
    return {
      usingDemo,
      streamActive,
      trackerLoading,
      trackerReady: !!landmarker,
      trackerError,
      facing,
      cameraWide,
      cameraLabel,
      videoReady: videoHasFrame(video),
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

  function cancelTrackerLoad() {
    loadGeneration += 1;
    landmarkerPromise = null;
    trackerLoading = false;
  }

  async function createLandmarker(PoseLandmarker, files, delegate) {
    return withTimeout(
      PoseLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: MODEL, delegate },
        runningMode: "VIDEO",
        numPoses: 1,
        minPoseDetectionConfidence: 0.35,
        minPosePresenceConfidence: 0.35,
        minTrackingConfidence: 0.35,
      }),
      TRACKER_ATTEMPT_MS,
      `Body tracker ${delegate} delegate timed out.`,
    );
  }

  async function loadLandmarker() {
    if (landmarker) return landmarker;
    if (landmarkerPromise) return landmarkerPromise;
    const generation = ++loadGeneration;
    trackerLoading = true;
    trackerError = "";
    emitStatus();
    landmarkerPromise = (async () => {
      try {
        const visionModule = await withTimeout(
          import(VISION_MODULE),
          TRACKER_ATTEMPT_MS,
          "Body tracker download timed out.",
        );
        if (generation !== loadGeneration) return landmarker;
        const { FilesetResolver, PoseLandmarker } = visionModule;
        const files = await withTimeout(
          FilesetResolver.forVisionTasks(WASM),
          TRACKER_ATTEMPT_MS,
          "Body tracker WASM timed out.",
        );
        if (generation !== loadGeneration) return landmarker;
        const order = isIOSDevice() ? ["CPU", "GPU"] : ["GPU", "CPU"];
        let lastError = null;
        for (const delegate of order) {
          try {
            const created = await createLandmarker(PoseLandmarker, files, delegate);
            if (generation !== loadGeneration) {
              if (created && typeof created.close === "function") {
                try { created.close(); } catch { /* The cancelled tracker can be discarded. */ }
              }
              return landmarker;
            }
            landmarker = created;
            trackerError = "";
            return landmarker;
          } catch (error) {
            lastError = error;
          }
        }
        throw lastError || new Error("Body tracker could not start on this phone.");
      } catch (error) {
        if (generation === loadGeneration) {
          landmarkerPromise = null;
          trackerError = shortTrackerError(error);
        }
        const wrapped = new Error(trackerError || shortTrackerError(error));
        wrapped.cause = error;
        throw wrapped;
      } finally {
        if (generation === loadGeneration) {
          trackerLoading = false;
          emitStatus();
        }
      }
    })();
    return landmarkerPromise;
  }

  function gum(constraints) {
    return navigator.mediaDevices.getUserMedia(constraints);
  }

  function cameraConstraints(nextFacing, deviceId) {
    const video = {
      width: { ideal: 1280 },
      height: { ideal: 720 },
    };
    if (deviceId) video.deviceId = { exact: deviceId };
    else video.facingMode = { ideal: nextFacing };
    return { audio: false, video };
  }

  function stopMediaStream(mediaStream) {
    if (!mediaStream) return;
    for (const track of mediaStream.getTracks()) track.stop();
  }

  function isUltraWideLabel(label) {
    const text = String(label || "").toLowerCase();
    if (!text) return false;
    if (/front|user|facetime|true.?depth/.test(text)) return false;
    return /ultra[\s-]?wide|ultrawide|0[.,]5\s*x|wide.?angle/.test(text);
  }

  function pickUltraWideDevice(devices) {
    const videos = (devices || []).filter((device) => device && device.kind === "videoinput");
    return videos.find((device) => isUltraWideLabel(device.label)) || null;
  }

  async function applyWidestZoom(track) {
    if (!track || typeof track.getCapabilities !== "function") return false;
    let caps;
    try {
      caps = track.getCapabilities();
    } catch {
      return false;
    }
    const zoom = caps && caps.zoom;
    if (!zoom || !Number.isFinite(zoom.min)) return false;
    try {
      await track.applyConstraints({ advanced: [{ zoom: zoom.min }] });
    } catch {
      try {
        await track.applyConstraints({ zoom: zoom.min });
      } catch {
        return false;
      }
    }
    return zoom.min < 1;
  }

  function requestStream(nextFacing) {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
      const error = new Error("Camera API unavailable");
      error.name = "NotFoundError";
      return Promise.reject(error);
    }
    // iOS Safari requires getUserMedia to start inside the tap, before any await.
    const first = gum(cameraConstraints(nextFacing));
    return first.catch((error) => {
      if (error && (error.name === "OverconstrainedError" || error.name === "NotFoundError" || error.name === "ConstraintNotSatisfiedError")) {
        return gum({ video: true, audio: false });
      }
      throw error;
    }).then(async (stream) => {
      let wide = false;
      let active = stream;
      const track = active.getVideoTracks()[0];
      if (nextFacing === "environment" && track) {
        if (isUltraWideLabel(track.label)) wide = true;
        const zoomed = await applyWidestZoom(track);
        if (zoomed) {
          const settings = typeof track.getSettings === "function" ? track.getSettings() : {};
          if (!Number.isFinite(settings.zoom) || settings.zoom <= 1) wide = true;
        }
        try {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const ultra = pickUltraWideDevice(devices);
          const currentId = typeof track.getSettings === "function" ? track.getSettings().deviceId : "";
          if (ultra && ultra.deviceId && ultra.deviceId !== currentId) {
            try {
              const ultraStream = await gum(cameraConstraints("environment", ultra.deviceId));
              stopMediaStream(active);
              active = ultraStream;
              wide = true;
              const ultraTrack = active.getVideoTracks()[0];
              await applyWidestZoom(ultraTrack);
            } catch {
              /* Keep the environment stream if the ultra-wide device cannot open. */
            }
          } else if (ultra && ultra.deviceId && ultra.deviceId === currentId) {
            wide = true;
          }
        } catch {
          /* Labels stay hidden until permission; facingMode fallback is enough. */
        }
      }
      cameraWide = nextFacing === "environment" && wide;
      cameraLabel = nextFacing === "environment" ? (cameraWide ? "Back · Wide" : "Back camera") : "Front";
      return active;
    });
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

  function startCamera(videoEl, nextFacing = "environment") {
    const ticket = ++cameraTicket;
    stopTracks();
    usingDemo = false;
    facing = nextFacing === "user" ? "user" : "environment";
    cameraWide = false;
    cameraLabel = facing === "environment" ? "Back camera" : "Front";
    video = videoEl;
    emitStatus();
    const pending = requestStream(facing);
    return pending.then(async (mediaStream) => {
      if (ticket !== cameraTicket) {
        stopMediaStream(mediaStream);
        return;
      }
      stream = mediaStream;
      attachVideo(videoEl, stream);
      await playVideo();
      if (ticket !== cameraTicket) return;
      emitStatus();
      await loadLandmarker();
      if (ticket !== cameraTicket || usingDemo) return;
      running = true;
      lastNow = 0;
      lastVideoTime = -1;
      resetTracking();
      loop(performance.now());
      emitStatus();
    });
  }

  function setFacing(nextFacing) {
    const next = nextFacing === "user" ? "user" : "environment";
    if (usingDemo || !video) {
      facing = next;
      cameraWide = false;
      cameraLabel = facing === "environment" ? "Back camera" : "Front";
      emitStatus();
      return Promise.resolve(facing);
    }
    const videoEl = video;
    const ticket = ++cameraTicket;
    stopTracks();
    facing = next;
    cameraWide = false;
    cameraLabel = facing === "environment" ? "Back camera" : "Front";
    emitStatus();
    const pending = requestStream(facing);
    return pending.then(async (mediaStream) => {
      if (ticket !== cameraTicket) {
        stopMediaStream(mediaStream);
        return facing;
      }
      stream = mediaStream;
      attachVideo(videoEl, stream);
      await playVideo();
      if (ticket !== cameraTicket) return facing;
      resetTracking();
      emitStatus();
      return facing;
    });
  }

  function flipCamera() {
    return setFacing(facing === "user" ? "environment" : "user");
  }

  function startDemo() {
    cameraTicket += 1;
    cancelTrackerLoad();
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    stopTracks();
    usingDemo = true;
    trackerLoading = false;
    trackerError = "";
    cameraWide = false;
    video = null;
    running = true;
    lastNow = 0;
    demoT = 0;
    emitStatus();
    loop(performance.now());
  }

  async function retryTracker() {
    if (usingDemo || !video || !stream) {
      const error = new Error("Camera is not on.");
      error.name = "NotReadableError";
      throw error;
    }
    landmarkerPromise = null;
    trackerError = "";
    await loadLandmarker();
    if (usingDemo || !landmarker) return;
    running = true;
    lastNow = 0;
    lastVideoTime = -1;
    resetTracking();
    loop(performance.now());
    emitStatus();
  }

  function stopTracks() {
    if (stream) {
      for (const track of stream.getTracks()) track.stop();
      stream = null;
    }
    if (video) video.srcObject = null;
  }

  function hold() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    resetTracking();
  }

  function stop() {
    cameraTicket += 1;
    cancelTrackerLoad();
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    stopTracks();
    trackerLoading = false;
    trackerError = "";
    resetTracking();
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
    try {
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
        pose.handPrompt = options.handPrompt === true;
        pose.uprightForHand = true;
        if (options.handPrompt !== true) pose.handRaised = false;
        pose.framing = { head: !!pose.inFrame, shoulders: !!pose.inFrame, elbows: !!pose.inFrame, wrists: !!pose.inFrame, hips: !!pose.inFrame, knees: !!pose.inFrame, ankles: !!pose.inFrame, full: !!pose.inFrame };
      } else if (videoHasFrame(video) && landmarker) {
        const frameAdvanced = video.currentTime !== lastVideoTime;
        const due = now - lastDetectAt >= 32;
        if (frameAdvanced || due || !lastLivePose) {
          lastVideoTime = video.currentTime;
          lastDetectAt = now;
          const result = detectPose(video, now);
          const rawLandmarks = result && result.landmarks && result.landmarks[0];
          const landmarks = completeLowerBody(landmarkSmoother.apply(rawLandmarks, now));
          const activeSide = options.activeSide === "left" || options.activeSide === "right" ? options.activeSide : null;
          lastWorkingSide = activeSide || pickWorkingSide(landmarks, lastWorkingSide);
          pose = poseFromLandmarks(landmarks, options.calibration || null, {
            cameraAngle: options.cameraAngle || options.view || "side",
            preferredSide: lastWorkingSide,
            activeSide,
            pattern: options.pattern,
            exerciseId: options.exerciseId,
            handPrompt: options.handPrompt === true,
          });
          lastWorkingSide = pose.workingSide || lastWorkingSide;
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
        if (options.hand && options.handPrompt === true) pose.handRaised = true;
        if (options.handPrompt !== true) pose.handRaised = false;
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
    } catch (error) {
      trackerError = trackerError || shortTrackerError(error);
      if (typeof window !== "undefined" && window.__kbErrors) {
        window.__kbErrors.push(String(error && error.message ? error.message : error || "pose loop"));
      }
    }
    raf = requestAnimationFrame(loop);
  }

  return {
    setOptions,
    startCamera,
    startDemo,
    retryTracker,
    cancelTrackerLoad,
    flipCamera,
    setFacing,
    stop,
    hold,
    resetTracking,
    getFacing() {
      return facing;
    },
    getCameraLabel() {
      return cameraLabel;
    },
    isWide() {
      return cameraWide;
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
  if (error && /tracker|MediaPipe|wasm|model|timed out|delegate/i.test(String(error.message || ""))) {
    return error.message;
  }
  return "Camera unavailable. Tap Allow Camera to try again.";
}
