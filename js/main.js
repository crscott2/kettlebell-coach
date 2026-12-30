import {
  VERSION,
  CACHE_NAME,
  setMotionLibrary,
  THEMES,
  PHASES,
  phaseIndex,
  programWeek,
  countWeek,
  consecutiveRhythm,
  workoutStreak,
  fourWeekCalendar,
  applyDifficulty,
  describeAdjustment,
  momentumPhase,
  displayRep,
  remainingReps,
  bannerCopy,
  faultFlashCopy,
  liveSetIndex,
  repHudModel,
  setHudModel,
  encouragementMoment,
  createRepCounter,
  assessForm,
  TEMPO_CUE_TTL_MS,
  demoPose,
  handHold,
  framePause,
  frameAwayMs,
  createCalibration,
  updateCalibration,
  createCalibMemory,
  needsAngleCalibration,
  rememberAngleCalibration,
  calibrationPillSpec,
  calibrationStanceLine,
  calibrationWaitCopy,
  calibrationAngleTitle,
  calibrationSetupTitle,
  calibrationMovePrompt,
  calibrationSuccessCopy,
  calibrationReadyTitle,
  calibrationChecklistSpec,
  calibrationGroupLocked,
  calibrationHint,
  calibrationHeading,
  calibrationHoldSeconds,
  calibrationBodySeen,
  calibrationLookingCopy,
  CALIB_SUCCESS_MS,
  CALIB_REVEAL_MS,
  CALIB_ALL_LOCK_MS,
  CALIB_LOOK_MS,
  createFaultTracker,
  framingParts,
  restStanceBadge,
  sideHudLabel,
  sideCueCopy,
  sideSwitchPrompt,
  sideUpNextCopy,
  repQualityTone,
  emptyFormLog,
  noteFormFault,
  noteFormRep,
  buildFormRecap,
  bellWeightLb,
  BELL_WEIGHTS_LB,
  parseRepo,
  parseToken,
  buildEntry,
  formatSummary,
  collectPRs,
  applySessionToStats,
  evaluateMilestones,
  buildIcs,
  localISODate,
  weekKey,
  newId,
  checkLabel,
  POSE_EDGES,
} from "./engine.js";
import { DAYS, PROGRAMS, EXERCISES, dayPlan, expressPlan, singleExercisePlan, programPlan, estimateMinutes, formatDose, suggestedDayId, figureSrc, cameraStanceCopy, cameraAngleForExercise, demoIdForExercise, DEFAULT_PROGRAM_ID, howtoClipId, sideSwitchClipId, leftHandReadyClipId, PRACTICE_IDS, SOFT_LOCK_COPY, isSoftLocked, recommendedFoundationDay, exerciseGuide } from "./program.js";
import { createRolodex, formatGrouped, prefersReducedMotion } from "./rolodex.js";
import { AudioEngine } from "./audio.js";
import { blocksFor, advanceAfterSet as advanceWorkoutCursor, skipExercise as skipWorkoutExercise } from "./workout-progress.js";
import { cameraErrorMessage, createPoseController } from "./pose.js";
import { createDemoStage, demoStepTitle, preloadDemoFrames, preloadExerciseFrames, showDemoStep, showLiveFrame, showLivePlayback, livePlayback, liveLoop, visibleDemoImage, demoVisualReady, holdPlayback, resumeDemoVideo, videoPosterSrc, DEMO_HOLD_MS, GUIDE_HOLD_MS, DEMO_STEP_COUNT } from "./demo-stage.js";
import { createCalibSnapState, drawPoseOverlay } from "./overlay.js";
import { checkRepo, syncWorkout, syncWorkouts } from "./sync.js";
import { clearGithub, exportPayload, importPayload, loadGithub, loadState, saveGithub, saveState } from "./storage.js";

window.__kbErrors = [];
window.addEventListener("error", (event) => {
  window.__kbErrors.push(String(event.message || "error"));
});
window.addEventListener("unhandledrejection", (event) => {
  window.__kbErrors.push(String(event.reason && event.reason.message ? event.reason.message : event.reason || "rejection"));
});
window.addEventListener("securitypolicyviolation", (event) => {
  window.__kbErrors.push(`CSP ${event.violatedDirective}: ${event.blockedURI}`);
});

const SVG = "http://www.w3.org/2000/svg";
const PHASE_ORDER = [
  { id: "warm", label: "Warm-up" },
  { id: "groove", label: "Groove" },
  { id: "locked", label: "Locked In" },
  { id: "final", label: "Final Push" },
];
const DEMO_JOINTS = [0, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 31, 32];
const DEMO_EDGES = [
  [0, 11], [0, 12], [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28],
  [27, 31], [28, 32],
];

const root = document.querySelector("#app");
const audio = new AudioEngine();
const pose = createPoseController((framePose, now) => onFrame(framePose, now), (status) => onPoseStatus(status));

let state = loadState();
let view = "home";
let selectedDay = suggestedDayId(state.stats.daySessions);
let selectedProgram = DEFAULT_PROGRAM_ID;
let session = null;
let summary = null;
let modalOpen = false;
let liveRefs = {};
let frameRefs = {};
let guideRefs = {};
let liveDemo = null;
let guideDemo = null;
let panelDemo = null;
let lastOverlay = null;
let guideOpen = false;
let guideTab = "howto";
let recapPlayedFor = "";
let restFlipKey = "";
let guideRaf = 0;
let panelRaf = 0;
let workoutClock = 0;
let coachLine = "";
let coachLineUntil = 0;
let voiceRec = null;
let voiceWanted = false;
let voiceListening = false;
let voiceRestartTimer = 0;
let booting = false;
let poseStatus = { usingDemo: true, streamActive: false, trackerLoading: false, trackerReady: false, trackerError: "", facing: "environment", cameraWide: false, cameraLabel: "Back camera", videoReady: false };
let cameraEnableToken = 0;
let lockPulseTimer = 0;
let swRefreshing = false;
let portraitDismissed = false;
let guideAnimStep = 0;
let panelAnimStep = 0;
let cameraSetupOpen = false;
let homeStep = "picker";
let previewKind = "foundation";
let practiceExerciseId = "";
let progressOpen = false;
let restPreviewDemo = null;
const SIDE_GUIDE_HOLD_MS = DEMO_HOLD_MS;
const PORTRAIT_DISMISS_KEY = "kb-portrait-ok";
audio.setMode(state.settings.audioMode);
audio.setRepChime(state.settings.repChime !== false);

function bindTap(node, handler) {
  let last = 0;
  const run = (event) => {
    const now = performance.now();
    if (now - last < 350) return;
    last = now;
    handler(event);
  };
  node.addEventListener("pointerup", run);
  node.addEventListener("click", run);
  return node;
}

function el(tag, props = {}, kids) {
  const svg = ["svg", "path", "circle", "rect", "line", "g", "polyline", "polygon", "defs", "linearGradient", "stop"].includes(tag);
  const node = svg ? document.createElementNS(SVG, tag) : document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value == null || value === false) continue;
    if (key === "class") node.setAttribute("class", value);
    else if (key === "text") node.textContent = String(value);
    else if (key.startsWith("on") && typeof value === "function") node.addEventListener(key.slice(2).toLowerCase(), value);
    else node.setAttribute(key, value === true ? "" : String(value));
  }
  const list = kids == null ? [] : Array.isArray(kids) ? kids : [kids];
  for (const kid of list) {
    if (kid == null || kid === false) continue;
    node.append(typeof kid === "string" || typeof kid === "number" ? document.createTextNode(String(kid)) : kid);
  }
  return node;
}

function svgIcon(path, color) {
  return el("svg", { viewBox: "0 0 24 24", width: "18", height: "18", "aria-hidden": "true" }, [
    el("path", { d: path, fill: color || "currentColor" }),
  ]);
}

function gearIcon() {
  return el("svg", {
    class: "gear-icon",
    viewBox: "0 0 24 24",
    width: "22",
    height: "22",
    "aria-hidden": "true",
  }, [
    el("path", {
      fill: "currentColor",
      "fill-rule": "evenodd",
      d: "M10.65 4.62L10.86 1.66L13.14 1.66L13.35 4.62L16.26 5.83L18.5 3.88L20.12 5.5L18.17 7.74L19.38 10.65L22.34 10.86L22.34 13.14L19.38 13.35L18.17 16.26L20.12 18.5L18.5 20.12L16.26 18.17L13.35 19.38L13.14 22.34L10.86 22.34L10.65 19.38L7.74 18.17L5.5 20.12L3.88 18.5L5.83 16.26L4.62 13.35L1.66 13.14L1.66 10.86L4.62 10.65L5.83 7.74L3.88 5.5L5.5 3.88L7.74 5.83Z M12 8.6A3.4 3.4 0 1 0 12 15.4A3.4 3.4 0 1 0 12 8.6Z",
    }),
  ]);
}

function isPortraitViewport() {
  return window.innerHeight > window.innerWidth;
}

function lockLandscape() {
  const orientation = window.screen && window.screen.orientation;
  if (!orientation || typeof orientation.lock !== "function") return;
  try {
    const pending = orientation.lock("landscape");
    if (pending && typeof pending.catch === "function") pending.catch(() => {});
  } catch {
    /* iOS Safari and Home Screen PWAs cannot force rotation. */
  }
}

function rotateOverlayNode() {
  return document.querySelector(".rotate-overlay");
}

function syncRotateOverlay() {
  const overlay = rotateOverlayNode();
  if (!overlay) return;
  const portrait = isPortraitViewport();
  const workoutActive = view === "live" || view === "framing";
  const show = portrait && !portraitDismissed && !workoutActive;
  overlay.classList.toggle("is-on", show);
  overlay.setAttribute("aria-hidden", show ? "false" : "true");
  document.body.classList.toggle("is-portrait", portrait);
  document.body.classList.toggle("is-landscape", !portrait);
}

function dismissPortraitOverlay() {
  portraitDismissed = true;
  try { sessionStorage.setItem(PORTRAIT_DISMISS_KEY, "1"); } catch { /* Session storage can be blocked. */ }
  syncRotateOverlay();
}

function mountRotateOverlay() {
  if (rotateOverlayNode()) return;
  try { portraitDismissed = sessionStorage.getItem(PORTRAIT_DISMISS_KEY) === "1"; } catch { portraitDismissed = false; }
  const icon = el("div", { class: "rotate-icon", "aria-hidden": "true" }, [
    el("div", { class: "rotate-phone" }),
    el("div", { class: "rotate-arrow" }),
  ]);
  const overlay = el("div", {
    class: "rotate-overlay",
    role: "dialog",
    "aria-modal": "true",
    "aria-label": "Rotate Your Phone",
    "aria-hidden": "true",
  }, [
    el("div", { class: "rotate-card" }, [
      el("div", { class: "rotate-brand" }, [
        el("img", { class: "rotate-logo", src: `assets/icon-192.png?v=${VERSION}`, alt: "", width: "88", height: "88" }),
        el("h1", { class: "rotate-wordmark", text: "KB Coach" }),
        el("p", { class: "rotate-kicker", text: "KETTLEBELL COACH" }),
      ]),
      icon,
      el("h2", { class: "rotate-title", text: "Rotate Your Phone" }),
      el("p", { class: "rotate-copy", text: "Turn to landscape to train." }),
      el("p", { class: "rotate-foot", text: "Train on your phone or mirror to Apple TV" }),
      el("button", {
        class: "rotate-continue",
        type: "button",
        onClick: () => {
          audio.unlock();
          lockLandscape();
          dismissPortraitOverlay();
        },
      }, "Continue in portrait anyway"),
    ]),
  ]);
  document.body.append(overlay);
  syncRotateOverlay();
}

function applyChrome() {
  const landscape = window.innerWidth > window.innerHeight + 40;
  const pref = state.settings.tvMode;
  let layout = "phone";
  if (pref === "phone") layout = "phone";
  else if (pref === "tv") layout = landscape ? "tv" : "phone";
  else layout = landscape && window.innerWidth >= 640 ? "tv" : "phone";
  document.body.dataset.layout = layout;
  document.body.dataset.theme = state.settings.theme || "emerald";
  document.body.dataset.view = view;
  document.body.classList.remove("is-scaled");
  root.style.width = "";
  root.style.height = "";
  root.style.transform = "";
  syncRotateOverlay();
}

function persist() {
  state = saveState(state);
}

function showToast(message) {
  let toast = document.querySelector(".toast");
  if (!toast) {
    toast = el("div", { class: "toast", role: "status" });
    document.body.append(toast);
  }
  toast.textContent = message;
  toast.classList.add("is-on");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("is-on"), 3200);
}

function brand() {
  return el("div", { class: "brand" }, [
    el("div", { class: "logo", "aria-hidden": "true" }, [
      el("img", {
        class: "logo-img",
        src: `assets/icon-192.png?v=${VERSION}`,
        alt: "",
        width: "36",
        height: "36",
      }),
    ]),
    el("div", { class: "wordmark" }, [
      el("span", { class: "word-kb", text: "kb" }),
      el("span", { class: "word-coach", text: "coach" }),
      el("span", { class: "ver", text: `v${VERSION}` }),
    ]),
  ]);
}

function settingsCard(title, kids) {
  return el("section", { class: "settings-card" }, [
    title ? el("h3", { text: title }) : null,
    ...(Array.isArray(kids) ? kids : [kids]),
  ]);
}

function settingsButton() {
  return el("button", {
    class: "icon-btn",
    type: "button",
    "aria-label": "Settings",
    onClick: () => {
      audio.unlock();
      if (modalOpen) closeSettings();
      else openSettings();
    },
  }, [gearIcon()]);
}

function leaveLive() {
  cameraEnableToken += 1;
  booting = false;
  audio.stopSpeech();
  stopWorkoutClock();
  releaseCapture();
  stopGuideAnim();
  stopPanelAnim();
  guideOpen = false;
  modalOpen = false;
  liveDemo = null;
  guideDemo = null;
  panelDemo = null;
  session = null;
  view = "home";
  homeStep = "picker";
  releaseScreenAwake();
  render();
}

function tvButton() {
  const on = document.body.dataset.layout === "tv";
  return el("button", {
    class: `tv-btn${on ? " is-on" : ""}`,
    type: "button",
    "data-tv": "1",
    "aria-pressed": on ? "true" : "false",
    onClick: () => {
      audio.unlock();
      state.settings.tvMode = document.body.dataset.layout === "tv" ? "phone" : "tv";
      persist();
      applyChrome();
      render();
    },
  }, [el("span", { class: "dot" }), "TV Mirror Mode"]);
}

function fullScreenTvButton() {
  const on = state.settings.tvMode === "tv";
  return el("button", {
    class: `tv-full${on ? " is-on" : ""}`,
    type: "button",
    "data-tv-lock": "1",
    "aria-pressed": on ? "true" : "false",
    onClick: () => {
      audio.unlock();
      toggleFullScreenTv();
    },
  }, [el("span", { class: "dot" }), "Full-Screen TV"]);
}

function toggleFullScreenTv() {
  const enabling = state.settings.tvMode !== "tv";
  state.settings.tvMode = enabling ? "tv" : "auto";
  persist();
  applyChrome();
  if (enabling) requestDisplayFullscreen();
  else exitDisplayFullscreen();
  if (view === "home" || view === "summary") render();
}

function requestDisplayFullscreen() {
  const node = document.documentElement;
  if (!document.fullscreenEnabled && !document.webkitFullscreenEnabled) return;
  const request = node.requestFullscreen || node.webkitRequestFullscreen;
  if (!request) return;
  try {
    const pending = request.call(node);
    if (pending && typeof pending.catch === "function") pending.catch(() => {});
  } catch {
    /* Home Screen standalone is what removes Safari chrome on iPhone. */
  }
}

function exitDisplayFullscreen() {
  if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
}

let wakeWanted = false;
let wakeTicket = 0;
let wakeSentinel = null;
let wakeVideo = null;

function markWake(mode) {
  document.body.dataset.wake = mode;
}

async function holdScreenAwake() {
  wakeWanted = true;
  const ticket = ++wakeTicket;
  if (navigator.wakeLock && typeof navigator.wakeLock.request === "function") {
    try {
      if (!wakeSentinel) {
        const sentinel = await navigator.wakeLock.request("screen");
        if (!wakeWanted || ticket !== wakeTicket) {
          sentinel.release().catch(() => {});
          return;
        }
        wakeSentinel = sentinel;
        sentinel.addEventListener("release", () => {
          if (wakeSentinel === sentinel) wakeSentinel = null;
          if (wakeWanted && document.visibilityState === "visible") holdScreenAwake();
        });
      }
      if (wakeVideo) wakeVideo.pause();
      markWake("api");
      return;
    } catch {
      /* Older Safari keeps the screen up with a muted looping video instead. */
    }
  }
  if (!wakeWanted || ticket !== wakeTicket) return;
  startWakeVideo();
}

function startWakeVideo() {
  if (!wakeVideo) {
    wakeVideo = document.createElement("video");
    wakeVideo.className = "keep-awake";
    wakeVideo.setAttribute("playsinline", "");
    wakeVideo.muted = true;
    wakeVideo.loop = true;
    wakeVideo.src = "assets/keep-awake.mp4";
    wakeVideo.setAttribute("aria-hidden", "true");
    document.body.append(wakeVideo);
  }
  const pending = wakeVideo.play();
  if (pending && typeof pending.then === "function") {
    pending.then(() => {
      if (wakeWanted && !wakeSentinel) markWake("video");
    }).catch(() => {
      if (!wakeWanted || wakeSentinel) return;
      markWake("hint");
      showToast("If the screen dims while you mirror, turn off Auto-Lock for this workout.");
    });
  } else if (wakeWanted) markWake("video");
}

function releaseScreenAwake() {
  wakeWanted = false;
  wakeTicket += 1;
  if (wakeSentinel) {
    const sentinel = wakeSentinel;
    wakeSentinel = null;
    sentinel.release().catch(() => {});
  }
  if (wakeVideo) wakeVideo.pause();
  markWake("off");
}

function weekChip() {
  const week = programWeek(state.startedOn);
  return el("button", {
    class: "pill week-pill",
    type: "button",
    "aria-label": `Week ${week} progress`,
    onClick: () => {
      audio.unlock();
      progressOpen = true;
      render();
    },
  }, `Week ${week}`);
}

function render() {
  applyChrome();
  if (view !== "live") {
    stopPanelAnim();
    liveDemo = null;
    panelDemo = null;
  }
  if (!guideOpen) guideDemo = null;
  if (view === "home") {
    root.replaceChildren(renderHome());
    const hero = root.querySelector(".preview-hero-video");
    if (hero) {
      hero.muted = true;
      hero.playsInline = true;
      hero.setAttribute("playsinline", "");
      hero.setAttribute("webkit-playsinline", "");
      hero.play().catch(() => {});
    }
  } else if (view === "live") root.replaceChildren(renderLive());
  else if (view === "framing") root.replaceChildren(renderFraming());
  else if (view === "summary") root.replaceChildren(renderSummary());
  if (modalOpen) root.append(renderSettings());
  if (progressOpen) root.append(renderProgressDrawer());
  if (guideOpen) {
    root.append(renderGuide());
    startGuideAnim();
    resumeGuideVideo();
  }
  if (view === "live" && session) paint(session.lastPose || (session.input === "demo" ? demoPose(0, { pattern: current().pattern, exerciseId: current().id, form: session.formMode }) : null));
  barPositions();
}

function currentHomePlan() {
  if (previewKind === "express") return expressPlan(state.modifiers);
  if (previewKind === "practice") return singleExercisePlan(practiceExerciseId || "deadlift", state.modifiers);
  return programPlan(selectedProgram, state.modifiers, selectedDay);
}

function thumbSrc(exerciseId) {
  return videoPosterSrc(exerciseId) || `assets/thumbs/deadlift.webp?v=${VERSION}`;
}

function workoutCards() {
  const nextDay = recommendedFoundationDay(state.stats.daySessions);
  const foundationMinutes = estimateMinutes(dayPlan(nextDay, state.modifiers));
  return [
    { id: "foundation", title: "Foundation", sub: `Foundation · Day ${nextDay}`, meta: `~${foundationMinutes} min · 5 moves`, thumb: "deadlift", programId: "foundation" },
    { id: "express", title: "10-Min Express", sub: "10-Min Express", meta: "10 min · 4 moves", thumb: "squat", programId: "express" },
    { id: "complex", title: "KB Complex", sub: "KB Complex", meta: "20 min · 5-move circuit", thumb: "thruster", programId: "complex" },
    { id: "core", title: "Core Circuit", sub: "Core Circuit", meta: "10 min · 4 moves", thumb: "halo", programId: "core" },
    { id: "arms", title: "Big Arms", sub: "Big Arms", meta: "9 min · 4 moves", thumb: "hornCurl", programId: "arms" },
    { id: "practice", title: "Practice One Exercise", sub: "Practice One Exercise", meta: "21 exercises", thumb: "plank", programId: "practice" },
  ];
}

function orderedWorkoutCards() {
  const cards = workoutCards();
  const next = cards[0];
  return [next, ...cards.filter((card) => card.id !== next.id)];
}

function openPreview(kind) {
  previewKind = kind;
  if (kind === "foundation") {
    selectedProgram = "foundation";
    selectedDay = recommendedFoundationDay(state.stats.daySessions);
  } else if (kind === "express") {
    selectedProgram = "foundation";
  } else if (kind === "practice") {
    homeStep = "practice";
    render();
    return;
  } else {
    selectedProgram = kind;
  }
  homeStep = "preview";
  render();
}

function cameraReadyChip() {
  const ready = state.settings.demo || poseStatus.streamActive || poseStatus.trackerReady;
  return el("div", { class: `camera-ready${ready ? " is-on" : ""}` }, [
    el("span", { class: "camera-ready-dot" }),
    el("span", { text: ready ? "Camera Ready" : "Camera Setup" }),
  ]);
}

function renderWorkoutPicker() {
  const nextDay = recommendedFoundationDay(state.stats.daySessions);
  return el("div", { class: "shell home-shell" }, [
    el("header", { class: "topbar home-top" }, [
      el("p", { class: "home-kicker", text: "Choose a workout" }),
      el("div", { class: "top-actions" }, [weekChip(), settingsButton()]),
    ]),
    el("div", { class: "workout-grid", role: "list" }, orderedWorkoutCards().map((card, index) => {
      const upNext = index === 0;
      const locked = isSoftLocked({ programId: card.programId, stats: state.stats });
      const node = el("button", {
        class: `workout-card${upNext ? " is-up-next" : ""}${locked ? " is-soft-lock" : ""}`,
        type: "button",
        "data-workout": card.id,
        onClick: () => {
          audio.unlock();
          openPreview(card.id);
        },
      }, [
        upNext ? el("span", { class: "up-next-badge", text: "UP NEXT" }) : null,
        el("span", { class: "workout-card-title", text: upNext && card.id === "foundation" ? `Foundation · Day ${nextDay}` : card.title }),
        el("span", { class: "workout-card-meta", text: card.meta }),
        el("img", {
          class: "workout-card-thumb",
          src: thumbSrc(card.thumb),
          alt: "",
          decoding: "async",
        }),
        locked ? el("span", { class: "soft-lock-copy", text: SOFT_LOCK_COPY }) : null,
      ]);
      return node;
    })),
  ]);
}

function previewPlan() {
  if (previewKind === "express") return expressPlan(state.modifiers);
  if (previewKind === "practice") return singleExercisePlan(practiceExerciseId || "deadlift", state.modifiers);
  return programPlan(previewKind === "foundation" ? "foundation" : previewKind, state.modifiers, selectedDay);
}

function renderSessionPreview() {
  const plan = previewPlan();
  const minutes = estimateMinutes(plan);
  const exercises = plan.homeExercises || plan.exercises;
  const foundation = previewKind === "foundation";
  const title = foundation ? "Foundation" : previewKind === "express" ? "10-Min Express" : previewKind === "practice" ? (EXERCISES[practiceExerciseId] && EXERCISES[practiceExerciseId].name) || "Practice" : plan.programName || plan.name;
  const heroId = (exercises[0] && exercises[0].id) || "deadlift";
  return el("div", { class: "shell home-shell" }, [
    el("header", { class: "topbar home-top" }, [
      el("button", {
        class: "back-workouts",
        type: "button",
        onClick: () => {
          homeStep = previewKind === "practice" ? "practice" : "picker";
          render();
        },
      }, "‹ Workouts"),
      foundation ? el("div", { class: "day-switch", role: "tablist", "aria-label": "Foundation day" }, DAYS.map((day) => {
        const suggested = suggestedDayId(state.stats.daySessions);
        const selected = day.id === selectedDay;
        return el("button", {
          class: `day-btn${selected ? " is-selected" : ""}${day.id === suggested ? " is-suggested" : ""}`,
          type: "button",
          "aria-pressed": selected ? "true" : "false",
          onClick: () => {
            selectedDay = day.id;
            render();
          },
        }, [
          el("span", { class: "day-btn-label", text: `Day ${day.id}` }),
          day.id === suggested ? el("span", { class: "day-suggested", text: "Suggested" }) : null,
        ]);
      })) : el("div"),
      el("div", { class: "top-actions" }, [weekChip(), settingsButton()]),
    ]),
    el("div", { class: "preview-layout" }, [
      el("section", { class: "preview-main" }, [
        el("h1", { class: "title", text: title }),
        el("p", { class: "sub", text: plan.amrap ? "20 min · As many clean rounds as you can" : (plan.name || "") }),
        el("ol", { class: "exercises preview-exercises" }, exercises.map((exercise, index) => homeExerciseRow(exercise, index))),
      ]),
      el("aside", { class: "preview-rail" }, [
        el("video", {
          class: "preview-hero-video",
          src: `assets/videos/${heroId}.mp4?v=${VERSION}`,
          poster: thumbSrc(heroId),
          muted: true,
          loop: true,
          playsinline: true,
          "webkit-playsinline": true,
          autoplay: true,
        }),
        el("p", { class: "preview-meta", text: `${exercises.length} exercise${exercises.length === 1 ? "" : "s"} · ~${minutes} min` }),
        cameraReadyChip(),
        el("button", {
          class: "start-btn start-workout-btn",
          type: "button",
          onClick: () => {
            audio.unlock();
            if (previewKind === "express") start("express", false);
            else if (previewKind === "practice") start("single", false, practiceExerciseId);
            else start("program", false);
          },
        }, [svgIcon("M8 5l12 7-12 7z", "#1A1C1E"), "START WORKOUT"]),
      ]),
    ]),
  ]);
}

function renderPracticePicker() {
  return el("div", { class: "shell home-shell" }, [
    el("header", { class: "topbar home-top" }, [
      el("button", {
        class: "back-workouts",
        type: "button",
        onClick: () => {
          homeStep = "picker";
          render();
        },
      }, "‹ Workouts"),
      el("p", { class: "home-kicker", text: "Practice One Exercise" }),
      el("div", { class: "top-actions" }, [weekChip(), settingsButton()]),
    ]),
    el("div", { class: "practice-grid" }, PRACTICE_IDS.map((id) => {
      const exercise = EXERCISES[id];
      const locked = isSoftLocked({ exerciseId: id, stats: state.stats });
      return el("button", {
        class: `practice-card${locked ? " is-soft-lock" : ""}`,
        type: "button",
        "data-exercise": id,
        onClick: () => {
          audio.unlock();
          practiceExerciseId = id;
          previewKind = "practice";
          homeStep = "preview";
          render();
        },
      }, [
        el("span", { class: "workout-card-title", text: exercise.name }),
        el("img", {
          class: "practice-card-thumb",
          src: thumbSrc(id),
          alt: "",
          decoding: "async",
        }),
        locked ? el("span", { class: "soft-lock-copy", text: SOFT_LOCK_COPY }) : null,
      ]);
    })),
  ]);
}

function renderHome() {
  if (homeStep === "practice") return renderPracticePicker();
  if (homeStep === "preview") return renderSessionPreview();
  return renderWorkoutPicker();
}

function renderProgressDrawer() {
  const week = programWeek(state.startedOn);
  const streak = workoutStreak(state.logs);
  const weeks = fourWeekCalendar(state.logs);
  const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return el("div", { class: "progress-modal", onClick: (event) => { if (event.target.classList.contains("progress-modal")) { progressOpen = false; render(); } } }, [
    el("div", { class: "card progress-drawer", role: "dialog", "aria-modal": "true", "aria-label": "Progress" }, [
      el("div", { class: "progress-head" }, [
        el("div", {}, [
          el("p", { class: "kicker", text: `WEEK ${week} · PROGRESS` }),
          el("h2", { class: "title", text: "Your training rhythm" }),
        ]),
        el("button", { class: "ghost-btn", type: "button", onClick: () => { progressOpen = false; render(); } }, "Close"),
      ]),
      el("div", { class: "streak-banner" }, [
        el("b", { text: `${streak}-workout streak` }),
        el("span", { text: "Keep the rhythm going" }),
      ]),
      el("div", { class: "cal-head" }, labels.map((label) => el("span", { text: label }))),
      el("div", { class: "cal-grid" }, weeks.flatMap((row) => row.map((cell) => el("i", {
        class: `cal-dot${cell.done ? " is-done" : ""}${cell.today ? " is-today" : ""}${cell.future ? " is-future" : ""}`,
        title: cell.date,
      })))),
      el("p", { class: "help", text: "Completed workouts light up on the days you trained." }),
      progressionCard(phaseIndex(state.stats.daySessions)),
    ]),
  ]);
}

function menuExercisesClickable() {
  return state.settings.menuExerciseLaunch === true;
}

function homeExerciseRow(exercise, index) {
  const launchable = menuExercisesClickable();
  const row = el("li", {
    class: `ex${index === 0 ? " is-up" : ""}${launchable ? " is-launch" : ""}`,
    role: launchable ? "button" : null,
    tabindex: launchable ? "0" : null,
  }, [
    el("span", { class: "num", text: String(index + 1) }),
    el("div", {}, [
      el("h2", { class: "ex-name", text: exercise.name }),
      el("p", { class: "ex-detail", text: exercise.detail }),
    ]),
    el("span", { class: "dose", text: formatDose(exercise) }),
  ]);
  if (launchable) {
    bindTap(row, () => {
      audio.unlock();
      start("single", false, exercise.id);
    });
  }
  return row;
}

function cameraSetupFacingLabel() {
  return currentFacing() === "user" ? "Front" : "Back (Wide)";
}

function renderCameraSetup() {
  const open = cameraSetupOpen;
  return el("section", { class: `card cam-card${open ? " is-open" : " is-collapsed"}` }, [
    el("button", {
      class: "cam-toggle",
      type: "button",
      "aria-expanded": open ? "true" : "false",
      "aria-controls": "cam-setup-body",
      onClick: (event) => {
        audio.unlock();
        cameraSetupOpen = !cameraSetupOpen;
        const card = event.currentTarget.closest(".cam-card");
        if (!card) {
          render();
          return;
        }
        card.classList.toggle("is-open", cameraSetupOpen);
        card.classList.toggle("is-collapsed", !cameraSetupOpen);
        event.currentTarget.setAttribute("aria-expanded", cameraSetupOpen ? "true" : "false");
        const action = event.currentTarget.querySelector(".cam-toggle-action");
        if (action) action.textContent = cameraSetupOpen ? "Hide" : "Show";
      },
    }, [
      el("span", { class: "cam-toggle-copy" }, [
        el("span", { class: "cam-toggle-label", text: "Camera Setup" }),
        el("span", { class: "cam-toggle-facing", text: cameraSetupFacingLabel() }),
      ]),
      el("span", { class: "cam-toggle-action", text: open ? "Hide" : "Show" }),
      el("span", { class: "cam-chevron", "aria-hidden": "true" }),
    ]),
    el("div", { class: "cam-body", id: "cam-setup-body" }, [
      el("div", { class: "cam-body-inner" }, [
        el("div", { class: "cam-head" }, [
          el("p", { class: "cam-kicker", text: "Framing" }),
          fullScreenTvButton(),
        ]),
        el("p", { class: "tv-hint", text: "Rotate iPhone sideways, then Add to Home Screen once. That hides Safari’s bars when you mirror to Apple TV." }),
        cameraArt(),
        cameraFacingToggle("home"),
        el("p", { class: "cam-hint", text: "Back Wide: stand 4–6 ft away. Head to knees in frame — ankles can sit below the edge." }),
        el("div", { class: "cam-actions" }, [
          el("button", { class: "ghost-btn", type: "button", onClick: () => { audio.unlock(); openFraming(); } }, [svgIcon("M9 7l10 5-10 5V7z"), "Test Camera Framing"]),
        ]),
        el("button", { class: "text-btn", type: "button", onClick: () => { audio.unlock(); start("program", true); } }, "Practice without camera"),
        state.settings.demo ? el("p", { class: "practice-note", text: "Practice mode is on — the camera stays off." }) : null,
      ]),
    ]),
  ]);
}

function cameraArt() {
  return el("div", { class: "cam-visual" }, [
    el("img", { class: "cam-skel", alt: "", src: "assets/demos/deadlift-2.webp" }),
    el("svg", { class: "cam-svg", viewBox: "0 0 640 280", "aria-hidden": "true" }, [
      el("defs", {}, [
        el("linearGradient", { id: "fov", x1: "0", y1: "0", x2: "1", y2: "0" }, [
          el("stop", { offset: "0%", "stop-color": "#46B7FF", "stop-opacity": "0.02" }),
          el("stop", { offset: "100%", "stop-color": "#46B7FF", "stop-opacity": "0.55" }),
        ]),
      ]),
      el("polygon", { points: "230,78 545,28 545,246 230,188", fill: "url(#fov)" }),
      el("rect", { x: "536", y: "86", width: "74", height: "108", rx: "12", fill: "#101820", stroke: "#c5d4e2", "stroke-width": "3" }),
      el("circle", { cx: "573", cy: "112", r: "6", fill: "#46B7FF" }),
      el("line", { x1: "200", y1: "258", x2: "520", y2: "258", stroke: "#46B7FF", "stroke-width": "2" }),
      el("line", { x1: "200", y1: "250", x2: "200", y2: "266", stroke: "#46B7FF", "stroke-width": "2" }),
      el("line", { x1: "520", y1: "250", x2: "520", y2: "266", stroke: "#46B7FF", "stroke-width": "2" }),
    ]),
    el("div", { class: "cam-distance", text: "4–6 ft" }),
    el("div", { class: "cam-tag", text: "BACK WIDE · HEAD TO KNEES · 4–6 FT" }),
  ]);
}

function currentFacing() {
  return (state.settings.cameraFacing || pose.getFacing() || poseStatus.facing) === "user" ? "user" : "environment";
}

function liveVideoMirrored() {
  return state.settings.mirrorLiveVideo !== false;
}

function applyLiveMirror(video, canvas) {
  const mirrored = liveVideoMirrored();
  if (video) {
    video.classList.toggle("is-mirrored", mirrored);
    video.classList.remove("is-rear");
    video.dataset.mirrored = mirrored ? "true" : "false";
  }
  if (canvas) {
    canvas.classList.toggle("is-mirrored", mirrored);
    canvas.dataset.mirrored = mirrored ? "true" : "false";
  }
  return mirrored;
}

function cameraBadgeText() {
  if (currentFacing() !== "environment") return "Front";
  if (poseStatus.streamActive && poseStatus.cameraWide) return "Back · Wide";
  return "Back camera";
}

function cameraFacingToggle(place) {
  const facing = currentFacing();
  const compact = place === "live";
  const wrap = el("div", {
    class: `cam-switch${compact ? " is-compact" : ""}`,
    role: "group",
    "aria-label": "Camera",
    "data-place": place,
  }, [
    el("button", {
      class: `cam-switch-btn${facing === "user" ? " is-on" : ""}`,
      type: "button",
      "data-facing": "user",
      onClick: () => {
        audio.unlock();
        chooseCameraFacing("user");
      },
    }, "Front"),
    el("button", {
      class: `cam-switch-btn${facing === "environment" ? " is-on" : ""}`,
      type: "button",
      "data-facing": "environment",
      onClick: () => {
        audio.unlock();
        chooseCameraFacing("environment");
      },
    }, compact ? "Back" : "Back (Wide)"),
  ]);
  return wrap;
}

function paintCameraChrome() {
  const facing = currentFacing();
  document.querySelectorAll(".cam-switch-btn").forEach((btn) => {
    btn.classList.toggle("is-on", btn.getAttribute("data-facing") === facing);
  });
  const badge = cameraBadgeText();
  if (liveRefs.camBadge) {
    liveRefs.camBadge.textContent = badge;
    liveRefs.camBadge.classList.add("is-hidden");
  }
  applyLiveMirror(liveRefs.video, liveRefs.canvas);
  applyLiveMirror(frameRefs.video, null);
}

function chooseCameraFacing(nextFacing) {
  const next = nextFacing === "user" ? "user" : "environment";
  if (currentFacing() === next && !(view === "live" && session && session.input === "camera" && poseStatus.streamActive && pose.getFacing() !== next)) {
    paintCameraChrome();
    return;
  }
  state.settings.cameraFacing = next;
  persist();
  paintCameraChrome();
  const liveCamera = view === "live" && session && session.input === "camera" && liveRefs.video && (poseStatus.streamActive || session.cameraState === "live" || session.cameraState === "loading");
  const framingCamera = view === "framing" && frameRefs.video && !state.settings.demo;
  if (!liveCamera && !framingCamera) {
    if (view === "home") render();
    else if (view === "live") paint(session && session.lastPose);
    return;
  }
  const pending = pose.setFacing(next);
  pending.then(() => {
    poseStatus = { ...poseStatus, ...pose.getStatus() };
    paintCameraChrome();
    if (view === "live") paint(session && session.lastPose);
  }).catch((error) => {
    if (session) session.cameraError = cameraErrorMessage(error);
    showToast(cameraErrorMessage(error));
    paintCameraChrome();
    if (view === "live") paint(session && session.lastPose);
  });
}

function progressionCard(phase) {
  const left = [18, 42, 66, 90][phase];
  const note = adjustmentNote();
  return el("section", { class: "card prog" }, [
    el("div", { class: "prog-head" }, [el("p", { class: "prog-kicker", text: "Progression" })]),
    el("div", { class: "bar" }, [
      el("div", { class: "bar-fill" }),
      el("div", { class: "bar-knob" }),
    ]),
    el("div", { class: "phases" }, PHASES.map((item, index) => el("div", { class: `phase${index === phase ? " is-now" : ""}` }, [
      el("small", { text: `PHASE ${index + 1}` }),
      el("b", { text: item.name }),
      index === phase ? el("em", { text: "NOW" }) : null,
    ]))),
    note ? el("p", { class: "mod-note", text: note }) : null,
  ]);
}

function adjustmentNote() {
  const { repDelta, timeDelta, restDelta } = state.modifiers;
  if (!repDelta && !timeDelta && !restDelta) return "";
  const parts = [];
  if (repDelta) parts.push(`${repDelta > 0 ? "+" : ""}${repDelta} reps`);
  if (timeDelta) parts.push(`${timeDelta > 0 ? "+" : ""}${timeDelta}s holds`);
  if (restDelta) parts.push(`${restDelta > 0 ? "+" : ""}${restDelta}s rest`);
  return `Next session · ${parts.join(" · ")}`;
}

function current() {
  return session.plan.exercises[session.index];
}

function activeTrackingSide() {
  const exercise = current();
  if (!exercise || !exercise.perSide || exercise.id === "halo") return null;
  return session.block % 2 === 0 ? "left" : "right";
}

function onPoseStatus(status) {
  poseStatus = { ...poseStatus, ...status };
  if (session && session.input === "camera" && session.cameraState !== "blocked") {
    if (status.trackerLoading) session.cameraState = "loading";
    else if (status.trackerError && !status.trackerReady) session.cameraState = "tracker-failed";
    else if (status.streamActive && status.trackerReady) session.cameraState = "live";
  }
  if (view === "live" && session) paint(session.lastPose);
}

function cameraPillState(poseFrame) {
  if (!session) return { id: "off", label: "Camera off", tone: "off" };
  if (session.input === "demo") return { id: "demo", label: "Demo mode", tone: "demo" };
  if (session.cameraState === "blocked" || session.cameraState === "prompt") {
    return { id: "off", label: "Camera off", tone: "off" };
  }
  if (poseStatus.trackerLoading || session.cameraState === "loading") {
    return { id: "loading", label: "Loading tracker…", tone: "load" };
  }
  if (session.cameraState === "tracker-failed" || poseStatus.trackerError) {
    return { id: "off", label: "Tracker failed", tone: "off" };
  }
  if (!poseStatus.streamActive) return { id: "off", label: "Camera off", tone: "off" };
  if (!poseStatus.trackerReady) return { id: "loading", label: "Loading tracker…", tone: "load" };
  const locked = !!(poseFrame && poseFrame.bodyLocked && poseFrame.inFrame && poseFrame.landmarks);
  if (locked) return { id: "locked", label: "Body locked", tone: "good" };
  return { id: "seek", label: "Camera live · Step into view", tone: "seek" };
}

function markLockOn(poseFrame) {
  if (!session || session.input !== "camera") return;
  const locked = !!(poseFrame && poseFrame.bodyLocked && poseFrame.inFrame && poseFrame.landmarks);
  if (locked && !session.wasLocked) {
    session.lockConfirmUntil = performance.now() + 2200;
    session.lockPulse = true;
    clearTimeout(lockPulseTimer);
    lockPulseTimer = setTimeout(() => {
      if (session) session.lockPulse = false;
      if (liveRefs.stage) liveRefs.stage.classList.remove("is-lock-pulse");
    }, 1600);
  }
  if (!locked) session.lockConfirmUntil = 0;
  session.wasLocked = locked;
}

async function enableCamera() {
  if (!session || !liveRefs.video) return;
  const token = ++cameraEnableToken;
  session.input = "camera";
  session.cameraState = "starting";
  session.cameraError = "";
  paint(session.lastPose);
  try {
    await pose.startCamera(liveRefs.video, state.settings.cameraFacing || "environment");
    if (token !== cameraEnableToken || !session || session.input !== "camera") return;
    session.cameraState = poseStatus.trackerReady ? "live" : "loading";
    session.cameraError = "";
    if (session.phase === "calibrate" && session.promptedFor !== "calibrate") {
      session.promptedFor = "calibrate";
    }
    if (poseStatus.trackerReady) startVoiceListen();
  } catch (error) {
    if (token !== cameraEnableToken || !session || session.input !== "camera") return;
    const status = pose.getStatus();
    if (status.streamActive) {
      session.input = "camera";
      session.cameraState = "tracker-failed";
      session.cameraError = cameraErrorMessage(error);
    } else {
      pose.stop();
      session.input = "camera";
      session.cameraState = "blocked";
      session.cameraError = cameraErrorMessage(error);
    }
  }
  if (token !== cameraEnableToken || !session || session.input !== "camera") return;
  paint(session.lastPose);
}

async function retryTracker() {
  if (!session || session.input !== "camera" || !liveRefs.video) return;
  const token = ++cameraEnableToken;
  session.cameraState = "loading";
  session.cameraError = "";
  poseStatus = { ...poseStatus, trackerLoading: true, trackerError: "" };
  paint(session.lastPose);
  try {
    if (poseStatus.streamActive) await pose.retryTracker();
    else await pose.startCamera(liveRefs.video, state.settings.cameraFacing || "environment");
    if (token !== cameraEnableToken || !session || session.input !== "camera") return;
    session.cameraState = poseStatus.trackerReady ? "live" : "loading";
    session.cameraError = "";
    if (poseStatus.trackerReady) startVoiceListen();
  } catch (error) {
    if (token !== cameraEnableToken || !session || session.input !== "camera") return;
    const status = pose.getStatus();
    session.cameraState = status.streamActive ? "tracker-failed" : "blocked";
    session.cameraError = cameraErrorMessage(error);
  }
  if (token !== cameraEnableToken || !session || session.input !== "camera") return;
  paint(session.lastPose);
}

async function start(kind, forceDemo, exerciseId) {
  if (booting) return;
  booting = true;
  audio.unlock();
  holdScreenAwake();
  pose.stop();
  const plan = kind === "express"
    ? expressPlan(state.modifiers)
    : kind === "single"
      ? singleExercisePlan(exerciseId, state.modifiers)
      : programPlan(selectedProgram, state.modifiers, selectedDay);
  session = {
    plan,
    express: kind === "express",
    single: kind === "single",
    amrap: !!plan.amrap,
    amrapLeft: plan.amrap ? (plan.durationSec || 1200) * 1000 : 0,
    roundsCompleted: 0,
    circuitRound: 1,
    guideContinue: false,
    guideAutoOpened: false,
    guideSeenFor: "",
    afterGuide: false,
    index: 0,
    block: 0,
    phase: forceDemo ? "gate" : "calibrate",
    calib: forceDemo ? { step: "ready", frames: [], holdSince: null, baseline: null, progress: 1 } : stanceCalibration(cameraAngleForExercise(plan.exercises[0])),
    calibDone: !!forceDemo,
    calibMemory: forceDemo ? { side: true, front: true } : createCalibMemory(),
    calibSuccessAt: 0,
    calibReveal: emptyCalibReveal(),
    calibLookSince: 0,
    calibSnap: createCalibSnapState(),
    restLeft: 0,
    workLeft: 0,
    celebrateLeft: 0,
    counter: createRepCounter(plan.exercises[0].pattern, plan.exercises[0].id),
    pausedManual: false,
    frame: { paused: false, awaySince: null, backSince: null },
    hand: { since: null, fired: false, progress: 0, coolUntil: 0 },
    frozen: false,
    formMode: "good",
    tone: "good",
    badFrames: 0,
    goodFrames: 3,
    faultTracker: createFaultTracker(),
    primary: null,
    tempoCue: null,
    tempoCueAt: 0,
    checks: null,
    momentum: "warm",
    promptedFor: "",
    lastFrame: 0,
    elapsed: 0,
    totalReps: 0,
    totalClean: 0,
    swingsClean: 0,
    bestStreak: 0,
    liveStreak: 0,
    perfectSets: 0,
    setsCompleted: 0,
    samples: 0,
    goodSamples: 0,
    setReps: 0,
    setClean: 0,
    banterPlayed: false,
    guideOpen: false,
    id: newId(),
    saved: false,
    input: forceDemo ? "demo" : "camera",
    lastPose: null,
    cameraState: forceDemo ? "demo" : "prompt",
    cameraError: "",
    wasLocked: false,
    lockConfirmUntil: 0,
    lockPulse: false,
    peekGuide: false,
    lastRepQuality: null,
    formLog: emptyFormLog(),
    sideSwitchAt: 0,
    demoReadyFor: "",
    visitedBlocks: [],
    advancing: false,
  };
  summary = null;
  view = "live";
  render();
  audio.beginWorkout();
  audio.setExercise(current().id);
  startWorkoutClock();
  pose.setOptions({ pattern: current().pattern, exerciseId: current().id, form: "good", out: false, hand: false, speed: 0.9, frozen: false, pin: null, calibration: null, calm: true, activeSide: activeTrackingSide() });
  try {
    if (session.input === "demo") {
      pose.startDemo();
      startVoiceListen();
      maybeAutoOpenGuide();
    } else {
      // Keep Web Speech off until the camera tracker is ready so iOS mic capture cannot stall WASM.
      await enableCamera();
    }
  } finally {
    booting = false;
  }
}

function audioModeLabel(mode = state.settings.audioMode) {
  if (mode === "chimes") return "Beeps Only";
  if (mode === "muted") return "Muted";
  if (mode === "short") return "Ara + Beeps";
  return "Ara + Beeps";
}

function cycleAudioMode() {
  const order = ["full", "chimes", "muted"];
  const currentMode = order.includes(state.settings.audioMode) ? state.settings.audioMode : "full";
  const next = order[(order.indexOf(currentMode) + 1) % order.length];
  state.settings.audioMode = next;
  audio.setMode(next);
  persist();
  return next;
}

function emptyCalibReveal() {
  return { upperAt: 0, lowerAt: 0, holdAt: 0, moveAt: 0, shownUpper: false, shownLower: false, shownHold: false, shownMove: false, donePeak: 0 };
}

function stanceCalibration(angle) {
  const calib = createCalibration(angle);
  calib.step = "stance";
  calib.progress = 0;
  return calib;
}

function beginReady() {
  if (session && session.input === "camera" && needsAngleCalibration(session.calibMemory, coachingCameraAngle())) {
    beginAngleCalibration(coachingCameraAngle());
    paint(session.lastPose);
    return;
  }
  session.phase = "ready";
  session.promptedFor = "";
  playReadyPrompt();
  session.promptedFor = `ready-${session.index}-${session.block}`;
  maybeAutoOpenGuide();
}

function playReadyPrompt() {
  const exercise = current();
  const key = currentGuideKey();
  const guideComing = !!(key && session.guideSeenFor !== key);
  const clipId = guideComing ? "" : leftHandReadyClipId(exercise && exercise.id, session.block, { afterGuide: !!session.afterGuide });
  session.afterGuide = false;
  if (clipId) audio.cue("ready-hand", { clipId });
  else if (!guideComing) audio.cue("prompt");
}

function beginSet() {
  const exercise = current();
  session.phase = "work";
  session.workLeft = exercise.timed ? exercise.seconds * 1000 : 0;
  session.samples = 0;
  session.goodSamples = 0;
  session.setReps = 0;
  session.setClean = 0;
    session.badFrames = 0;
    session.goodFrames = 3;
    session.tone = "good";
    session.primary = null;
    if (session.faultTracker) session.faultTracker.reset();
    if (typeof pose.resetTracking === "function") pose.resetTracking();
  session.momentum = "warm";
  session.encouragedFor = "";
  session.encouragedHalf = false;
  session.encouragedFinal = false;
  session.counter.reset();
  session.tempoCue = null;
  session.tempoCueAt = 0;
  audio.flushForTransition(exercise.id);
  pose.setOptions({ pattern: exercise.pattern, exerciseId: exercise.id, form: session.formMode, frozen: session.frozen, activeSide: activeTrackingSide() });
}

function rememberTempoVerdict(result, now = performance.now()) {
  const verdict = result && (result.tempo === "good" || result.tempo === "too_fast" || result.tempo === "too_slow") ? result.tempo : null;
  if (!result || !result.tempoCue || verdict === "good" || !verdict) {
    session.tempoCue = null;
    session.tempoCueAt = 0;
    return verdict;
  }
  session.tempoCue = verdict;
  session.tempoCueAt = now;
  return verdict;
}

function liveTempoVerdict(now = performance.now()) {
  if (!session || !session.tempoCue) return null;
  if (session.tempoCueAt && now - session.tempoCueAt > TEMPO_CUE_TTL_MS) {
    session.tempoCue = null;
    session.tempoCueAt = 0;
    return null;
  }
  return session.tempoCue;
}

function maybeBanter() {
  if (session.banterPlayed || state.settings.audioMode !== "full") return;
  if (Math.random() < 0.34) {
    session.banterPlayed = true;
    audio.cue("banter", { exerciseId: current() && current().id });
  }
}

function enterCelebrate() {
  const exercise = current();
  if (session.setReps > 0 && session.setClean === session.setReps) session.perfectSets += 1;
  session.setsCompleted = (session.setsCompleted || 0) + 1;
  audio.flushForTransition(exercise && exercise.id);
  audio.cue("set-end");
  session.phase = "celebrate";
  session.celebrateLeft = 650;
  session.advancing = false;
}

function skipCurrentExercise() {
  if (!session || session.advancing) return;
  if (session.phase !== "work" && session.phase !== "ready" && session.phase !== "rest") return;
  const exercise = current();
  if (!exercise) return;
  session.advancing = true;
  const nextCursor = skipWorkoutExercise({
    plan: session.plan,
    index: session.index,
    block: session.block,
    phase: "work",
    roundsCompleted: session.roundsCompleted || 0,
    finished: false,
    visited: session.visitedBlocks || [],
  });
  session.visitedBlocks = nextCursor.visited;
  audio.flushForTransition(exercise.id);
  if (nextCursor.ignored) {
    session.advancing = false;
    return;
  }
  if (nextCursor.phase === "finish") {
    session.phase = "finish";
    session.promptedFor = "";
    session.advancing = false;
    paint(session.lastPose);
    return;
  }
  const exerciseChanged = nextCursor.index !== session.index;
  session.index = nextCursor.index;
  session.block = nextCursor.block;
  session.roundsCompleted = nextCursor.roundsCompleted || 0;
  session.counter.reset();
  if (exerciseChanged) {
    const next = current();
    session.counter = createRepCounter(next.pattern, next.id);
    pose.setOptions({ pattern: next.pattern, exerciseId: next.id, form: session.formMode, activeSide: activeTrackingSide() });
    audio.setExercise(next.id);
  }
  session.phase = nextCursor.sideSwitch ? "ready" : "rest";
  if (session.phase === "rest") {
    const upcoming = current();
    session.restLeft = Math.max(exercise.rest, upcoming && upcoming.rest ? upcoming.rest : exercise.rest) * 1000;
    audio.cue("rest");
  }
  session.advancing = false;
  paint(session.lastPose);
}

function advanceAfterSet() {
  if (!session || session.advancing) return;
  session.advancing = true;
  const exercise = current();
  if (!exercise) {
    session.advancing = false;
    return;
  }
  const nextCursor = advanceWorkoutCursor({
    plan: session.plan,
    index: session.index,
    block: session.block,
    phase: session.phase,
    roundsCompleted: session.roundsCompleted || 0,
    finished: false,
    visited: session.visitedBlocks || [],
  }, { amrapExpired: !!(session.amrap && session.amrapLeft <= 0) });
  session.visitedBlocks = nextCursor.visited;
  if (nextCursor.ignored) {
    session.advancing = false;
    return;
  }
  audio.flushForTransition(exercise.id);
  if (nextCursor.phase === "finish") {
    session.phase = "finish";
    session.promptedFor = "";
    audio.cue("prompt");
    session.advancing = false;
    return;
  }
  const exerciseChanged = nextCursor.index !== session.index;
  session.index = nextCursor.index;
  session.block = nextCursor.block;
  session.roundsCompleted = nextCursor.roundsCompleted || 0;
  session.counter.reset();
  if (exerciseChanged) {
    const next = current();
    session.counter = createRepCounter(next.pattern, next.id);
    pose.setOptions({ pattern: next.pattern, exerciseId: next.id, form: session.formMode, activeSide: activeTrackingSide() });
    audio.setExercise(next.id);
  } else {
    pose.setOptions({ pattern: exercise.pattern, exerciseId: exercise.id, activeSide: activeTrackingSide() });
  }
  if (nextCursor.sideSwitch) {
    session.phase = "ready";
    session.promptedFor = "";
    session.sideSwitchAt = performance.now();
    audio.cue("side-switch", { clipId: sideSwitchClipId(exercise.id), exerciseId: exercise.id });
    session.promptedFor = `side-${session.index}-${session.block}`;
    session.advancing = false;
    return;
  }
  session.phase = "rest";
  const upcoming = current();
  session.restLeft = exerciseChanged
    ? Math.max(exercise.rest, upcoming && upcoming.rest ? upcoming.rest : exercise.rest) * 1000
    : exercise.rest * 1000;
  if (session.amrap) session.restLeft = Math.max(6, exercise.rest || 8) * 1000;
  audio.cue("rest");
  maybeBanter();
  session.advancing = false;
}

function onCounted(result) {
  const exercise = current();
  session.totalReps += 1;
  session.setReps += 1;
  if (result.clean) {
    session.totalClean += 1;
    session.setClean += 1;
    session.liveStreak += 1;
    if (exercise.id === "swing") session.swingsClean += 1;
  } else {
    session.liveStreak = 0;
  }
  session.bestStreak = Math.max(session.bestStreak, session.liveStreak);
  session.lastRepQuality = repQualityTone(result);
  noteFormRep(session.formLog, exercise, result.clean);
  const shown = Math.min(exercise.reps, displayRep(result));
  const finishing = !exercise.timed && shown >= Math.max(1, exercise.reps - 1);
  audio.cue("rep", { rep: shown, exerciseId: exercise.id, clean: result.clean, finishing });
  const verdict = rememberTempoVerdict(result);
  if ((verdict === "too_fast" || verdict === "too_slow") && result.tempoCue && !session.primary) {
    audio.cue("tempo", { tempo: verdict, exerciseId: exercise.id });
  }
  const phase = momentumPhase(shown, exercise.reps);
  session.momentum = phase.id;
  const moment = encouragementMoment(shown, exercise.reps);
  if (moment && session.encouragedFor !== `${exercise.id}:${session.block}:${moment}`) {
    session.encouragedFor = `${exercise.id}:${session.block}:${moment}`;
    audio.cue("phase", { phase: moment, tempoCue: liveTempoVerdict() });
  }
  if (!exercise.timed && result.reps >= exercise.reps) enterCelebrate();
}

function cleanPercent() {
  if (session.totalReps > 0) return Math.round((100 * session.totalClean) / session.totalReps);
  if (session.samples > 0) return Math.round((100 * session.goodSamples) / session.samples);
  return 100;
}

function completeWorkout() {
  if (!session || session.saved) return;
  session.saved = true;
  session.phase = "done";
  if (guideOpen) closeGuide();
  stopVoiceListen();
  stopPanelAnim();
  const cleanPct = cleanPercent();
  const recap = buildFormRecap({ cleanPct, formLog: session.formLog });
  const loadLb = bellWeightLb(state.settings);
  const before = state.stats;
  const prs = collectPRs(before, {
    bestStreak: session.bestStreak,
    totalReps: session.totalReps,
    cleanPct,
    swingsClean: session.swingsClean,
  });
  const log = {
    id: session.id,
    date: localISODate(),
    weekKey: weekKey(new Date()),
    program: session.express ? "10-Min Express" : (session.plan.programId === "foundation" || !session.plan.programId ? `Day ${session.plan.id}` : session.plan.programName || session.plan.name),
    programId: session.plan.programId || (session.express ? "express" : "foundation"),
    programName: session.plan.programName || session.plan.name,
    roundsCompleted: session.amrap ? session.roundsCompleted : (session.plan.circuit ? (session.plan.rounds || 3) : undefined),
    express: !!session.express,
    duration: Math.max(1, Math.round(session.elapsed / 1000)),
    totalReps: session.totalReps,
    totalClean: session.totalClean,
    cleanPct,
    difficulty: null,
    prs,
    weeklyCount: countWeek(state.logs) + 1,
    swingsClean: session.swingsClean,
    bestStreak: session.bestStreak,
    formScore: recap.formScore,
    cleanestExercise: recap.cleanestExercise,
    topFormLeak: recap.topFormLeak,
    exerciseSummary: recap.exerciseSummary,
    exerciseCount: (session.plan.homeExercises || session.plan.exercises || []).length,
    exercisesCompleted: (session.plan.homeExercises || session.plan.exercises || []).length,
    setsCompleted: session.setsCompleted || 0,
    recapExercises: recapExerciseRows(session),
    faultCounts: recap.faultCounts,
    bellWeightLb: loadLb,
  };
  state.stats = applySessionToStats(state.stats, {
    express: !!session.express,
    programId: session.plan.programId || "foundation",
    totalClean: session.totalClean,
    swingsClean: session.swingsClean,
    bestStreak: session.bestStreak,
    totalReps: session.totalReps,
    cleanPct,
    perfectSets: session.perfectSets,
  });
  state.logs.push(log);
  const goal = state.settings.sessionsPerWeek;
  const rhythmWeeks = consecutiveRhythm(state.logs, goal);
  const weekMet = countWeek(state.logs) >= goal;
  const unlocked = evaluateMilestones(state, { rhythmWeeks, weekMet });
  state.milestones = unlocked.milestones;
  state.unlockedThemes = unlocked.unlockedThemes;
  persist();
  summary = { ...log, newMilestones: unlocked.newly, sync: { status: "idle" }, rhythmWeeks };
  view = "summary";
  releaseScreenAwake();
  try {
    render();
  } catch (error) {
    window.__kbErrors.push(String(error && error.message ? error.message : error));
  }
  pose.stop();
  try {
    audio.cue("workout-end");
    for (const milestone of unlocked.newly) audio.cue("milestone", { milestone: milestone.id });
  } catch {
    /* A missing voice should not block the summary. */
  }
}

function chooseDifficulty(choice) {
  if (!summary || summary.difficulty) return;
  summary.difficulty = choice;
  state.modifiers = applyDifficulty(state.modifiers, choice);
  const log = state.logs.find((item) => item.id === summary.id);
  if (log) log.difficulty = choice;
  persist();
  render();
  pushSummary();
}

function autoSyncEnabled() {
  return state.settings.autoSync !== false;
}

function autoSyncHelpText() {
  return autoSyncEnabled()
    ? "On by default. Finished workouts sync to GitHub automatically when a token is saved."
    : "Auto-sync is off. Finished workouts stay on this device until you tap Sync Now.";
}

async function pushSummary({ manual = false } = {}) {
  if (!summary) return;
  const creds = loadGithub();
  if (!parseRepo(creds.repo) || !parseToken(creds.token)) {
    summary.sync = { status: "off" };
    render();
    return;
  }
  if (!manual && !autoSyncEnabled()) {
    summary.sync = { status: "paused" };
    render();
    return;
  }
  summary.sync = { status: "syncing" };
  render();
  const result = await syncWorkout(buildEntry(summary), creds);
  if (!summary) return;
  summary.sync = result.ok ? { status: "synced" } : { status: "error", error: result.error };
  const log = state.logs.find((item) => item.id === summary.id);
  if (log) log.sync = summary.sync.status;
  persist();
  render();
}

function githubCredsFromForm(repoValue, tokenValue) {
  const saved = loadGithub();
  return {
    repo: parseRepo(repoValue) || parseRepo(saved.repo) || "",
    token: parseToken(tokenValue) || parseToken(saved.token) || "",
  };
}

function unsyncedLogs() {
  return state.logs.filter((log) => log && log.sync !== "synced");
}

function syncedCountLabel(count) {
  return `Synced ${count} workout${count === 1 ? "" : "s"}.`;
}

async function backfillLocalWorkouts(creds, { resyncAll = false } = {}) {
  if (!state.logs.length) return { ok: true, empty: true, count: 0, unchanged: true };
  const pending = unsyncedLogs();
  const logs = pending.length && !resyncAll ? pending : state.logs;
  const result = await syncWorkouts(logs.map((log) => buildEntry(log)), creds);
  if (result.ok) {
    for (const log of logs) log.sync = "synced";
    persist();
  }
  return { ...result, empty: false, count: logs.length };
}

function currentCalibAngle() {
  return coachingCameraAngle();
}

function markCurrentAngleCalibrated() {
  if (!session) return;
  session.calibMemory = rememberAngleCalibration(session.calibMemory, currentCalibAngle());
}

function beginAngleCalibration(angle = currentCalibAngle()) {
  if (!session) return;
  session.phase = "calibrate";
  session.calibDone = false;
  session.calib = stanceCalibration(angle);
  session.calibSuccessAt = 0;
  session.calibReveal = emptyCalibReveal();
  session.calibPreview = false;
  session.calibLookSince = 0;
  session.calibSnap = createCalibSnapState();
  session.promptedFor = "calibrate";
}

function skipCalibration() {
  if (!session) return;
  session.calib = { ...(session.calib || createCalibration(currentCalibAngle())), step: "ready", progress: 1, justLocked: [] };
  session.calibDone = true;
  session.calibSuccessAt = 0;
  markCurrentAngleCalibrated();
  pose.setOptions({ calibration: session.calib.baseline || null });
  session.phase = session.guideSeenFor ? "ready" : "gate";
  session.promptedFor = session.phase;
  maybeAutoOpenGuide();
}

function finishCalibrationReady() {
  if (!session || !session.calib) return;
  if (session.calibSuccessTimer) {
    clearTimeout(session.calibSuccessTimer);
    session.calibSuccessTimer = 0;
  }
  session.calibPreview = false;
  session.frozen = false;
  session.calibDone = true;
  session.calibSuccessAt = 0;
  markCurrentAngleCalibrated();
  pose.setOptions({ calibration: session.calib.baseline || null });
  session.phase = session.guideSeenFor ? "ready" : "gate";
  session.promptedFor = session.phase;
  maybeAutoOpenGuide();
}

function tutorialClipPlan() {
  const spec = currentTutorial();
  const key = spec.exerciseId || (current() && current().id) || "deadlift";
  const clipId = howtoClipId(key);
  const clip = audio.clipById(clipId);
  return {
    id: clipId,
    text: (clip && clip.text) || (spec.steps && spec.steps.join(" ")) || spec.watch,
  };
}

function tutorialSequence() {
  const plan = tutorialClipPlan();
  return [{ id: plan.id, text: plan.text }];
}

function speakTutorial() {
  if (state.settings.audioMode === "chimes" || state.settings.audioMode === "muted") return;
  const plan = tutorialClipPlan();
  const clip = audio.clipById(plan.id);
  if (clip) audio.playClip(clip, { preempt: true, kind: "howto" });
  else audio.speakText(plan.text, { preempt: true, kind: "howto" });
}

function speakHelp() {
  if (!session) return;
  if (state.settings.audioMode === "chimes" || state.settings.audioMode === "muted") {
    audio.chime("prompt");
    return;
  }
  speakTutorial();
}

function currentGuideKey() {
  if (!session) return "";
  return current().id;
}

function cameraReadyForGuide() {
  if (!session) return false;
  if (session.input === "demo") return true;
  if (session.phase === "calibrate") return false;
  return session.cameraState === "live" || session.cameraState === "demo" || poseStatus.trackerReady;
}

function maybeAutoOpenGuide() {
  if (!session || view !== "live" || guideOpen) return;
  if (!cameraReadyForGuide()) return;
  const key = currentGuideKey();
  if (!key || session.guideSeenFor === key) return;
  presentHowTo();
}

function presentHowTo() {
  if (!session || view !== "live") return;
  if (session.guideAutoOpened && guideOpen) return;
  session.guideAutoOpened = true;
  session.guideSeenFor = currentGuideKey();
  if (session.calib && session.calib.step !== "ready") {
    session.calib = { step: "ready", frames: [], holdSince: null, baseline: session.calib.baseline || null, progress: 1 };
  }
  if (session.phase === "calibrate") session.phase = "gate";
  else if (session.phase !== "ready" && session.phase !== "rest") session.phase = "ready";
  openGuide({ startAfter: true, speak: true });
}

function continueAfterGuide() {
  if (!session) return;
  session.afterGuide = true;
  beginSet();
}

function onHand() {
  if (!session) return;
  if (guideOpen) {
    closeGuide();
    return;
  }
  if (session.pausedManual) {
    session.pausedManual = false;
    paint(session.lastPose);
    return;
  }
  if (session.phase === "calibrate") {
    if (session.calib && session.calib.step === "stance") {
      session.calib = createCalibration(session.calib.angle || currentCalibAngle());
      session.calibReveal = emptyCalibReveal();
      paint(session.lastPose);
    }
    return;
  }
  if (session.phase === "gate") {
    presentHowTo();
  } else if (session.phase === "ready") {
    beginSet();
  } else if (session.phase === "rest") {
    session.phase = "ready";
    if (session.guideSeenFor !== currentGuideKey()) maybeAutoOpenGuide();
    else beginSet();
  } else if (session.phase === "finish") completeWorkout();
}

function gateOpen() {
  if (!session) return false;
  if (session.pausedManual || guideOpen) {
    if (session.phase === "calibrate") return session.calib && session.calib.step === "stance";
    return true;
  }
  if (session.phase === "work" || session.phase === "celebrate") return false;
  if (session.phase === "calibrate") return session.calib && session.calib.step === "stance";
  return session.phase === "gate" || session.phase === "ready" || session.phase === "rest" || session.phase === "finish";
}

function handPromptActive() {
  if (!session) return false;
  if ((session.phase === "work" || session.phase === "celebrate") && !session.pausedManual && !guideOpen) return false;
  return gateOpen();
}

function handProgress() {
  return session && session.hand && Number.isFinite(session.hand.progress) ? session.hand.progress : 0;
}

function held() {
  return session.pausedManual || session.frame.paused || session.frozen || session.guideOpen || guideOpen;
}

function syncForm(poseFrame, now = performance.now()) {
  const exercise = current();
  const snap = session.counter.snapshot();
  const assessed = assessForm(poseFrame, exercise.pattern, { phase: snap.phase, reachedDepth: snap.reachedDepth, exerciseId: exercise.id, calibration: session.calib && session.calib.baseline });
  session.checks = assessed;
  if (session.frozen) {
    session.primary = assessed.primary;
    session.tone = assessed.primary ? "bad" : "good";
    return;
  }
  if (session.phase !== "work" && session.phase !== "celebrate") {
    session.primary = null;
    session.tone = "good";
    if (session.faultTracker) session.faultTracker.reset();
    return;
  }
  if (!session.faultTracker) session.faultTracker = createFaultTracker();
  const tracked = session.faultTracker.update(assessed.primary, now);
  session.badFrames = tracked.badFrames;
  session.tone = tracked.tone;
  session.primary = tracked.primary;
  if (tracked.fired) {
    noteFormFault(session.formLog, exercise, session.primary);
    audio.cue("fault", { fault: session.primary, exerciseId: exercise.id });
  }
}

function onFrame(poseFrame, now) {
  if (view === "framing") {
    paintFraming(poseFrame);
    return;
  }
  if (!session || view !== "live") return;
  if (session.calibPreview) {
    paint(session.lastPose);
    return;
  }
  session.lastPose = poseFrame;
  if (!session.frozen) {
    const dt = session.lastFrame ? Math.min(80, now - session.lastFrame) : 0;
    session.lastFrame = now;
    void dt;
    const snap = session.counter && typeof session.counter.snapshot === "function" ? session.counter.snapshot() : null;
    if (session.phase === "calibrate") session.frame = { paused: false, awaySince: null, backSince: null };
    else session.frame = framePause(session.frame, poseFrame.inFrame, now, frameAwayMs(session.phase, snap && snap.phase));
    if (session.calibDone && session.phase === "calibrate") {
      session.phase = session.guideSeenFor ? "ready" : "gate";
    }
    if (session.input === "camera" && session.phase === "calibrate" && !session.calibDone) {
      session.calib = updateCalibration(session.calib, { ...poseFrame, cameraAngle: (session.calib && session.calib.angle) || coachingCameraAngle() }, now);
      if (session.calib.baseline) pose.setOptions({ calibration: session.calib.baseline });
      if (session.calib.step === "ready") {
        if (!session.calibSuccessAt) {
          session.calibSuccessAt = now;
          audio.chime("complete");
          if (session.calibSuccessTimer) clearTimeout(session.calibSuccessTimer);
          session.calibSuccessTimer = setTimeout(() => {
            if (session && session.phase === "calibrate" && session.calib && session.calib.step === "ready" && !session.calibDone) {
              finishCalibrationReady();
              paint(session.lastPose);
            }
          }, CALIB_SUCCESS_MS);
        } else if (now - session.calibSuccessAt >= CALIB_SUCCESS_MS) {
          finishCalibrationReady();
        }
      }
    }
    const prompt = handPromptActive();
    pose.setOptions({
      handPrompt: prompt,
      cameraAngle: coachingCameraAngle(),
      view: coachingCameraAngle(),
    });
    const lockedPose = {
      ...poseFrame,
      bodyLocked: session.input === "demo" ? !!poseFrame.inFrame : !!(poseFrame.bodyLocked && poseFrame.inFrame),
      calibration: session.calib && session.calib.baseline,
      handPrompt: prompt,
      handRaised: prompt ? poseFrame.handRaised : false,
    };
    if (prompt && !session.frame.paused) {
      session.hand = handHold(session.hand, lockedPose, now, 750, 1500);
      if (session.hand.justFired) {
        const coolUntil = session.hand.coolUntil;
        session.hand = { since: null, fired: false, progress: 1, coolUntil };
        pose.setOptions({ hand: false });
        audio.chime("complete");
        onHand();
      }
    } else if (!poseFrame.handRaised) {
      session.hand = { since: null, fired: false, progress: 0, coolUntil: session.hand && session.hand.coolUntil };
    }
    const paused = session.pausedManual || session.frame.paused || session.guideOpen || guideOpen;
    if (paused && session.counter && typeof session.counter.hold === "function") session.counter.hold();
    if (!paused && session.phase === "work") {
        syncForm(poseFrame, now);
        session.samples += 1;
        if (!session.primary) session.goodSamples += 1;
        if (current().timed) {
          const timedResult = session.counter.update({ ...poseFrame, calibration: session.calib && session.calib.baseline }, now);
          if (timedResult.counted) {
            const verdict = rememberTempoVerdict(timedResult, now);
            if ((verdict === "too_fast" || verdict === "too_slow") && timedResult.tempoCue && !session.primary) {
              audio.cue("tempo", { tempo: verdict, exerciseId: current().id });
            }
          }
        } else {
          const result = session.counter.update({ ...poseFrame, calibration: session.calib && session.calib.baseline }, now);
          if (result.counted) onCounted(result);
        }
    }
    if (session.phase === "gate" && session.promptedFor !== "gate") {
      session.promptedFor = "gate";
    }
  } else {
    syncForm(poseFrame, now);
  }
  markLockOn(poseFrame);
  safePaint(poseFrame);
}

function startWorkoutClock() {
  if (workoutClock) return;
  const tick = (now) => {
    workoutClock = requestAnimationFrame(tick);
    tickSessionClock(now);
  };
  workoutClock = requestAnimationFrame(tick);
}

function stopWorkoutClock() {
  if (workoutClock) cancelAnimationFrame(workoutClock);
  workoutClock = 0;
}

function tickSessionClock(now) {
  if (!session || view !== "live") return;
  const dt = session.lastClock ? Math.min(250, now - session.lastClock) : 0;
  session.lastClock = now;
  if (!dt || session.frozen || session.pausedManual) return;
  if (session.guideOpen || guideOpen) return;
  const holdWork = session.frame && session.frame.paused && session.phase !== "rest" && session.phase !== "celebrate";
  if (holdWork) return;
  if (session.phase === "calibrate" || session.phase === "gate" || session.phase === "ready" || session.phase === "finish" || session.phase === "done") {
    safePaint(session.lastPose);
    return;
  }
  session.elapsed += dt;
  if (session.amrap && session.phase !== "calibrate" && session.phase !== "gate") {
    session.amrapLeft -= dt;
    if (session.amrapLeft <= 0 && session.phase !== "finish" && session.phase !== "done") {
      session.amrapLeft = 0;
      session.phase = "finish";
      session.promptedFor = "";
      audio.cue("prompt");
    }
  }
  if (session.phase === "rest") {
    session.restLeft -= dt;
    if (session.restLeft <= 0) beginReady();
  } else if (session.phase === "celebrate") {
    session.celebrateLeft -= dt;
    if (session.celebrateLeft <= 0 && !session.advancing) advanceAfterSet();
  } else if (session.phase === "work" && current() && current().timed) {
    const timedTotal = current().seconds * 1000;
    const timedElapsed = Math.max(0, timedTotal - session.workLeft);
    if (!session.encouragedHalf && timedElapsed >= timedTotal / 2) {
      session.encouragedHalf = true;
      audio.cue("phase", { phase: "groove", tempoCue: liveTempoVerdict(now) });
    }
    if (!session.encouragedFinal && session.workLeft <= 2000 && session.workLeft > 0) {
      session.encouragedFinal = true;
      audio.cue("phase", { phase: "final", tempoCue: liveTempoVerdict(now) });
    }
    session.workLeft -= dt;
    if (session.workLeft <= 0) {
      const units = Math.max(1, Math.round(current().seconds / 5));
      const ratio = session.samples ? session.goodSamples / session.samples : 1;
      const clean = Math.round(units * ratio);
      session.totalReps += units;
      session.totalClean += clean;
      session.setReps = units;
      session.setClean = clean;
      enterCelebrate();
    }
  }
  safePaint(session.lastPose);
}

function safePaint(poseFrame) {
  try {
    paint(poseFrame);
  } catch (error) {
    window.__kbErrors.push(String(error && error.message ? error.message : error || "paint"));
  }
}

function flipIcon() {
  return svgIcon("M7 7h7V4l5 4-5 4V9H8v4H6V7h1zm10 10H10v3l-5-4 5-4v3h7v-4h2v6h-1z");
}

function renderLive() {
  liveRefs = {};
  const video = el("video", { class: "cam", playsinline: true, muted: true, autoplay: true });
  video.muted = true;
  video.playsInline = true;
  video.autoplay = true;
  video.setAttribute("playsinline", "");
  video.setAttribute("webkit-playsinline", "");
  const canvas = el("canvas", { class: "cam-draw" });
  liveDemo = createDemoStage({ flipbook: true, label: "Practice demo" });
  liveDemo.root.classList.add("is-hidden");
  const checkRows = [0, 1, 2].map(() => el("div", { class: "cam-check" }, [
    el("i", { class: "cam-check-dot" }),
    el("span", { class: "cam-check-label" }),
  ]));
  const checkHud = el("div", { class: "cam-check-hud", "aria-label": "Form checks" }, checkRows);
  panelDemo = createDemoStage({ compact: true, flipbook: true, label: "Exercise demo" });
  const panelCanvas = panelDemo.root;
  panelCanvas.classList.add("panel-skel");
  liveRefs = {
    video,
    canvas,
    stage: el("div", { class: "stage is-idle" }),
    title: el("h1", { class: "live-title", text: "Workout" }),
    status: el("div", { class: "status-pill", "data-status": "off" }, [
      el("span", { class: "dot" }),
      el("span", { class: "status-label", text: "Camera off" }),
    ]),
    camBadge: el("div", { class: "cam-badge", text: "Back camera" }),
    exit: el("button", { class: "exit-btn", type: "button", "aria-label": "Exit workout", text: "Exit" }),
    voiceHint: el("div", { class: "voice-hint is-hidden", "aria-live": "polite" }, [
      el("span", { class: "voice-dot" }),
      el("span", { class: "voice-label", text: "\"help\" · \"done\"" }),
    ]),
    pause: el("button", { class: "pause-btn", type: "button", text: "Pause" }),
    skipExercise: el("button", { class: "skip-exercise-btn", type: "button", text: "Skip" }),
    audioToggle: el("button", { class: "audio-toggle-pill", type: "button", text: audioModeLabel() }),
    formDots: el("div", { class: "form-dots", "aria-label": "Form checks" }, [0, 1, 2].map(() => el("i"))),
    big: el("div", { class: "big-num", "aria-label": "0 / 10" }),
    of: el("div", { class: "big-of", text: "REPS" }),
    repTarget: el("div", { class: "rep-target", text: "/ 10" }),
    quality: el("div", { class: "rep-quality", "aria-hidden": "true" }, [el("i", { class: "rep-quality-fill" })]),
    sidePill: el("div", { class: "side-pill is-hidden", text: "LEFT" }),
    setLabel: el("div", { class: "set-label", text: "SET 1 OF 3" }),
    setPills: el("div", { class: "set-pills", "aria-label": "Set progress" }),
    repSegs: el("div", { class: "rep-segs", "aria-label": "Rep progress" }),
    holdRing: el("div", { class: "hold-ring", "aria-hidden": "true" }, [el("div", { class: "hold-ring-fill" })]),
    pill: el("div", { class: "cue-pill" }, [el("span", { class: "mark" }), el("span", { class: "pill-text" })]),
    veil: el("div", { class: "veil" }),
    veilTitle: el("h2", { class: "veil-title", text: "Raise a hand to continue" }),
    veilCopy: el("p", { class: "veil-copy", text: "Stand 4–6 ft away with head to knees in frame." }),
    restClock: el("div", { class: "rest-clock is-hidden", "aria-label": "0:40" }),
    restStance: el("div", { class: "rest-stance", text: "NEXT · SIDE VIEW" }),
    restDone: el("div", { class: "rest-done is-hidden" }, [
      el("span", { class: "rest-done-mark", text: "✓" }),
      el("span", { class: "rest-done-copy", text: "" }),
    ]),
    restUpNext: el("div", { class: "rest-up-next rest-flip is-hidden" }, [
      el("div", { class: "rest-flip-stack rest-flip-stack-back", "aria-hidden": "true" }),
      el("div", { class: "rest-flip-stack", "aria-hidden": "true" }),
      el("div", { class: "rest-flip-card" }, [
        el("p", { class: "rest-up-kicker", text: "Up Next" }),
        el("p", { class: "rest-up-title", text: "" }),
        el("video", { class: "rest-up-video", muted: true, loop: true, playsinline: true, "webkit-playsinline": true, autoplay: true, poster: thumbSrc("deadlift") }),
        el("div", { class: "rest-up-chips" }),
      ]),
      el("span", { class: "rest-flip-hinge rest-flip-hinge-l", "aria-hidden": "true" }),
      el("span", { class: "rest-flip-hinge rest-flip-hinge-r", "aria-hidden": "true" }),
    ]),
    handMeter: el("div", { class: "hand-meter", "aria-hidden": "true" }, [
      el("div", { class: "hand-ring" }, [el("div", { class: "hand-ring-fill" })]),
      el("div", { class: "hand-meter-label", text: "Raise a hand to continue" }),
    ]),
    frameChips: el("div", { class: "frame-chips" }, [
      el("span", { class: "frame-chip", "data-part": "head", text: "Head" }),
      el("span", { class: "frame-chip", "data-part": "hips", text: "Hips" }),
      el("span", { class: "frame-chip", "data-part": "knees", text: "Knees" }),
    ]),
    doNow: el("div", { class: "do-now is-hidden" }, [
      el("div", { class: "do-now-kicker", text: "DO NOW" }),
      el("div", { class: "do-now-move", text: "" }),
      el("div", { class: "do-now-copy", text: "" }),
      el("div", { class: "do-now-side", text: "" }),
    ]),
    calibHud: el("div", { class: "calib-hud is-hidden", "aria-live": "polite" }),
    calibHoldRing: el("div", { class: "calib-hold-ring is-hidden" }, [
      el("strong", { class: "calib-hold-num", text: "3" }),
      el("span", { class: "calib-hold-unit", text: "seconds" }),
    ]),
    calibScreen: el("div", { class: "calib-screen is-hidden" }),
    calibSetup: el("p", { class: "calib-setup", text: calibrationSetupTitle("side") }),
    calibHeading: el("h2", { class: "calib-heading", text: "Raise a hand" }),
    calibHint: el("p", { class: "calib-hint", text: calibrationWaitCopy() }),
    calibProgressLabel: el("p", { class: "calib-progress-label", text: "Calibration progress" }),
    calibProgressCount: el("p", { class: "calib-progress-count", text: "0 of 4 done" }),
    calibProgressBar: el("div", { class: "calib-progress-bar", "aria-hidden": "true" }),
    calibRows: el("div", { class: "calib-rows" }),
    calibSuccess: el("div", { class: "calib-success is-hidden" }),
    calibSuccessCount: el("p", { class: "calib-success-count is-hidden", text: "Continues automatically in 3 seconds" }),
    calibBrand: el("div", { class: "calib-brand is-hidden" }, [
      el("img", { class: "calib-brand-logo", src: `assets/icon-192.png?v=${VERSION}`, alt: "", width: "28", height: "28" }),
      el("span", { class: "calib-brand-name", text: "KB Coach" }),
    ]),
    cameraVeil: el("div", { class: "camera-veil is-hidden" }),
    cameraTitle: el("h2", { class: "veil-title", text: "Enable Camera to Track Your Form" }),
    cameraCopy: el("p", { class: "veil-copy", text: "KB Coach watches your body on this phone. Video never leaves the device." }),
    pauseVeil: el("div", { class: "pause-veil is-hidden" }, [
      el("div", { class: "pause-card" }, [
        el("h2", { text: "Paused — step back in frame" }),
        el("p", { class: "veil-copy", text: "Timers and rep counting are held. They resume when head through knees are back in view." }),
        el("div", { class: "hand-meter pause-hand is-hidden" }, [
          el("div", { class: "hand-ring" }, [el("div", { class: "hand-ring-fill" })]),
          el("div", { class: "hand-meter-label", text: "Raise a hand to continue" }),
        ]),
      ]),
    ]),
    pauseTitle: null,
    panelCanvas,
    liveDemo,
    checkRows,
    checkHud,
    upLine: el("p", { class: "up-line", text: "Next: Goblet Squat · 3×8" }),
    practice: el("div", { class: "practice-pop is-hidden" }),
    corner: el("div", { class: "corner-live" }, [el("span", { class: "dot" }), el("span", { class: "corner-label", text: "Live" })]),
  };
  liveRefs.pauseTitle = liveRefs.pauseVeil.querySelector("h2");
  liveRefs.repRolodex = createRolodex(liveRefs.big, { value: "0", live: "polite" });
  liveRefs.restRolodex = createRolodex(liveRefs.restClock, { value: "0:40", direction: "down", live: "polite" });
  restFlipKey = "";
  bindTap(liveRefs.exit, () => leaveLive());
  liveRefs.skipExercise.addEventListener("click", () => {
    audio.unlock();
    skipCurrentExercise();
  });
  liveRefs.audioToggle.addEventListener("click", () => {
    audio.unlock();
    cycleAudioMode();
    liveRefs.audioToggle.textContent = audioModeLabel();
  });
  liveRefs.pause.addEventListener("click", () => {
    audio.unlock();
    if (!session) return;
    session.pausedManual = !session.pausedManual;
    if (typeof pose.resetTracking === "function") pose.resetTracking();
    if (session.pausedManual) {
      if (session.counter && typeof session.counter.hold === "function") session.counter.hold();
      audio.cue("pause");
      stopVoiceListen();
    } else {
      startVoiceListen();
    }
    paint(session.lastPose);
  });
  const tap = el("button", { class: "text-btn quiet-tap is-hidden", type: "button", onClick: () => { audio.unlock(); onHand(); } }, "Tap to continue");
  const skip = el("button", { class: "text-btn is-hidden", type: "button", onClick: () => {
    audio.unlock();
    if (!session) return;
    if (session.phase === "calibrate") skipCalibration();
    else beginReady();
  } }, "Skip");
  liveRefs.tap = tap;
  liveRefs.skip = skip;
  liveRefs.restPanel = el("div", { class: "rest-panel is-hidden" }, [
    el("p", { class: "guide-kicker", text: "Rest" }),
    liveRefs.restClock,
    liveRefs.restDone,
    liveRefs.restUpNext,
    liveRefs.restStance,
    liveRefs.veilCopyRest = el("p", { class: "rest-panel-copy", text: "Breathe. Next set is coming up." }),
    liveRefs.restPreview = el("img", { class: "rest-preview-thumb", alt: "", src: thumbSrc("deadlift") }),
    liveRefs.restCues = el("div", { class: "rest-cues" }),
  ]);
  liveRefs.veil.append(
    el("div", { class: "veil-card veil-slim" }, [
      liveRefs.veilTitle,
      liveRefs.veilCopy,
      liveRefs.frameChips,
      liveRefs.handMeter,
      el("div", { class: "veil-actions" }, [tap, skip]),
    ]),
  );
  const allowBtn = bindTap(el("button", { class: "start-btn allow-btn", type: "button" }, "Allow Camera"), () => { audio.unlock(); enableCamera(); });
  const retryBtn = bindTap(el("button", { class: "start-btn retry-btn is-hidden", type: "button" }, "Retry Tracker"), () => { audio.unlock(); retryTracker(); });
  const demoLink = bindTap(el("button", { class: "text-btn demo-link", type: "button" }, "Try Demo Mode"), () => { audio.unlock(); enterDemoMode(); });
  liveRefs.allowBtn = allowBtn;
  liveRefs.retryBtn = retryBtn;
  liveRefs.demoLink = demoLink;
  liveRefs.cameraVeil.append(
    el("div", { class: "veil-card camera-card" }, [
      liveRefs.cameraTitle,
      liveRefs.cameraCopy,
      el("div", { class: "veil-actions" }, [allowBtn, retryBtn, demoLink]),
    ]),
  );
  liveRefs.calibHoldRing.style.setProperty("--p", "0");
  liveRefs.calibHud.append(liveRefs.calibHoldRing);
  liveRefs.calibProgressBar.append(...[0, 1, 2, 3].map(() => el("i", { class: "calib-progress-seg" })));
  liveRefs.calibRows.append(...calibrationChecklistSpec().map((spec, index) => el("div", {
    class: "calib-row is-next",
    "data-step": spec.id,
  }, [
    el("span", { class: "calib-row-icon", text: String(index + 1) }),
    el("span", { class: "calib-row-label", text: spec.label }),
    el("span", { class: "calib-row-status", text: "Next" }),
  ])));
  liveRefs.calibSuccess.append(
    el("div", { class: "calib-success-mark", "aria-hidden": "true" }, [
      el("span", { class: "calib-success-check", text: "✓" }),
    ]),
    el("h2", { class: "calib-success-title", text: calibrationReadyTitle() }),
    el("p", { class: "calib-success-copy", text: calibrationSuccessCopy("side") }),
  );
  liveRefs.calibScreen.append(
    el("div", { class: "calib-copy" }, [
      liveRefs.calibHeading,
      liveRefs.calibHint,
    ]),
    liveRefs.calibSuccess,
    el("div", { class: "calib-foot" }, [
      el("div", { class: "calib-progress-head" }, [
        liveRefs.calibProgressLabel,
        liveRefs.calibProgressCount,
      ]),
      liveRefs.calibProgressBar,
      liveRefs.calibRows,
    ]),
    liveRefs.calibSuccessCount,
  );
  liveRefs.practice.append(
    el("button", { class: "ghost-btn", type: "button", onClick: () => setPracticeForm("good") }, "Good form"),
    el("button", { class: "ghost-btn", type: "button", onClick: () => setPracticeForm("bad") }, "Form fault"),
    el("button", { class: "ghost-btn", type: "button", onClick: () => pose.setOptions({ out: true, frozen: false, pin: null }) }, "Step out"),
    el("button", { class: "ghost-btn", type: "button", onClick: () => pose.setOptions({ out: false }) }, "Step in"),
    el("button", { class: "ghost-btn", type: "button", onClick: () => pose.setOptions({ hand: true, out: false }) }, "Raise hand"),
    el("button", { class: "ghost-btn", type: "button", onClick: () => { if (session) session.frozen = false; pose.setOptions({ speed: 3, frozen: false, pin: null }); } }, "Faster"),
    el("button", { class: "text-btn", type: "button", onClick: () => completeWorkout() }, "Finish session"),
  );
  const stageInner = el("div", { class: "stage-inner" }, [
    el("div", { class: "halo" }),
    el("div", { class: "floor" }),
    video,
    canvas,
    liveDemo.root,
    liveRefs.camBadge,
    liveRefs.corner,
    liveRefs.formDots,
    liveRefs.setStrip = el("div", { class: "live-set-strip live-progress-bar" }, [
      el("div", { class: "set-track" }, [liveRefs.setLabel, liveRefs.setPills]),
      liveRefs.repSegs,
      liveRefs.sidePill,
      liveRefs.quality,
    ]),
    liveRefs.repDock = el("div", { class: "rep-dock" }, [
      el("div", { class: "rep-track" }, [liveRefs.holdRing, liveRefs.big, liveRefs.repTarget, liveRefs.of]),
    ]),
    liveRefs.doNow,
    liveRefs.veil,
    liveRefs.calibHud,
    liveRefs.cameraVeil,
    liveRefs.pauseVeil,
    liveRefs.practice,
    checkHud,
  ]);
  const stage = liveRefs.stage;
  stage.append(stageInner);
  liveRefs.grid = el("div", { class: "live-grid" }, [
    stage,
    el("aside", { class: "rail coach-panel" }, [
      el("section", { class: "card rail-card coach-card" }, [
        liveRefs.restPanel,
        liveRefs.coachHowTo = el("div", { class: "coach-howto" }, [
          el("div", { class: "guide-head" }, [
            el("p", { class: "guide-kicker", text: "How to do it" }),
          ]),
          el("div", { class: "panel-skel-wrap" }, [panelCanvas]),
          liveRefs.stance = stancePill(),
          liveRefs.upLine,
        ]),
        el("div", { class: "cue-stack" }, [liveRefs.pill]),
      ]),
    ]),
  ]);
  liveRefs.panel = liveRefs.grid.querySelector(".coach-panel");
  return el("div", { class: "shell live-shell" }, [
    el("header", { class: "topbar live-top" }, [
      el("div", { class: "live-brand" }, [
        liveRefs.exit,
        liveRefs.calibBrand,
        liveRefs.title,
        el("div", { class: "ver", text: `v${VERSION}` }),
        liveRefs.voiceHint,
      ]),
      liveRefs.calibSetup,
      el("div", { class: "top-actions" }, [
        liveRefs.camChip = el("div", { class: "status-pill cam-chip", text: "Back · Wide" }),
        liveRefs.audioToggle,
        liveRefs.skipExercise,
        liveRefs.status,
        liveRefs.pause,
      ]),
    ]),
    liveRefs.calibScreen,
    liveRefs.grid,
  ]);
}

function enterDemoMode() {
  if (!session) return;
  cameraEnableToken += 1;
  booting = false;
  pose.cancelTrackerLoad();
  session.input = "demo";
  session.cameraState = "demo";
  session.cameraError = "";
  session.wasLocked = false;
  poseStatus = { ...poseStatus, usingDemo: true, trackerLoading: false, trackerError: "", streamActive: false };
  if (liveRefs.cameraVeil) liveRefs.cameraVeil.classList.add("is-hidden");
  if (session.phase === "calibrate") {
    session.phase = "gate";
    session.calib = { step: "ready", frames: [], holdSince: null, baseline: null, progress: 1 };
    session.calibDone = true;
    session.calibMemory = { side: true, front: true };
    session.calibSuccessAt = 0;
    session.calibReveal = emptyCalibReveal();
  }
  pose.startDemo();
  session.phase = "gate";
  session.promptedFor = "gate";
  startVoiceListen();
  paint(session.lastPose);
  maybeAutoOpenGuide();
}

function setPracticeForm(mode) {
  if (!session) return;
  session.formMode = mode;
  session.frozen = true;
  session.input = "demo";
  pose.setOptions({ pattern: current().pattern, exerciseId: current().id, form: mode, frozen: true, pin: null, out: false, hand: false });
  pose.startDemo();
  const frame = demoPose(0, { pattern: current().pattern, exerciseId: current().id, form: mode });
  syncForm(frame);
  paint(frame);
}

function stageExpanded() {
  return false;
}

function paint(poseFrame) {
  if (view !== "live" || !session || !liveRefs.stage) return;
  const exercise = current();
  const warmup = session.phase === "gate" || session.phase === "calibrate";
  const working = session.phase === "work" || session.phase === "celebrate";
  const foundationDay = session.plan && session.plan.programId === "foundation" && session.plan.id
    ? `Foundation · Day ${session.plan.id}`
    : "";
  liveRefs.title.textContent = session.phase === "calibrate"
    ? (foundationDay || "Camera setup")
    : warmup
      ? (foundationDay || exercise.name)
      : session.amrap
        ? `${exercise.name} · ${clock(session.amrapLeft)}`
        : (foundationDay || exercise.name);
  liveRefs.pause.textContent = session.pausedManual ? "Resume" : "Pause";
  liveRefs.pause.classList.toggle("is-on", !!session.pausedManual);
  const demo = session.input === "demo";
  const cameraReady = !demo && poseStatus.streamActive;
  liveRefs.video.classList.toggle("is-hidden", !cameraReady);
  liveRefs.video.classList.remove("is-dim", "is-off");
  applyLiveMirror(liveRefs.video, liveRefs.canvas);
  liveRefs.stage.classList.toggle("is-live-video", cameraReady);
  liveRefs.stage.classList.toggle("is-demo-stage", demo);
  paintCameraChrome();
  drawLiveStage(poseFrame);

  const pill = cameraPillState(poseFrame);
  liveRefs.status.dataset.status = pill.id;
  liveRefs.status.querySelector(".status-label").textContent = pill.label;
  liveRefs.status.className = `status-pill is-${pill.tone}`;
  liveRefs.corner.querySelector(".corner-label").textContent = demo ? "Demo" : (pill.id === "locked" ? "Live" : pill.id === "seek" ? "Live" : "Cam");
  liveRefs.corner.classList.toggle("is-demo", demo);
  liveRefs.corner.classList.toggle("is-locked", pill.id === "locked");

  const snap = session.counter.snapshot();
  const shown = working ? displayRep(snap) : 0;
  const target = exercise.timed ? exercise.seconds : exercise.reps;
  paintProgressHud(exercise, snap, working, shown, target);

  const fault = working ? session.primary : null;
  const tempoVerdict = working && !fault ? liveTempoVerdict() : null;
  const tempo = tempoVerdict === "too_fast" || tempoVerdict === "too_slow" ? tempoVerdict : null;
  const flash = working ? faultFlashCopy(fault, tempo, exercise.id) : "";
  liveRefs.pill.querySelector(".pill-text").textContent = flash;
  const mark = liveRefs.pill.querySelector(".mark");
  mark.classList.toggle("bad", !!fault);
  mark.textContent = fault ? "×" : (tempo ? "!" : "");
  liveRefs.pill.classList.toggle("is-flash", !!flash);
  liveRefs.pill.classList.toggle("is-hidden", !flash);
  paintDoNow(exercise, snap, working);
  if (liveRefs.stance) {
    const angle = coachingCameraAngle();
    liveRefs.stance.textContent = liveCameraCopy(exercise, angle);
    liveRefs.stance.dataset.angle = angle;
    liveRefs.stance.className = `stance-pill is-${angle}`;
  }
  pose.setOptions({
    view: coachingCameraAngle(),
    cameraAngle: coachingCameraAngle(),
    handPrompt: handPromptActive(),
    warmup: false,
    pattern: exercise.pattern,
    exerciseId: exercise.id,
    activeSide: activeTrackingSide(),
  });

  const inFrame = !poseFrame || poseFrame.inFrame !== false;
  const stageOn = working && inFrame && (demo || pill.id === "locked");
  liveRefs.stage.classList.toggle("is-good", stageOn && session.tone !== "bad");
  liveRefs.stage.classList.toggle("is-bad", stageOn && session.tone === "bad");
  liveRefs.stage.classList.toggle("is-idle", !stageOn);
  liveRefs.stage.classList.toggle("is-lock-pulse", !!session.lockPulse);

  const trackerBusy = !demo && (session.cameraState === "loading" || poseStatus.trackerLoading);
  const trackerFailed = !demo && !trackerBusy && (session.cameraState === "tracker-failed" || !!poseStatus.trackerError);
  const cameraBlocked = !demo && (session.cameraState === "prompt" || session.cameraState === "starting" || session.cameraState === "blocked" || trackerBusy || trackerFailed || !poseStatus.streamActive);
  const showCameraCard = cameraBlocked && session.cameraState !== "live";
  liveRefs.cameraVeil.classList.toggle("is-hidden", !showCameraCard);
  if (liveRefs.allowBtn) liveRefs.allowBtn.classList.toggle("is-hidden", trackerBusy || trackerFailed);
  if (liveRefs.retryBtn) liveRefs.retryBtn.classList.toggle("is-hidden", !trackerFailed);
  if (session.cameraState === "starting") {
    liveRefs.cameraTitle.textContent = "Enable Camera to Track Your Form";
    liveRefs.cameraCopy.textContent = "Waiting for camera permission…";
  } else if (trackerBusy) {
    liveRefs.cameraTitle.textContent = "Loading body tracker…";
    liveRefs.cameraCopy.textContent = "The camera is on. The body tracker is loading on this phone.";
  } else if (trackerFailed) {
    liveRefs.cameraTitle.textContent = "Body tracker unavailable";
    liveRefs.cameraCopy.textContent = session.cameraError || poseStatus.trackerError || "Body tracker could not start on this phone.";
  } else if (session.cameraState === "blocked") {
    liveRefs.cameraTitle.textContent = "Enable Camera to Track Your Form";
    liveRefs.cameraCopy.textContent = session.cameraError || "Camera blocked — enable Camera for Safari in iPhone Settings → Safari → Camera";
  } else {
    liveRefs.cameraTitle.textContent = "Enable Camera to Track Your Form";
    liveRefs.cameraCopy.textContent = "KB Coach watches your body on this phone. Video never leaves the device.";
  }

  const promptPhase = session.phase === "gate" || session.phase === "ready" || session.phase === "rest" || session.phase === "finish";
  const lockConfirm = !demo && promptPhase && session.lockConfirmUntil && performance.now() < session.lockConfirmUntil;
  const showCalibrate = session.phase === "calibrate" && !session.calibDone;
  const resting = session.phase === "rest";
  const showVeil = !showCameraCard && !showCalibrate && ((promptPhase && !resting) || lockConfirm);
  liveRefs.veil.classList.toggle("is-hidden", !showVeil);
  liveRefs.veil.classList.toggle("is-rest", false);
  liveRefs.veil.classList.toggle("is-slim", !!showVeil);
  if (liveRefs.restPanel) liveRefs.restPanel.classList.toggle("is-hidden", !resting);
  if (liveRefs.coachHowTo) liveRefs.coachHowTo.classList.toggle("is-hidden", !!resting);
  liveRefs.skip.classList.add("is-hidden");
  liveRefs.tap.classList.toggle("is-hidden", !(demo && showVeil));
  liveRefs.frameChips.classList.add("is-hidden");
  if (liveRefs.restClock) liveRefs.restClock.classList.toggle("is-hidden", !resting);
  if (liveRefs.restDone) liveRefs.restDone.classList.toggle("is-hidden", !resting);
  if (liveRefs.restStance) {
    const preview = !!(resting && session.restLeft <= 5000);
    liveRefs.restStance.classList.toggle("is-on", preview);
    liveRefs.restStance.textContent = restStanceBadge(cameraAngleForExercise(exercise));
  }
  if (liveRefs.restUpNext) {
    const upcoming = restUpcomingExercise();
    liveRefs.restUpNext.classList.toggle("is-hidden", !(resting && upcoming));
    if (resting && upcoming) {
      paintRestClock(session.restLeft);
      paintRestFlip(upcoming);
    }
  }
  if (liveRefs.skipExercise) liveRefs.skipExercise.classList.toggle("is-hidden", session.phase !== "work");
  if (liveRefs.audioToggle) liveRefs.audioToggle.textContent = audioModeLabel();
  paintHandMeter(liveRefs.handMeter, showVeil && !resting);
  paintFramingChips(poseFrame);
  paintCalibHud(poseFrame, showCalibrate && !showCameraCard);
  liveRefs.stage.classList.toggle("is-calibrating", !!(showCalibrate && !showCameraCard));
  if (liveRefs.practice) liveRefs.practice.classList.add("is-hidden");
  if (lockConfirm) {
    liveRefs.veilTitle.textContent = "Body locked — raise a hand to start";
    liveRefs.veilCopy.textContent = "Raise a hand when you are ready.";
    liveRefs.tap.textContent = "Tap to continue";
  } else if (session.phase === "gate") {
    liveRefs.veilTitle.textContent = pill.id === "locked" || demo ? "Raise a hand to continue" : "Step into view";
    liveRefs.veilCopy.textContent = pill.id === "locked" || demo
      ? `Raise a hand to open How to do it. ${currentStanceCopy()}`
      : "Stand 4–6 ft away so head through knees stay in frame.";
    liveRefs.tap.textContent = "Tap to continue";
  } else if (session.phase === "ready") {
    if (exercise.perSide && session.block % 2 === 1) {
      liveRefs.veilTitle.textContent = sideSwitchPrompt(exercise);
      liveRefs.veilCopy.textContent = `${sideCueCopy(exercise, session.block)} · ${liveCameraCopy(exercise)}`;
    } else if (exercise.perSide) {
      liveRefs.veilTitle.textContent = `${sideHudLabel(exercise, session.block)} — raise a hand to continue`;
      liveRefs.veilCopy.textContent = `${sideCueCopy(exercise, session.block)} · ${liveCameraCopy(exercise)}`;
    } else {
      liveRefs.veilTitle.textContent = "Raise a hand to continue";
      liveRefs.veilCopy.textContent = `${exercise.name} · ${liveCameraCopy(exercise)}`;
    }
    liveRefs.tap.textContent = "Tap to continue";
  } else if (session.phase === "rest") {
    paintRestClock(session.restLeft);
    if (liveRefs.veilCopyRest) {
      liveRefs.veilCopyRest.textContent = exercise.perSide && session.block % 2 === 0
        ? restNextCopy(exercise)
        : restHeadline();
    }
  } else if (session.phase === "finish") {
    liveRefs.veilTitle.textContent = "Workout complete";
    liveRefs.veilCopy.textContent = "Raise a hand to continue to your summary.";
    liveRefs.tap.textContent = "Tap to continue";
  }

  const framePaused = session.frame.paused && !session.pausedManual;
  const manual = session.pausedManual;
  liveRefs.pauseVeil.classList.toggle("is-hidden", !framePaused && !manual);
  const pauseHand = liveRefs.pauseVeil.querySelector(".pause-hand");
  if (framePaused) {
    liveRefs.pauseTitle.textContent = "Paused — step back in frame";
    liveRefs.pauseVeil.querySelector("p").textContent = "Timers and rep counting are held. They resume when head through knees are back in view.";
    if (pauseHand) pauseHand.classList.add("is-hidden");
  } else if (manual) {
    liveRefs.pauseTitle.textContent = "Paused";
    liveRefs.pauseVeil.querySelector("p").textContent = demo ? "Raise a hand to continue. You can also tap Resume." : "Raise a hand to continue.";
    if (pauseHand) {
      pauseHand.classList.remove("is-hidden");
      paintHandMeter(pauseHand, true);
    }
  }

  const overlay = showCameraCard || showVeil || framePaused || manual;
  liveRefs.stage.classList.toggle("has-overlay", overlay);
  liveRefs.stage.classList.toggle("has-check-hud", false);
  if (liveRefs.checkHud) liveRefs.checkHud.classList.add("is-hidden");
  const expanded = stageExpanded();
  liveRefs.grid.classList.toggle("is-expanded", expanded);
  liveRefs.formDots.classList.add("is-hidden");
  if (liveRefs.corner) liveRefs.corner.classList.add("is-hidden");
  if (liveRefs.camBadge) liveRefs.camBadge.classList.add("is-hidden");
  if (liveRefs.camChip) {
    liveRefs.camChip.textContent = demo ? "Demo" : cameraBadgeText();
    liveRefs.camChip.classList.toggle("is-hidden", false);
  }
  if (liveRefs.repDock) {
    liveRefs.repDock.classList.toggle("is-hidden", resting || showCalibrate || showCameraCard);
  }
  if (liveRefs.setStrip) {
    liveRefs.setStrip.classList.toggle("is-hidden", resting || showCalibrate || showCameraCard);
  }
  liveRefs.stage.classList.toggle("is-resting", !!resting);
  const coach = working ? (faultFlashCopy(fault, tempo, exercise.id) || "") : "";
  if (coach) {
    coachLine = coach;
    coachLineUntil = performance.now() + 2200;
  } else if (performance.now() > coachLineUntil) {
    coachLine = "";
  }
  if (liveRefs.pill) {
    liveRefs.pill.querySelector(".pill-text").textContent = coachLine;
    liveRefs.pill.classList.toggle("is-flash", !!coachLine);
    liveRefs.pill.classList.toggle("is-hidden", !coachLine);
  }
  liveRefs.pill.parentElement.classList.toggle("is-hidden", !coachLine);
  if (liveRefs.doNow) liveRefs.doNow.classList.add("is-hidden");
  if (liveRefs.checkHud) liveRefs.checkHud.classList.add("is-hidden");
  paintVoiceHint();
  startPanelAnim();
  syncVoiceListen();
  const checks = exercise.checks;
  checks.forEach((check, index) => {
    const row = liveRefs.checkRows[index];
    const status = (session.checks && session.checks[check.id]) || "pending";
    row.querySelector(".cam-check-label").textContent = checkLabel(check, status, exercise.id);
    row.className = `cam-check is-${status === "pass" ? "pass" : status === "fail" ? "fail" : "pending"}`;
    const dot = liveRefs.formDots.children[index];
    if (dot) {
      dot.className = status === "pass" ? "is-pass" : status === "fail" ? "is-fail" : "";
    }
  });
  const upcoming = upNext();
  liveRefs.upLine.textContent = upcoming.line || `Next: ${upcoming.title} · ${upcoming.meta}`;
}

function inFramePreview(poseFrame) {
  return !poseFrame || poseFrame.inFrame !== false;
}

function paintHandMeter(meter, visible, forcedProgress, forcedLabel) {
  if (!meter) return;
  meter.classList.toggle("is-hidden", !visible);
  const progress = forcedProgress != null ? forcedProgress : handProgress();
  const ring = meter.querySelector(".hand-ring");
  if (ring) ring.style.setProperty("--p", String(Math.round(progress * 100)));
  meter.classList.toggle("is-holding", progress > 0.02 && progress < 1);
  meter.classList.toggle("is-done", progress >= 1);
  const label = meter.querySelector(".hand-meter-label");
  if (!label) return;
  if (forcedLabel) label.textContent = forcedLabel;
  else if (progress >= 1) label.textContent = "Starting!";
  else if (progress > 0.02) label.textContent = "Hold…";
  else label.textContent = "Raise a hand to continue";
}

function paintFramingChips(poseFrame) {
  if (!liveRefs.frameChips) return;
  const parts = (poseFrame && poseFrame.framing) || framingParts(poseFrame && poseFrame.landmarks, coachingCameraAngle()) || {};
  liveRefs.frameChips.querySelectorAll(".frame-chip").forEach((chip) => {
    const key = chip.getAttribute("data-part");
    chip.classList.toggle("is-on", !!parts[key]);
  });
}

function updateCalibReveal(calib, now) {
  if (!session) return emptyCalibReveal();
  const reveal = session.calibReveal || emptyCalibReveal();
  const pills = (calib && calib.pills) || {};
  const angle = (calib && calib.angle) || "side";
  const upper = calibrationGroupLocked(pills, angle, "upper");
  const lower = calibrationGroupLocked(pills, angle, "lower");
  const holdDone = !!(calib && (calib.step === "move" || calib.step === "ready"));
  const moveDone = !!(calib && calib.step === "ready");
  if (upper && !reveal.upperAt) reveal.upperAt = now;
  if (!upper) {
    reveal.upperAt = 0;
    reveal.shownUpper = false;
  }
  if (reveal.upperAt && now - reveal.upperAt >= 0) reveal.shownUpper = true;
  if (lower && reveal.shownUpper) {
    if (!reveal.lowerAt) reveal.lowerAt = Math.max(now, reveal.upperAt + CALIB_REVEAL_MS);
    if (now >= reveal.lowerAt) reveal.shownLower = true;
  }
  if (!lower) {
    reveal.lowerAt = 0;
    reveal.shownLower = false;
  }
  if (holdDone && reveal.shownLower) {
    if (!reveal.holdAt) reveal.holdAt = Math.max(now, (reveal.lowerAt || now) + CALIB_REVEAL_MS);
    if (now >= reveal.holdAt) reveal.shownHold = true;
  }
  if (!holdDone && calib && calib.step !== "ready") {
    reveal.holdAt = 0;
    reveal.shownHold = false;
  }
  if (moveDone && reveal.shownHold) {
    if (!reveal.moveAt) reveal.moveAt = Math.max(now, (reveal.holdAt || now) + CALIB_REVEAL_MS);
    if (now >= reveal.moveAt) reveal.shownMove = true;
  }
  if (moveDone) {
    reveal.shownUpper = true;
    reveal.shownLower = true;
    reveal.shownHold = true;
    reveal.shownMove = true;
  }
  const done = [reveal.shownUpper, reveal.shownLower, reveal.shownHold, reveal.shownMove].filter(Boolean).length;
  reveal.donePeak = Math.max(reveal.donePeak || 0, done);
  session.calibReveal = reveal;
  return reveal;
}

function paintCalibHud(poseFrame, visible) {
  const shell = document.querySelector(".live-shell");
  if (shell) shell.classList.toggle("is-calibrating", !!visible);
  document.body.classList.toggle("is-calibrating", !!visible);
  document.body.classList.toggle("is-calib-ready", !!(visible && session && session.calib && session.calib.step === "ready"));
  if (liveRefs.calibBrand) liveRefs.calibBrand.classList.toggle("is-hidden", !visible);
  if (liveRefs.calibSetup) liveRefs.calibSetup.classList.toggle("is-hidden", !visible);
  if (liveRefs.calibScreen) liveRefs.calibScreen.classList.toggle("is-hidden", !visible);
  if (!liveRefs.calibHud) return;
  liveRefs.calibHud.classList.toggle("is-hidden", !visible);
  if (!visible) return;
  const angle = (session && session.calib && session.calib.angle) || coachingCameraAngle();
  const calib = (session && session.calib) || createCalibration(angle);
  const now = performance.now();
  const reveal = updateCalibReveal(calib, now);
  const ready = calib.step === "ready";
  const waiting = calib.step === "stance";
  liveRefs.calibHud.classList.toggle("is-front", angle === "front");
  liveRefs.calibHud.classList.toggle("is-side", angle !== "front");
  liveRefs.calibHud.dataset.angle = angle;
  liveRefs.calibHud.dataset.step = calib.step || "stance";
  liveRefs.calibScreen.dataset.angle = angle;
  liveRefs.calibScreen.dataset.step = calib.step || "stance";
  liveRefs.calibScreen.classList.toggle("is-ready", ready);
  liveRefs.calibScreen.classList.toggle("is-stance", waiting);
  if (liveRefs.calibSetup) liveRefs.calibSetup.textContent = calibrationSetupTitle(angle);
  const seen = calibrationBodySeen(poseFrame, angle);
  if (session) {
    if (seen) session.calibLookSince = 0;
    else if (!session.calibLookSince) session.calibLookSince = now;
  }
  const lookingMs = session && session.calibLookSince ? Math.max(0, now - session.calibLookSince) : 0;
  liveRefs.calibHeading.textContent = calibrationHeading(calib, angle, poseFrame);
  liveRefs.calibHint.textContent = !seen
    ? calibrationHint(poseFrame, angle, calib, lookingMs)
    : waiting
      ? calibrationWaitCopy()
      : calibrationHint(poseFrame, angle, calib, lookingMs);
  const holdSeconds = calibrationHoldSeconds(calib, now);
  const showHoldRing = !ready && calib.step === "lock" && calib.allLockedAt != null && holdSeconds > 0;
  liveRefs.calibHoldRing.classList.toggle("is-hidden", !showHoldRing);
  if (showHoldRing) {
    liveRefs.calibHoldRing.querySelector(".calib-hold-num").textContent = String(holdSeconds);
    liveRefs.calibHoldRing.style.setProperty("--p", String(Math.round((calib.holdProgress || 0) * 100)));
  }
  const rows = [
    { id: "upper", done: reveal.shownUpper, checking: !reveal.shownUpper },
    { id: "lower", done: reveal.shownLower, checking: reveal.shownUpper && !reveal.shownLower },
    { id: "hold", done: reveal.shownHold, checking: reveal.shownLower && !reveal.shownHold },
    { id: "move", done: reveal.shownMove, checking: reveal.shownHold && !reveal.shownMove },
  ];
  liveRefs.calibRows.querySelectorAll(".calib-row").forEach((row, index) => {
    const state = rows[index];
    const icon = row.querySelector(".calib-row-icon");
    const status = row.querySelector(".calib-row-status");
    row.classList.toggle("is-done", !!state.done);
    row.classList.toggle("is-checking", !!state.checking);
    row.classList.toggle("is-next", !state.done && !state.checking);
    if (state.done) {
      icon.textContent = "✓";
      status.textContent = "Done";
    } else if (state.checking) {
      icon.textContent = "";
      icon.classList.add("is-spinner");
      status.textContent = "Checking";
    } else {
      icon.classList.remove("is-spinner");
      icon.textContent = String(index + 1);
      status.textContent = "Next";
    }
    if (state.done || !state.checking) icon.classList.remove("is-spinner");
  });
  const doneCount = Math.max(reveal.donePeak || 0, rows.filter((row) => row.done).length);
  liveRefs.calibProgressCount.textContent = `${doneCount} of 4 done`;
  liveRefs.calibProgressLabel.textContent = ready ? "What we confirmed" : "Calibration progress";
  liveRefs.calibProgressBar.querySelectorAll(".calib-progress-seg").forEach((seg, index) => {
    seg.classList.toggle("is-done", index < doneCount);
    seg.classList.toggle("is-current", index === doneCount && !ready);
  });
  liveRefs.calibSuccess.classList.toggle("is-hidden", !ready);
  liveRefs.calibSuccess.querySelector(".calib-success-copy").textContent = calibrationSuccessCopy(angle);
  liveRefs.calibSuccessCount.classList.toggle("is-hidden", !ready);
  if (ready) {
    const elapsed = session && session.calibSuccessAt ? Math.max(0, now - session.calibSuccessAt) : 0;
    const left = Math.max(1, Math.ceil((CALIB_SUCCESS_MS - elapsed) / 1000));
    liveRefs.calibSuccessCount.textContent = `Continues automatically in ${left} second${left === 1 ? "" : "s"}`;
  }
}

function sideLabel(exercise) {
  if (!exercise.perSide) return "";
  const n = Math.floor(session.block / 2) + 1;
  return `${sideHudLabel(exercise, session.block)} · ${String(n).padStart(2, "0")} / ${String(exercise.sets).padStart(2, "0")}`;
}

function activeSideVisible() {
  if (!session) return false;
  return session.phase === "ready" || session.phase === "work" || session.phase === "celebrate" || session.phase === "rest";
}

function paintProgressHud(exercise, snap, working, shown, target) {
  if (!liveRefs.repDock || !liveRefs.big) return;
  const timed = !!(exercise && exercise.timed && working);
  const secondsTotal = (exercise && exercise.seconds) || 0;
  const secondsLeft = (session.workLeft || 0) / 1000;
  const reps = repHudModel({
    shown,
    target,
    timed,
    secondsLeft,
    secondsTotal,
  });
  const sets = setHudModel({
    set: liveSetIndex(exercise, session.block),
    sets: (exercise && exercise.sets) || 1,
  });
  const shownValue = timed ? String(Math.max(0, Math.ceil(secondsLeft))) : String(Math.max(0, Math.round(Number(shown) || 0)));
  if (liveRefs.repRolodex) {
    const prev = liveRefs.repRolodex.getValue();
    const direction = timed || Number(shownValue) < Number(prev) ? "down" : "up";
    liveRefs.repRolodex.setValue(shownValue, { direction, instant: !working });
  } else {
    liveRefs.big.textContent = shownValue;
  }
  liveRefs.big.setAttribute("aria-label", reps.label);
  liveRefs.big.dataset.label = reps.label;
  if (liveRefs.repTarget) liveRefs.repTarget.textContent = timed ? "sec" : `/ ${target} reps`;
  if (liveRefs.of) {
    liveRefs.of.textContent = "";
    liveRefs.of.classList.add("is-hidden");
  }
  if (liveRefs.quality) {
    const tone = working ? session.lastRepQuality : null;
    liveRefs.quality.classList.toggle("is-good", tone === "good");
    liveRefs.quality.classList.toggle("is-amber", tone === "amber");
    liveRefs.quality.classList.add("is-hidden");
  }
  if (liveRefs.sidePill) {
    const label = exercise && exercise.perSide ? sideHudLabel(exercise, session.block) : "";
    liveRefs.sidePill.textContent = label;
    liveRefs.sidePill.classList.toggle("is-hidden", !label || !activeSideVisible());
    liveRefs.sidePill.classList.toggle("is-right", !!(label && /RIGHT/.test(label)));
    liveRefs.sidePill.classList.toggle("is-flip", !!(session.sideSwitchAt && performance.now() - session.sideSwitchAt < 900));
  }
  if (liveRefs.setLabel) {
    const side = exercise && exercise.perSide ? ` · ${sideHudLabel(exercise, session.block)}` : "";
    liveRefs.setLabel.textContent = session.amrap
      ? `ROUND ${session.roundsCompleted + 1} · ${clock(session.amrapLeft)}${side}`
      : session.plan.circuit
        ? `ROUND ${exercise.round || 1} OF ${session.plan.rounds || 3}${side}`
        : `${sets.label}${side}`;
  }
  liveRefs.repDock.classList.toggle("is-timed", timed);
  if (liveRefs.holdRing) liveRefs.holdRing.style.setProperty("--p", String(Math.round((reps.ratio || 0) * 100)));
  if (liveRefs.repSegs) {
    liveRefs.repSegs.replaceChildren();
    if (!timed) {
      for (const on of reps.segments) liveRefs.repSegs.append(el("i", { class: on ? "is-on" : "" }));
    }
  }
  if (liveRefs.setPills) {
    liveRefs.setPills.replaceChildren();
    for (const stateName of sets.pills) liveRefs.setPills.append(el("i", { class: `is-${stateName}` }));
  }
}

function liveDoNowCopy(exercise, snap) {
  const phase = snap && snap.phase ? snap.phase : "top";
  if (exercise.phases && exercise.phases[phase]) return exercise.phases[phase];
  return exercise.doNow || exercise.detail;
}

function paintDoNow(exercise, snap, working) {
  if (!liveRefs.doNow) return;
  liveRefs.doNow.classList.remove("is-warmup");
  if (!working) return;
  liveRefs.doNow.querySelector(".do-now-kicker").textContent = "DO NOW";
  liveRefs.doNow.querySelector(".do-now-move").textContent = exercise.name;
  liveRefs.doNow.querySelector(".do-now-copy").textContent = liveDoNowCopy(exercise, snap);
  const timerStarted = !!(exercise.timed && session.workLeft < exercise.seconds * 1000);
  const switching = exercise.perSide && session.block % 2 === 1 && !timerStarted && snap.reps === 0 && snap.phase === "top";
  liveRefs.doNow.querySelector(".do-now-side").textContent = switching ? sideSwitchPrompt(exercise) : sideLabel(exercise);
}

function upNext() {
  if (session.phase === "gate" || session.phase === "calibrate") {
    const upcoming = current() || session.plan.exercises[0];
    return { title: upcoming.name, meta: formatDose(upcoming).replace(" × ", "×") };
  }
  const exercise = current();
  if (exercise && exercise.perSide && session.block % 2 === 0 && (session.phase === "work" || session.phase === "celebrate" || session.phase === "ready")) {
    return { line: sideUpNextCopy(exercise), title: exercise.name, meta: sideUpNextCopy(exercise) };
  }
  if (session.phase === "rest" && exercise && exercise.perSide && session.block % 2 === 0) {
    const nextCopy = restNextCopy(exercise);
    return { line: nextCopy, title: exercise.name, meta: nextCopy.replace(/^Next: /, "") };
  }
  const next = session.plan.exercises[session.index + 1];
  if (session.block + 1 >= blocksFor(exercise) && next) return { title: next.name, meta: formatDose(next).replace(" × ", "×") };
  if (session.block + 1 < blocksFor(exercise)) return { title: exercise.name, meta: "next set" };
  if (session.amrap && session.amrapLeft > 0) {
    const first = session.plan.exercises[0];
    return { title: first.name, meta: `Round ${session.roundsCompleted + 2}` };
  }
  if (next) return { title: next.name, meta: formatDose(next).replace(" × ", "×") };
  return { title: "Summary", meta: "last set" };
}

function clock(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function currentDemoId() {
  if (!session) return "deadlift";
  return demoIdForExercise(current());
}

function currentVideoDemoId() {
  if (!session) return "";
  const exercise = current();
  return exercise && exercise.id ? exercise.id : "";
}

function currentVideoDemoSide() {
  if (!session) return "";
  const exercise = current();
  if (!exercise || !exercise.perSide) return "";
  return session.block % 2 === 0 ? "left" : "right";
}

function paintDemoViews(step, { animate = true, panelStep = panelAnimStep, play = null, guidePhase = 1 } = {}) {
  const exerciseId = currentDemoId();
  const videoId = currentVideoDemoId();
  const videoSide = currentVideoDemoSide();
  if (session && session.demoReadyFor !== exerciseId) {
    session.demoReadyFor = exerciseId;
    preloadExerciseFrames(exerciseId);
  }
  if (panelDemo) {
    if (play) showLivePlayback(panelDemo, exerciseId, play, { animate, videoId, videoSide });
    else showLiveFrame(panelDemo, exerciseId, panelStep, { animate, videoId, videoSide });
  }
  if (guideDemo && guideOpen) showDemoStep(guideDemo, exerciseId, step, { animate, phase: guidePhase, videoId, videoSide });
  if (liveDemo && session && session.input === "demo") {
    if (play) showLivePlayback(liveDemo, exerciseId, play, { animate, videoId, videoSide });
    else showLiveFrame(liveDemo, exerciseId, panelStep, { animate, videoId, videoSide });
  }
}

function poseIsMoving(poseFrame) {
  if (!session || !poseFrame) return false;
  const next = {
    hip: poseFrame.hipAngle,
    knee: poseFrame.kneeAngle,
    elbow: poseFrame.elbowAngle,
    wrist: poseFrame.wristHeight,
  };
  const prev = session.lastMotion;
  session.lastMotion = next;
  if (!prev) return false;
  const delta = Math.abs((next.hip || 0) - (prev.hip || 0))
    + Math.abs((next.knee || 0) - (prev.knee || 0))
    + Math.abs((next.elbow || 0) - (prev.elbow || 0))
    + Math.abs((next.wrist || 0) - (prev.wrist || 0)) * 40;
  if (delta > 1.4) session.movingUntil = performance.now() + 280;
  return !!(session.movingUntil && performance.now() < session.movingUntil);
}

function overlayTone(poseFrame) {
  if (!session) return "idle";
  if (session.previewTone) return session.previewTone;
  if (session.pausedManual || (session.frame && session.frame.paused) || guideOpen) return "idle";
  if (session.phase !== "work" && session.phase !== "celebrate") return "idle";
  const fault = (session.previewFault) || (session.tone === "bad" ? session.primary : null);
  if (fault) return "bad";
  if (session.phase === "work" || session.phase === "celebrate") {
    const snap = session.counter.snapshot();
    const inRep = snap.phase === "down" || snap.phase === "bottom" || snap.phase === "up" || snap.reachedDepth;
    if ((inRep || poseIsMoving(poseFrame)) && session.tone !== "bad") return "good";
    return "idle";
  }
  return "idle";
}

function drawLiveOverlay(poseFrame) {
  const canvas = liveRefs.canvas;
  if (!canvas) return;
  const calibrating = !!(session && session.phase === "calibrate" && !session.calibDone);
  const formNeedsPoints = !!(session && session.phase === "work" && session.tone === "bad");
  const showPoints = calibrating || formNeedsPoints;
  canvas.classList.toggle("is-hidden", !showPoints);
  if (liveDemo && liveDemo.root) liveDemo.root.classList.add("is-hidden");
  const tone = overlayTone(poseFrame);
  if (session && calibrating && !session.calibSnap) session.calibSnap = createCalibSnapState();
  const angle = (session && session.calib && session.calib.angle) || coachingCameraAngle();
  const pills = (session && session.calib && session.calib.pills) || {};
  lastOverlay = drawPoseOverlay(canvas, {
    video: liveRefs.video,
    landmarks: (poseFrame && poseFrame.landmarks) || (session && session.previewLandmarks) || null,
    mirror: false,
    facing: currentFacing(),
    checks: (session && session.previewChecks) || (session && session.checks),
    fault: (session && session.previewFault) || (session && session.tone === "bad" ? session.primary : null),
    hidden: !showPoints,
    fit: "cover",
    tone,
    cameraAngle: calibrating ? angle : coachingCameraAngle(),
    workingSide: poseFrame && poseFrame.workingSide,
    minVis: 0.45,
    calibrating,
    snapState: session && session.calibSnap,
    upperLocked: !!(session && session.calibReveal && session.calibReveal.shownUpper) || calibrationGroupLocked(pills, angle, "upper"),
    lowerLocked: !!(session && session.calibReveal && session.calibReveal.shownLower) || calibrationGroupLocked(pills, angle, "lower"),
    now: performance.now(),
  });
  applyLiveMirror(liveRefs.video, canvas);
}

function drawDemoSkeleton() {
  if (liveRefs.canvas) {
    liveRefs.canvas.classList.add("is-hidden");
    const ctx = liveRefs.canvas.getContext("2d");
    if (ctx) ctx.clearRect(0, 0, liveRefs.canvas.width, liveRefs.canvas.height);
  }
  if (liveRefs.video) liveRefs.video.classList.add("is-off");
  if (liveDemo && liveDemo.root) {
    liveDemo.root.classList.remove("is-hidden");
    const play = livePlayback(performance.now(), currentDemoId());
    showLivePlayback(liveDemo, currentDemoId(), play, { animate: true, videoId: currentVideoDemoId(), videoSide: currentVideoDemoSide() });
  }
}

function drawLiveStage(poseFrame) {
  if (!session) return;
  if (session.input === "demo") drawDemoSkeleton();
  else {
    if (liveRefs.video) liveRefs.video.classList.remove("is-off");
    drawLiveOverlay(poseFrame);
  }
}

function recapTotals(entry) {
  const reps = Math.max(0, Math.round(Number(entry && entry.totalReps) || 0));
  const minutes = Math.max(1, Math.round((Number(entry && entry.duration) || 0) / 60));
  const load = Number(entry && entry.bellWeightLb);
  const pounds = Number.isFinite(load) && load > 0 ? Math.round(reps * load) : 0;
  const sets = Math.max(0, Math.round(Number(entry && entry.setsCompleted) || 0));
  return { reps, minutes, pounds, sets };
}

function recapProgramLabel(entry) {
  if (!entry) return "Workout";
  if (entry.programId === "foundation" || /^Day /.test(entry.program || "")) {
    const day = String(entry.program || "").replace(/^Day\s+/, "") || "A";
    return `Foundation · Day ${day}`;
  }
  return entry.programName || entry.program || "Workout";
}

function renderSummary() {
  if (!summary) return renderHome();
  const totals = recapTotals(summary);
  const streak = workoutStreak(state.logs);
  const sync = summary.sync || { status: "idle" };
  const syncText = {
    idle: "Not synced yet",
    off: "GitHub sync off",
    paused: "Auto-sync is off — use Sync Now in Settings",
    syncing: "Syncing…",
    synced: "Synced to GitHub",
    error: sync.error || "Sync failed",
  }[sync.status] || "Not synced yet";
  const rows = Array.isArray(summary.recapExercises) && summary.recapExercises.length
    ? summary.recapExercises
    : (summary.exerciseSummary || []).map((row) => ({ id: row.id, name: row.name, dose: `${row.reps} reps`, reps: row.reps }));
  const weightLabel = summary.bellWeightLb ? `${summary.bellWeightLb} lb` : "Weight not set";
  const weightSet = !!(summary.bellWeightLb && Number(summary.bellWeightLb) > 0);
  const stats = [
    { id: "reps", value: formatGrouped(totals.reps), label: "Total reps", cls: "primary" },
    { id: "minutes", value: String(totals.minutes), label: totals.minutes === 1 ? "Minute" : "Minutes", cls: "" },
    weightSet
      ? { id: "pounds", value: formatGrouped(totals.pounds), label: "Pounds moved", hint: "", cls: "pounds" }
      : { id: "pounds", value: "—", label: "Pounds moved", hint: "Set weights to track", cls: "pounds is-unset" },
    { id: "sets", value: String(totals.sets), label: "Sets completed", cls: "" },
  ];
  const shell = el("div", { class: "shell finish-shell" }, [
    el("section", { class: "finish-recap" }, [
      el("div", { class: "recap-head" }, [
        el("p", { class: "kicker recap-kicker" }, [
          el("span", { class: "finish-check", text: "✓" }),
          el("span", { text: recapProgramLabel(summary) }),
        ]),
        el("div", { class: "recap-title-row" }, [
          el("h1", { class: "title", text: "Workout Complete" }),
          el("div", { class: "streak-badge", text: `${streak}-workout streak` }),
        ]),
        el("p", { class: "sub recap-sub", text: "Strong work. Ara counted every rep." }),
      ]),
      el("div", { class: "finish-stats recap-stats" }, stats.map((item) => el("div", { class: `stat recap-stat ${item.cls}`.trim(), "data-stat": item.id }, [
        el("b", { class: "recap-digits", "data-value": item.value, text: item.value }),
        el("span", { text: item.label }),
        item.hint ? el("small", { class: "recap-hint", text: item.hint }) : null,
      ]))),
      el("div", { class: "recap-section" }, [
        el("div", { class: "recap-section-head" }, [
          el("h2", { text: "Your workout" }),
          el("span", { text: `✓ ${rows.length} of ${summary.exerciseCount || rows.length} exercises` }),
        ]),
        el("div", { class: "recap-waiting", text: "Counting your workout…" }),
        el("ol", { class: "recap-timeline" }, rows.map((row) => el("li", { class: "recap-event" }, [
          el("img", { class: "recap-thumb", src: thumbSrc(row.id), alt: "" }),
          el("div", { class: "recap-event-copy" }, [
            el("h3", { text: row.name }),
            el("div", { class: "chips" }, [
              el("span", { class: "chip", text: row.dose || `${row.reps} reps` }),
              el("span", { class: `chip ${weightSet ? "cyan" : "quiet"}`, text: weightLabel }),
            ]),
          ]),
        ]))),
      ]),
      el("p", { class: "kicker", text: "How did that feel?" }),
      el("div", { class: "choice-row effort-row" }, [
        choice("easy", "Easy"),
        choice("right", "Just Right"),
        choice("tough", "Hard"),
      ]),
      summary.difficulty ? el("p", { class: "sub", text: describeAdjustment(summary.difficulty, state.modifiers) }) : el("p", { class: "sub", text: "One tap saves how the session felt." }),
      el("div", { class: `sync-badge${sync.status === "synced" ? " is-ok" : sync.status === "error" ? " is-bad" : ""}`, text: syncText }),
      el("div", { class: "row-actions" }, [
        el("button", { class: "ghost-btn", type: "button", onClick: () => copySummary(summary) }, "Copy Summary for Ara"),
        el("button", { class: "ghost-btn", type: "button", onClick: () => pushSummary({ manual: true }) }, "Sync now"),
        el("button", { class: "start-btn", type: "button", onClick: () => { if (!summary.difficulty) pushSummary(); releaseScreenAwake(); view = "home"; homeStep = "picker"; session = null; render(); } }, "Done"),
      ]),
    ]),
  ]);
  queueMicrotask(() => playRecap());
  return shell;
}

function playRecap() {
  if (view !== "summary" || !summary) return;
  const recap = document.querySelector(".finish-recap");
  if (!recap) return;
  const instant = prefersReducedMotion() || recapPlayedFor === summary.id;
  recapPlayedFor = summary.id;
  const totals = recapTotals(summary);
  const values = {
    reps: formatGrouped(totals.reps),
    minutes: String(totals.minutes),
    pounds: summary.bellWeightLb ? formatGrouped(totals.pounds) : "—",
    sets: String(totals.sets),
  };
  recap.querySelectorAll(".recap-digits").forEach((node) => {
    const key = node.closest("[data-stat]") && node.closest("[data-stat]").dataset.stat;
    const target = values[key] || node.dataset.value || "0";
    const roller = createRolodex(node, { value: instant ? target : String(target).replace(/\d/g, "0") });
    if (instant) roller.snap(target);
    else roller.spinUp(target, { stagger: 90 });
  });
  const settle = () => {
    const live = document.querySelector(".finish-recap");
    if (!live) return;
    const timeline = live.querySelector(".recap-timeline");
    const waiting = live.querySelector(".recap-waiting");
    if (waiting) waiting.classList.add("is-hidden");
    if (timeline) timeline.classList.add("is-ready");
    live.querySelectorAll(".recap-event").forEach((event) => event.classList.add("is-in"));
    live.classList.add("is-settled");
  };
  if (instant) {
    settle();
    return;
  }
  recap.classList.add("is-rolling");
  window.setTimeout(() => {
    const waiting = document.querySelector(".recap-waiting");
    if (waiting) waiting.classList.add("is-out");
  }, 900);
  window.setTimeout(settle, 1200);
}

function stat(value, label) {
  return el("div", { class: "stat" }, [el("b", { text: value }), el("span", { text: label })]);
}

function choice(id, label) {
  return el("button", {
    class: `choice${summary && summary.difficulty === id ? " is-on" : ""}`,
    type: "button",
    onClick: () => chooseDifficulty(id),
  }, label);
}

async function copySummary(entry) {
  const text = formatSummary(buildEntry({ ...entry, difficulty: entry.difficulty || null }));
  try {
    await navigator.clipboard.writeText(text);
    showToast("Summary copied.");
  } catch {
    showToast("Clipboard is blocked. The summary is in the session screen.");
  }
}

function openFraming() {
  audio.unlock();
  view = "framing";
  pose.stop();
  render();
  if (state.settings.demo) return;
  pose.startCamera(frameRefs.video, state.settings.cameraFacing || "environment").catch((error) => {
    showToast(cameraErrorMessage(error));
    if (frameRefs.status) frameRefs.status.textContent = cameraErrorMessage(error);
  });
}

function renderFraming() {
  frameRefs = {};
  const video = el("video", { class: "cam", playsinline: true, muted: true, autoplay: true });
  video.muted = true;
  applyLiveMirror(video, null);
  const status = el("h1", { class: "title", text: state.settings.demo ? "Practice skeleton is standing in" : "Looking for head to knees" });
  frameRefs.video = video;
  frameRefs.status = status;
  return el("div", { class: "shell" }, [
    el("header", { class: "topbar" }, [
      brand(),
      el("div", { class: "top-actions" }, [
        cameraFacingToggle("framing"),
        el("button", { class: "ghost-btn", type: "button", onClick: () => { pose.stop(); view = "home"; render(); } }, "Back"),
      ]),
    ]),
    el("div", { class: "live-grid" }, [
      el("div", { class: "stage is-idle" }, [
        el("div", { class: "stage-inner" }, [
          state.settings.demo ? el("img", { class: "fig", alt: "", src: figureSrc("lock") }) : video,
          el("div", { class: "veil" }, [
            status,
            el("p", { class: "veil-copy", text: "Side view. Back Wide, 4–6 ft away. Head to knees in frame — ankles can sit below the edge." }),
          ]),
        ]),
      ]),
      el("aside", { class: "rail" }, [
        el("section", { class: "card rail-card" }, [
          el("p", { class: "kicker", text: "Framing" }),
          el("h2", { class: "ex-name", text: "Phone on its side" }),
          el("p", { class: "sub", text: "The screen can mirror to the TV. You watch the TV. The phone watches you." }),
          el("button", { class: "start-btn", type: "button", onClick: () => { audio.unlock(); start("program", false); } }, "Start Workout"),
        ]),
      ]),
    ]),
  ]);
}

function paintFraming(poseFrame) {
  if (!frameRefs.status) return;
  applyLiveMirror(frameRefs.video, null);
  frameRefs.status.textContent = poseFrame && poseFrame.inFrame ? "Head to knees locked" : "Stand 4–6 ft away so head to knees fit";
}

function coachingCameraAngle() {
  if (!session) return "side";
  return cameraAngleForExercise(current());
}

function currentStanceCopy() {
  return liveCameraCopy(current(), coachingCameraAngle());
}

function framingHint(spec) {
  if (spec && (spec.exerciseId === "plank" || spec.exerciseId === "pushup")) {
    return "whole body in view";
  }
  if (spec && (spec.exerciseId === "trident" || spec.exerciseId === "russianTwist")) {
    return "seated, whole body in view";
  }
  if (spec && spec.exerciseId === "woodchop") {
    return "kneeling, whole body in view";
  }
  return "4–6 ft · head to knees";
}

function stancePill() {
  const angle = coachingCameraAngle();
  return el("p", {
    class: `stance-pill is-${angle}`,
    "data-angle": angle,
    text: liveCameraCopy(current(), angle),
  });
}

function liveCameraCopy(exercise, angle = cameraAngleForExercise(exercise)) {
  return cameraStanceCopy(angle || cameraAngleForExercise(exercise));
}

function restNextCopy(exercise) {
  const set = liveSetIndex(exercise, session.block);
  const side = sideHudLabel(exercise, 0);
  return `Next: Set ${set} of ${exercise.sets} · ${side}`;
}

function restHeadline() {
  const exercise = current();
  if (!exercise) return "Rest";
  const previous = previousCompletedExercise();
  if (previous && previous.id === exercise.id) {
    return `Next: Set ${liveSetIndex(exercise, session.block)} of ${exercise.sets}`;
  }
  return `Next: ${exercise.name}`;
}

function restUpcomingExercise() {
  if (!session) return null;
  return current();
}

function paintRestClock(ms) {
  if (!liveRefs.restClock) return;
  const label = clock(ms);
  if (liveRefs.restRolodex) liveRefs.restRolodex.setValue(label, { direction: "down" });
  else liveRefs.restClock.textContent = label;
  liveRefs.restClock.setAttribute("aria-label", label);
}

function paintRestFlip(upcoming) {
  if (!liveRefs.restUpNext || !upcoming) return;
  const title = liveRefs.restUpNext.querySelector(".rest-up-title");
  const kicker = liveRefs.restUpNext.querySelector(".rest-up-kicker");
  const video = liveRefs.restUpNext.querySelector("video");
  const chips = liveRefs.restUpNext.querySelector(".rest-up-chips");
  const exercise = current();
  const setsLeft = exercise && session && session.block < blocksFor(exercise);
  const nextExercise = session && session.plan && session.plan.exercises[session.index + 1];
  if (kicker) kicker.textContent = restHeadline();
  if (title) {
    title.textContent = setsLeft
      ? `${exercise.name} · ${formatDose(exercise)}`
      : (nextExercise ? `${nextExercise.name} · ${formatDose(nextExercise)}` : "Workout complete");
  }
  if (liveRefs.restDone) {
    const done = session && session.plan && session.plan.exercises[Math.max(0, session.index - (session.block === 0 ? 1 : 0))];
    const copy = liveRefs.restDone.querySelector(".rest-done-copy");
    const previous = previousCompletedExercise();
    if (copy) copy.textContent = previous ? `${previous.name} · completed` : "Rest · get ready for the next move";
    liveRefs.restDone.classList.toggle("is-hidden", false);
    void done;
  }
  if (chips) {
    chips.replaceChildren();
    chips.append(
      el("span", { class: "chip", text: formatDose(upcoming).replace(" × ", " × ") }),
      el("span", { class: "chip cyan", text: bellWeightLb(state.settings) ? `${bellWeightLb(state.settings)} lb` : "Weight not set" }),
      el("span", { class: "chip", text: cameraStanceCopy(cameraAngleForExercise(upcoming)) }),
    );
  }
  if (video) {
    const src = `assets/videos/${upcoming.id}.mp4?v=${VERSION}`;
    const poster = thumbSrc(upcoming.id);
    if (video.getAttribute("poster") !== poster) video.setAttribute("poster", poster);
    if (video.getAttribute("src") !== src) video.setAttribute("src", src);
    video.muted = true;
    video.play().catch(() => {});
  }
  if (liveRefs.restPreview) {
    const previewId = (setsLeft ? exercise : (nextExercise || exercise) || upcoming).id;
    const previewSrc = thumbSrc(previewId);
    if (liveRefs.restPreview.getAttribute("src") !== previewSrc) liveRefs.restPreview.setAttribute("src", previewSrc);
  }
  if (liveRefs.restCues) {
    const cueExercise = setsLeft ? exercise : (nextExercise || exercise || upcoming);
    const cues = cueExercise && cueExercise.cues ? [cueExercise.cues.good, cueExercise.cues.depth || cueExercise.cues.lockout].filter(Boolean) : [];
    liveRefs.restCues.replaceChildren(...cues.slice(0, 2).map((text) => el("p", { class: "rest-cue", text })));
  }
  const key = `${session ? session.index : 0}:${session ? session.block : 0}:${upcoming.id}`;
  if (restFlipKey !== key) {
    restFlipKey = key;
    liveRefs.restUpNext.classList.remove("is-flipping");
    if (!prefersReducedMotion()) {
      void liveRefs.restUpNext.offsetWidth;
      liveRefs.restUpNext.classList.add("is-flipping");
    }
  }
}

function previousCompletedExercise() {
  if (!session || !session.plan) return null;
  if (session.block > 0) return current();
  if (session.index > 0) return session.plan.exercises[session.index - 1] || null;
  return null;
}

function recapExerciseRows(activeSession) {
  if (!activeSession || !activeSession.plan) return [];
  const seen = new Set();
  const rows = [];
  const list = activeSession.plan.homeExercises || activeSession.plan.exercises || [];
  for (const exercise of list) {
    if (!exercise || seen.has(exercise.id)) continue;
    seen.add(exercise.id);
    const logged = activeSession.formLog && activeSession.formLog.exercises && activeSession.formLog.exercises[exercise.id];
    rows.push({
      id: exercise.id,
      name: exercise.name,
      dose: formatDose(exercise),
      reps: logged ? logged.reps : 0,
      sets: exercise.sets,
    });
  }
  return rows;
}

function currentTutorial() {
  const exercise = current();
  const tutorial = exercise.tutorial || {};
  const angle = cameraAngleForExercise(exercise);
  return {
    name: exercise.name,
    pattern: exercise.pattern,
    exerciseId: exercise.id,
    cameraAngle: angle,
    camera: cameraStanceCopy(angle),
    titles: tutorial.titles || exercise.howto || [],
    steps: tutorial.steps || [exercise.detail, exercise.cues.good, exercise.cues.lockout],
    watch: tutorial.watch || exercise.cues.spine,
  };
}

function currentGuideHolds() {
  return GUIDE_HOLD_MS;
}

function currentSideGuideHolds() {
  return SIDE_GUIDE_HOLD_MS;
}

function currentGuideHoldMs(step = guideAnimStep) {
  const holds = currentGuideHolds();
  if (Array.isArray(holds)) return holds[Math.max(0, Math.min(holds.length - 1, step || 0))] || GUIDE_HOLD_MS;
  return holds;
}

function currentSideGuideHoldMs(step = panelAnimStep) {
  const holds = currentSideGuideHolds();
  if (Array.isArray(holds)) return holds[Math.max(0, Math.min(holds.length - 1, step || 0))] || SIDE_GUIDE_HOLD_MS;
  return holds;
}

function guidePlayback(t, hold = currentGuideHolds()) {
  return holdPlayback(t, hold);
}

function guideStepLabel(spec, step) {
  const title = (spec.titles && spec.titles[step]) || demoStepTitle(currentDemoId(), step) || `Step ${step + 1}`;
  return `Step ${step + 1} of ${DEMO_STEP_COUNT} · ${title}`;
}

function paintGuideProgress(phase) {
  if (!guideRefs.progressFill) return;
  const pct = Math.max(0, Math.min(1, phase || 0)) * 100;
  guideRefs.progressFill.style.width = `${pct}%`;
}

function syncGuideChrome(step) {
  const spec = currentTutorial();
  const stanceAngle = coachingCameraAngle();
  if (guideRefs.step) guideRefs.step.textContent = guideStepLabel(spec, step);
  if (guideRefs.steps) guideRefs.steps.forEach((item, index) => item.classList.toggle("is-on", index === step));
  if (guideRefs.stance) {
    guideRefs.stance.textContent = liveCameraCopy(current(), stanceAngle);
    guideRefs.stance.dataset.angle = stanceAngle;
    guideRefs.stance.className = `stance-pill is-${stanceAngle}`;
  }
  if (guideRefs.framing) guideRefs.framing.textContent = "";
}

function paintGuideFigure() {
  if (!guideDemo) return;
  showDemoStep(guideDemo, currentDemoId(), guideAnimStep, { animate: true, phase: 1, videoId: currentVideoDemoId(), videoSide: currentVideoDemoSide() });
}

function resumeGuideVideo() {
  if (!guideOpen) return;
  resumeDemoVideo(guideDemo);
}

function stopGuideAnim() {
  if (guideRaf) cancelAnimationFrame(guideRaf);
  guideRaf = 0;
}

function stopPanelAnim() {
  if (panelRaf) cancelAnimationFrame(panelRaf);
  panelRaf = 0;
}

function paintPanelFigure() {
  if (!panelDemo) return;
  const play = livePlayback(performance.now(), currentDemoId());
  showLivePlayback(panelDemo, currentDemoId(), play, { animate: true, videoId: currentVideoDemoId(), videoSide: currentVideoDemoSide() });
}

function startPanelAnim() {
  if (panelRaf || view !== "live" || !panelDemo) return;
  const tick = (now) => {
    if (view !== "live" || !session || !panelDemo) {
      panelRaf = 0;
      return;
    }
    const play = livePlayback(now, currentDemoId());
    panelAnimStep = play.index;
    paintDemoViews(guideOpen ? guideAnimStep : panelAnimStep, { animate: true, panelStep: panelAnimStep, play });
    if (liveRefs.stance) {
      const stanceAngle = coachingCameraAngle();
      liveRefs.stance.textContent = currentStanceCopy();
      liveRefs.stance.dataset.angle = stanceAngle;
      liveRefs.stance.className = `stance-pill is-${stanceAngle}`;
    }
    panelRaf = requestAnimationFrame(tick);
  };
  panelRaf = requestAnimationFrame(tick);
}

function startGuideAnim() {
  stopGuideAnim();
  const started = performance.now();
  const tick = (now) => {
    if (!guideOpen || !guideRefs.step) return;
    const t = now - started;
    const play = guidePlayback(t, currentGuideHolds());
    const step = play.step;
    guideAnimStep = step;
    paintDemoViews(step, { animate: true, panelStep: panelAnimStep, guidePhase: play.phase });
    syncGuideChrome(step);
    paintGuideProgress(play.phase);
    resumeGuideVideo();
    guideRaf = requestAnimationFrame(tick);
  };
  tick(started);
}

function guideHowToLines(exercise) {
  const lines = (exercise && exercise.howto) || [];
  return lines.slice(0, 4);
}

function renderGuide() {
  const spec = currentTutorial();
  const exercise = current();
  const guide = exerciseGuide(exercise && exercise.id);
  const howLines = guideHowToLines(exercise);
  const steps = howLines.map((text, index) => el("li", {}, [
    el("b", { text: String(index + 1) }),
    el("span", { text }),
  ]));
  guideDemo = createDemoStage({ label: "How to do it demo" });
  const stance = stancePill();
  const framing = el("span", { class: "guide-framing is-hidden", text: "" });
  const stepsList = el("ol", { class: "guide-steps" }, steps);
  const progressFill = el("i", { class: "guide-progress-fill" });
  const tabs = [
    ["howto", "How to"],
    ["cues", "Form cues"],
    ["easier", "Easier version"],
  ].map(([id, label]) => el("button", {
    class: `guide-tab${guideTab === id ? " is-on" : ""}`,
    type: "button",
    role: "tab",
    "data-tab": id,
    "aria-selected": guideTab === id ? "true" : "false",
    onClick: () => setGuideTab(id),
  }, label));
  const cueGrid = el("div", { class: "guide-cues" }, (guide.cues || []).slice(0, 4).map((cue) => el("div", { class: "guide-cue" }, [
    el("span", { class: "guide-cue-icon", "aria-hidden": "true", text: cue.icon }),
    el("b", { text: cue.title }),
    el("small", { text: cue.detail }),
  ])));
  const easierSteps = el("ol", { class: "guide-steps guide-easier-steps" }, ((guide.easier && guide.easier.steps) || []).slice(0, 4).map((text, index) => el("li", {}, [
    el("b", { text: String(index + 1) }),
    el("span", { text }),
  ])));
  const easierCard = el("div", { class: "guide-easier-card" }, [
    el("div", {}, [
      el("p", { class: "guide-easier-kicker", text: "Showing easier option" }),
      el("h3", { text: `Easier: ${(guide.easier && guide.easier.name) || exercise.name}` }),
    ]),
    el("span", { class: "chip", text: formatDose(exercise) }),
  ]);
  guideRefs = {
    demo: guideDemo,
    step: el("div", { class: "guide-step", text: guideStepLabel(spec, 0) }),
    steps,
    stepsList,
    stance,
    framing,
    progressFill,
    tabs,
    cueGrid,
    easierCard,
    easierSteps,
    demoLabel: el("div", { class: "guide-demo-label", text: "Silent demo" }),
    contentHead: el("div", { class: "guide-content-head" }, [
      el("h3", { class: "guide-content-title", text: "How to do it" }),
      el("span", { class: "guide-content-count", text: "4 steps" }),
    ]),
    sheet: null,
  };
  const sheet = el("div", { class: `card guide-sheet${guideTab === "easier" ? " is-easier" : ""}`, role: "dialog", "aria-modal": "true", "aria-label": "Full Guide" }, [
    el("div", { class: "guide-demo" }, [
      guideDemo.root,
      guideRefs.demoLabel,
      guideRefs.step,
      el("div", { class: "guide-progress", "aria-hidden": "true" }, [progressFill]),
    ]),
    el("div", { class: "guide-copy" }, [
      el("div", { class: "guide-copy-head" }, [
        el("div", { class: "guide-title-row guide-meta" }, [
          el("h2", { text: spec.name }),
          stance,
          framing,
        ]),
        el("div", { class: "guide-tabs", role: "tablist", "aria-label": "Exercise information" }, tabs),
      ]),
      easierCard,
      guideRefs.contentHead,
      stepsList,
      cueGrid,
      easierSteps,
      el("p", { class: "guide-watch", text: `Watch out for: ${spec.watch}` }),
      el("p", { class: "guide-hand", text: "Raise a hand to continue" }),
      el("button", { class: `guide-gotit${session && session.input === "demo" ? "" : " is-hidden"}`, type: "button", onClick: () => { audio.unlock(); closeGuide(); } }, "Got it"),
    ]),
  ]);
  guideRefs.sheet = sheet;
  paintGuideTab();
  const scrim = el("div", {
    class: "guide-modal",
    onClick: (event) => {
      if (event.target !== scrim) return;
      if (session && session.input === "demo") closeGuide();
    },
  }, [sheet]);
  return scrim;
}

function setGuideTab(tab) {
  guideTab = tab === "cues" || tab === "easier" ? tab : "howto";
  paintGuideTab();
  resumeGuideVideo();
}

function paintGuideTab() {
  if (!guideRefs.sheet) return;
  const easier = guideTab === "easier";
  const cues = guideTab === "cues";
  guideRefs.sheet.classList.toggle("is-easier", easier);
  guideRefs.sheet.classList.toggle("is-cues", cues);
  (guideRefs.tabs || []).forEach((tab) => {
    const on = tab.dataset.tab === guideTab;
    tab.classList.toggle("is-on", on);
    tab.setAttribute("aria-selected", on ? "true" : "false");
  });
  if (guideRefs.stepsList) guideRefs.stepsList.classList.toggle("is-hidden", guideTab !== "howto");
  if (guideRefs.cueGrid) guideRefs.cueGrid.classList.toggle("is-hidden", !cues);
  if (guideRefs.easierCard) guideRefs.easierCard.classList.toggle("is-hidden", !easier);
  if (guideRefs.easierSteps) guideRefs.easierSteps.classList.toggle("is-hidden", !easier);
  if (guideRefs.demoLabel) {
    guideRefs.demoLabel.textContent = easier ? "Easier option" : "Silent demo";
  }
  if (guideRefs.contentHead) {
    const title = guideRefs.contentHead.querySelector(".guide-content-title");
    const count = guideRefs.contentHead.querySelector(".guide-content-count");
    if (title) title.textContent = easier ? "How to do the easier version" : cues ? "Form cues from Ara" : "How to do it";
    if (count) count.textContent = cues ? "4 cues" : "4 steps";
  }
}

function openGuide(options = {}) {
  if (!session || view !== "live") return;
  guideOpen = true;
  guideTab = "howto";
  guideAnimStep = 0;
  session.guideOpen = true;
  session.guideContinue = !!options.startAfter;
  const existing = root.querySelector(".guide-modal");
  if (existing) existing.remove();
  root.append(renderGuide());
  startGuideAnim();
  paint(session.lastPose);
  resumeGuideVideo();
  if (options.speak) {
    speakTutorial();
    resumeGuideVideo();
    requestAnimationFrame(() => resumeGuideVideo());
  }
}

function closeGuide() {
  if (!guideOpen) return;
  audio.stopSpeech();
  const shouldContinue = !!(session && session.guideContinue);
  guideOpen = false;
  if (session) {
    session.guideOpen = false;
    session.guideContinue = false;
  }
  stopGuideAnim();
  guideDemo = null;
  const existing = root.querySelector(".guide-modal");
  if (existing) existing.remove();
  guideRefs = {};
  if (shouldContinue) continueAfterGuide();
  else if (session) paint(session.lastPose);
}

function speechEngine() {
  if (!voiceCommandsEnabled()) return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function voiceCommandsEnabled() {
  return state.settings.voiceCommands === true;
}

function paintVoiceHint() {
  if (!liveRefs.voiceHint) return;
  const label = liveRefs.voiceHint.querySelector(".voice-label");
  if (!voiceCommandsEnabled()) {
    liveRefs.voiceHint.classList.remove("is-hidden", "is-on");
    liveRefs.voiceHint.classList.add("is-off");
    if (label) label.textContent = "Mic off";
    liveRefs.voiceHint.setAttribute("aria-label", "Microphone commands off");
    return;
  }
  liveRefs.voiceHint.classList.remove("is-off");
  liveRefs.voiceHint.classList.toggle("is-on", !!voiceListening);
  liveRefs.voiceHint.classList.toggle("is-hidden", !voiceListening);
  if (label) label.textContent = "\"help\" · \"done\"";
  liveRefs.voiceHint.setAttribute("aria-label", voiceListening ? "Listening for help or done" : "Microphone commands on");
}

function setVoiceCommands(enabled) {
  state.settings.voiceCommands = !!enabled;
  state.settings.micDefaultOffMigrated = true;
  persist();
  if (voiceCommandsEnabled()) {
    if (canListenForVoice()) startVoiceListen();
    else paintVoiceHint();
  } else {
    haltSpeechRecognition();
  }
}

function workoutActivelyRunning() {
  if (!session || view !== "live") return false;
  if (session.pausedManual) return false;
  if (session.input === "demo") return true;
  return session.input === "camera" && session.cameraState === "live" && poseStatus.trackerReady && poseStatus.streamActive;
}

function canListenForVoice() {
  return !document.hidden && voiceCommandsEnabled() && workoutActivelyRunning() && !trackerStillStarting();
}

function haltSpeechRecognition() {
  voiceWanted = false;
  voiceListening = false;
  clearTimeout(voiceRestartTimer);
  voiceRestartTimer = 0;
  const rec = voiceRec;
  voiceRec = null;
  if (rec) {
    rec.onend = null;
    rec.onresult = null;
    rec.onerror = null;
    rec.onaudiostart = null;
    rec.onsoundstart = null;
    rec.onspeechstart = null;
    rec.onspeechend = null;
    rec.onnomatch = null;
    try {
      if (typeof rec.abort === "function") rec.abort();
    } catch {
      /* WebKit may already have torn the session down. */
    }
    try {
      rec.stop();
    } catch {
      /* Recognition may already be idle. */
    }
  }
  paintVoiceHint();
}

function stopVoiceListen() {
  haltSpeechRecognition();
}

function releaseCapture() {
  haltSpeechRecognition();
  pose.stop();
}

function handleVoiceCommand(raw) {
  const said = String(raw || "").toLowerCase();
  if (/\bdone\b/.test(said)) {
    if (guideOpen) {
      closeGuide();
      return;
    }
    showToast("Workout ended.");
    leaveLive();
    return;
  }
  if (/\bhelp\b/.test(said)) speakHelp();
}

function trackerStillStarting() {
  return !!(session && session.input === "camera" && (session.cameraState === "starting" || session.cameraState === "loading" || poseStatus.trackerLoading));
}

function startVoiceListen() {
  if (!canListenForVoice()) {
    paintVoiceHint();
    return;
  }
  const Engine = speechEngine();
  if (!Engine) return;
  voiceWanted = true;
  if (voiceRec) return;
  try {
    const rec = new Engine();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = "en-US";
    rec.onresult = (event) => {
      if (!voiceWanted || !canListenForVoice() || audio.speaking) return;
      const last = event.results && event.results[event.results.length - 1];
      const text = last && last[0] && last[0].transcript;
      if (text) handleVoiceCommand(text);
    };
    rec.onerror = () => {
      voiceListening = false;
    };
    rec.onend = () => {
      voiceListening = false;
      if (!voiceWanted || !canListenForVoice()) return;
      clearTimeout(voiceRestartTimer);
      voiceRestartTimer = setTimeout(() => {
        if (!voiceWanted || !canListenForVoice() || voiceRec !== rec) return;
        if (audio.speaking) {
          startVoiceListen();
          return;
        }
        try {
          rec.start();
          voiceListening = true;
          paintVoiceHint();
        } catch {
          voiceListening = false;
        }
      }, 280);
    };
    voiceRec = rec;
    rec.start();
    voiceListening = true;
    paintVoiceHint();
  } catch {
    voiceListening = false;
    voiceRec = null;
  }
}

function syncVoiceListen() {
  if (!canListenForVoice()) {
    if (voiceRec || voiceWanted || voiceListening) haltSpeechRecognition();
    return;
  }
  if (!voiceWanted) {
    startVoiceListen();
    return;
  }
  if (audio.speaking) {
    if (voiceRec && voiceListening) {
      try {
        voiceRec.stop();
      } catch {
        /* ignore */
      }
      voiceListening = false;
    }
    return;
  }
  if (voiceRec && !voiceListening) {
    try {
      voiceRec.start();
      voiceListening = true;
    } catch {
      /* start() throws if already started */
    }
  } else if (!voiceRec) startVoiceListen();
  paintVoiceHint();
}

function openSettings() {
  modalOpen = true;
  const existing = root.querySelector(".modal");
  if (existing) existing.remove();
  root.append(renderSettings());
}

function closeSettings() {
  modalOpen = false;
  const existing = root.querySelector(".modal");
  if (existing) existing.remove();
}

function renderSettings() {
  const creds = loadGithub();
  const repoInput = el("input", { type: "text", placeholder: "owner/repo", autocomplete: "off", value: creds.repo, spellcheck: "false" });
  const tokenInput = el("input", { type: "password", placeholder: "Fine-grained token", autocomplete: "off", spellcheck: "false" });
  tokenInput.value = creds.token;
  const currentLb = bellWeightLb(state.settings);
  const weightInput = el("input", { type: "number", min: "1", max: "150", step: "0.5", placeholder: "Custom lb", value: currentLb && !BELL_WEIGHTS_LB.includes(currentLb) ? String(currentLb) : "" });
  const weightChoices = [null, ...BELL_WEIGHTS_LB];
  const perWeek = el("input", { type: "number", min: "1", max: "7", value: String(state.settings.sessionsPerWeek) });
  const time = el("input", { type: "time", value: state.settings.reminderTime });
  const autoSyncOn = autoSyncEnabled();
  const status = el("p", { class: "help", text: creds.repo
    ? (autoSyncOn ? "Saved on this device only." : "Saved on this device. Auto-sync is off — tap Sync Now to push.")
    : "Not configured." });
  const autoSyncHelp = el("p", { class: "help", text: autoSyncHelpText() });
  const autoSyncToggle = el("button", {
    class: `ghost-btn auto-sync-toggle${autoSyncOn ? " is-on" : ""}`,
    type: "button",
    "aria-pressed": autoSyncOn ? "true" : "false",
    onClick: () => {
      audio.unlock();
      state.settings.autoSync = !autoSyncEnabled();
      persist();
      const on = autoSyncEnabled();
      autoSyncToggle.classList.toggle("is-on", on);
      autoSyncToggle.setAttribute("aria-pressed", on ? "true" : "false");
      autoSyncToggle.textContent = on ? "Auto-sync workouts: On" : "Auto-sync workouts: Off";
      autoSyncHelp.textContent = autoSyncHelpText();
      if (loadGithub().repo) {
        status.textContent = on ? "Saved on this device only." : "Saved on this device. Auto-sync is off — tap Sync Now to push.";
      }
      showToast(on ? "Auto-sync workouts on." : "Auto-sync workouts off.");
    },
  }, autoSyncOn ? "Auto-sync workouts: On" : "Auto-sync workouts: Off");
  const dialog = el("div", { class: "card dialog settings-dialog", role: "dialog", "aria-modal": "true", "aria-label": "Settings" }, [
    el("div", { class: "kicker-row settings-head" }, [
      el("h2", { text: "Settings" }),
      el("button", { class: "ghost-btn settings-close", type: "button", onClick: closeSettings }, "Close"),
    ]),
    el("p", { class: "ver", text: `v${VERSION} · cache ${CACHE_NAME}` }),
    settingsCard("Credits", [
      el("p", { class: "help credits-copy" }, [
        "3D anatomical skeleton clips are derived from Charleeh/ecorche (BodyParts3D by The Database Center for Life Science and Z-Anatomy), licensed under ",
        el("a", {
          href: "https://creativecommons.org/licenses/by-sa/4.0/",
          target: "_blank",
          rel: "noopener noreferrer",
          text: "CC BY-SA 4.0",
        }),
        ".",
      ]),
    ]),
    settingsCard("Training", [
      tvButton(),
      fullScreenTvButton(),
      progressionCard(phaseIndex(state.stats.daySessions)),
      el("p", { class: "help", text: "TV Mirror Mode and progression live in Settings or Week N." }),
    ]),
    settingsCard("Audio", [
      el("div", { class: "seg" }, ["full", "chimes", "muted"].map((mode) => el("button", {
        class: `ghost-btn${state.settings.audioMode === mode || (mode === "full" && state.settings.audioMode === "short") ? " is-on" : ""}`,
        type: "button",
        onClick: () => {
          audio.unlock();
          state.settings.audioMode = mode;
          audio.setMode(mode);
          persist();
          if (mode !== "chimes" && mode !== "muted") audio.preview();
          closeSettings();
          openSettings();
        },
      }, { full: "Ara + Beeps", chimes: "Beeps Only", muted: "Muted" }[mode]))),
      el("button", {
        class: `ghost-btn rep-chime-toggle${state.settings.repChime !== false ? " is-on" : ""}`,
        type: "button",
        "aria-pressed": state.settings.repChime !== false ? "true" : "false",
        onClick: () => {
          audio.unlock();
          state.settings.repChime = state.settings.repChime === false;
          audio.setRepChime(state.settings.repChime !== false);
          persist();
          showToast(state.settings.repChime !== false ? "Rep chime on." : "Rep chime off.");
          closeSettings();
          openSettings();
        },
      }, state.settings.repChime !== false ? "Rep chime: On" : "Rep chime: Off"),
      el("p", { class: "help", text: "Soft tick on each clean rep. The last two reps of a set get a slightly higher double-chime. Music on iPhone stays in the background." }),
      el("button", {
        class: "ghost-btn test-voice",
        type: "button",
        onClick: () => {
          audio.unlock();
          if (state.settings.audioMode === "chimes" || state.settings.audioMode === "muted") {
            state.settings.audioMode = "full";
            audio.setMode("full");
            persist();
          }
          audio.preview();
          showToast("If you still hear nothing, check the iPhone Ring/Silent switch and volume.");
        },
      }, "Test Voice"),
      el("p", { class: "help", text: "Ara’s coaching needs one tap to unlock sound on iPhone. If the Ring/Silent switch is on mute, or volume is down, Safari stays quiet." }),
    ]),
    settingsCard("Mic commands", [
      el("button", {
        class: `ghost-btn mic-commands-toggle${voiceCommandsEnabled() ? " is-on" : ""}`,
        type: "button",
        "aria-pressed": voiceCommandsEnabled() ? "true" : "false",
        onClick: () => {
          audio.unlock();
          const next = !voiceCommandsEnabled();
          setVoiceCommands(next);
          showToast(next ? "Mic commands on. Say help or done during a workout." : "Mic commands off.");
          closeSettings();
          openSettings();
          if (view === "live") paint(session && session.lastPose);
        },
      }, voiceCommandsEnabled() ? "Mic commands (“help” / “done”): on" : "Mic commands (“help” / “done”): off"),
      el("p", { class: "help", text: "Off by default. iOS Safari can hold the microphone open if this is enabled." }),
    ]),
    settingsCard("Camera", [
      cameraFacingToggle("settings"),
      el("button", {
        class: `ghost-btn mirror-toggle${liveVideoMirrored() ? " is-on" : ""}`,
        type: "button",
        "aria-pressed": liveVideoMirrored() ? "true" : "false",
        onClick: () => {
          audio.unlock();
          state.settings.mirrorLiveVideo = !liveVideoMirrored();
          persist();
          showToast(liveVideoMirrored() ? "Live video mirrored like a gym mirror." : "Live video unmirrored.");
          closeSettings();
          openSettings();
          if (view === "live") paint(session && session.lastPose);
        },
      }, liveVideoMirrored() ? "Mirror live video: on" : "Mirror live video: off"),
      el("p", { class: "help", text: "Back (Wide) uses the rear ultra-wide lens when this phone exposes it. Mirror live video is on by default for Front and Back so Apple TV feels like a gym mirror. HUD text stays left-to-right." }),
    ]),
    settingsCard("Main menu", [
      el("button", {
        class: `ghost-btn menu-launch-toggle${menuExercisesClickable() ? " is-on" : ""}`,
        type: "button",
        "aria-pressed": menuExercisesClickable() ? "true" : "false",
        onClick: () => {
          audio.unlock();
          state.settings.menuExerciseLaunch = !menuExercisesClickable();
          persist();
          const on = menuExercisesClickable();
          showToast(on ? "Main-menu exercises can start on tap." : "Main-menu exercises stay display-only.");
          closeSettings();
          openSettings();
          if (view === "home") render();
        },
      }, menuExercisesClickable() ? "Tap exercises to start: On" : "Tap exercises to start: Off"),
      el("p", { class: "help", text: "Off by default so the main menu stays accidental-tap-safe. Turn this on to start one exercise directly from the home list." }),
    ]),
    settingsCard("Body points", [
      el("button", {
        class: "ghost-btn",
        type: "button",
        onClick: () => {
          audio.unlock();
          state.settings.showPoints = state.settings.showPoints === false;
          persist();
          showToast(state.settings.showPoints ? "Body points on." : "Body points hidden.");
          closeSettings();
          if (view === "live") paint(session && session.lastPose);
          else render();
        },
      }, state.settings.showPoints === false ? "Body points: off" : "Body points: on"),
    ]),
    settingsCard("Practice", [
      el("button", {
        class: "ghost-btn",
        type: "button",
        onClick: () => {
          audio.unlock();
          closeSettings();
          start("program", true);
        },
      }, "Try Demo Mode"),
    ]),
    settingsCard("Skeleton lighting", [
      el("div", { class: "seg" }, THEMES.map((theme) => {
        const open = state.unlockedThemes.includes(theme.id);
        return el("button", {
          class: `ghost-btn${state.settings.theme === theme.id ? " is-on" : ""}`,
          type: "button",
          disabled: open ? false : true,
          onClick: () => {
            if (!open) return;
            state.settings.theme = theme.id;
            persist();
            applyChrome();
            closeSettings();
            openSettings();
          },
        }, open ? theme.name : `${theme.name} · locked`);
      })),
    ]),
    settingsCard("Optional bell weight", [
      el("div", { class: "weight-picks" }, weightChoices.map((lb) => el("button", {
        class: `ghost-btn weight-pick${(lb == null && !currentLb) || lb === currentLb ? " is-on" : ""}`,
        type: "button",
        onClick: () => {
          audio.unlock();
          state.settings.weight = lb;
          state.settings.weightUnit = "lb";
          persist();
          showToast(lb ? `${lb} lb saved for your log only.` : "Bell weight cleared.");
          closeSettings();
          openSettings();
        },
      }, lb == null ? "None" : `${lb} lb`))),
      el("div", { class: "row-actions" }, [
        weightInput,
        el("button", { class: "ghost-btn", type: "button", onClick: () => {
          const value = Number(weightInput.value);
          state.settings.weight = Number.isFinite(value) && value > 0 ? value : null;
          state.settings.weightUnit = "lb";
          persist();
          showToast(state.settings.weight ? "Saved for your log only." : "Weight cleared.");
          closeSettings();
          openSettings();
        } }, "Save custom lb"),
      ]),
      el("p", { class: "help", text: "Never shown on the live workout screen. Leave None if you don't want load tracked." }),
    ]),
    settingsCard("Week rhythm", [
      el("div", { class: "row-actions" }, [
        perWeek,
        time,
        el("button", { class: "ghost-btn", type: "button", onClick: () => {
          state.settings.sessionsPerWeek = Math.min(7, Math.max(1, Number(perWeek.value) || 3));
          state.settings.reminderTime = time.value || "07:00";
          persist();
          showToast("Week goal saved.");
        } }, "Save goal"),
        el("button", { class: "ghost-btn", type: "button", onClick: () => download("kb-coach.ics", buildIcs(state.settings), "text/calendar") }, "Add to Apple Calendar"),
      ]),
    ]),
    settingsCard("Backup", [
      el("div", { class: "row-actions" }, [
        el("button", { class: "ghost-btn", type: "button", onClick: () => download("kb-coach-backup.json", JSON.stringify(exportPayload(state, audio.bagSnapshot()), null, 2), "application/json") }, "Export JSON"),
        el("button", { class: "ghost-btn", type: "button", onClick: pickBackup }, "Import JSON"),
        el("button", { class: "ghost-btn", type: "button", onClick: () => copySummary(latestEntry()) }, "Copy Summary for Ara"),
      ]),
    ]),
    settingsCard("Recent sessions", [
      el("ul", { class: "history" }, state.logs.slice(-6).reverse().map((log) => el("li", { text: `${log.date} · ${log.program} · ${log.totalReps} reps · ${log.cleanPct}% clean` })) ),
      state.logs.length ? null : el("p", { class: "help", text: "No sessions yet." }),
    ]),
    settingsCard("Private GitHub sync", [
      el("p", { class: "help", text: "Optional. A fine-grained token with Contents on one private repo, stored only in localStorage on this device. It is not in the backup and not written into the app." }),
      autoSyncToggle,
      autoSyncHelp,
      el("label", { class: "field" }, ["Repo", repoInput]),
      el("label", { class: "field" }, ["Token", tokenInput]),
      status,
      el("div", { class: "row-actions" }, [
        el("button", { class: "ghost-btn", type: "button", onClick: async () => {
          const repo = parseRepo(repoInput.value);
          const token = parseToken(tokenInput.value);
          if (!repo || !token) {
            status.textContent = "Use owner/repo and a token of letters, numbers, _ or -.";
            return;
          }
          saveGithub({ repo, token });
          if (!autoSyncEnabled()) {
            status.textContent = "Saved on this device. Auto-sync is off — tap Sync Now to push.";
            return;
          }
          if (!unsyncedLogs().length) {
            status.textContent = "Saved on this device only.";
            return;
          }
          status.textContent = "Saved on this device. Syncing…";
          const result = await backfillLocalWorkouts({ repo, token });
          status.textContent = result.ok
            ? (result.unchanged ? "Saved on this device. Already up to date." : `Saved on this device. ${syncedCountLabel(result.count)}`)
            : `Saved on this device. Sync failed: ${result.error}`;
        } }, "Save token"),
        el("button", { class: "ghost-btn", type: "button", onClick: async () => {
          status.textContent = "Checking…";
          const result = await checkRepo({ repo: repoInput.value, token: tokenInput.value });
          status.textContent = result.ok ? "Repo reachable." : result.error;
        } }, "Check access"),
        el("button", { class: "ghost-btn", type: "button", onClick: async () => {
          const creds = githubCredsFromForm(repoInput.value, tokenInput.value);
          if (!parseRepo(creds.repo) || !parseToken(creds.token)) {
            status.textContent = "Add a valid repo and token first.";
            return;
          }
          if (!state.logs.length) {
            status.textContent = "No local workouts to sync yet.";
            return;
          }
          status.textContent = "Syncing…";
          const result = await backfillLocalWorkouts(creds, { resyncAll: unsyncedLogs().length === 0 });
          status.textContent = result.ok
            ? (result.unchanged ? "Already up to date." : syncedCountLabel(result.count))
            : result.error;
        } }, "Sync Now"),
        el("button", { class: "ghost-btn", type: "button", onClick: () => { clearGithub(); tokenInput.value = ""; repoInput.value = ""; status.textContent = "Removed from this device."; } }, "Remove token"),
      ]),
    ]),
    settingsCard("Reset", [
      el("button", { class: "text-btn", type: "button", onClick: (event) => {
        if (event.currentTarget.dataset.armed !== "1") {
          event.currentTarget.dataset.armed = "1";
          event.currentTarget.textContent = "Tap again to erase this device";
          return;
        }
        state = saveState({ version: 1 });
        clearGithub();
        audio.replaceBags({});
        summary = null;
        session = null;
        selectedDay = "A";
        view = "home";
        releaseScreenAwake();
        closeSettings();
        render();
        showToast("Progress on this device was cleared.");
      } }, "Reset progress"),
    ]),
  ]);
  const scrim = el("div", { class: "modal settings-modal", onClick: (event) => { if (event.target === scrim) closeSettings(); } }, [dialog]);
  return scrim;
}

function latestEntry() {
  const log = state.logs[state.logs.length - 1];
  if (!log) {
    return { date: localISODate(), program: "No sessions yet", duration: 0, totalReps: 0, cleanPct: 0, difficulty: null, prs: [], weeklyCount: 0, id: "none" };
  }
  return log;
}

function download(filename, text, type) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const link = el("a", { href: url, download: filename });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function pickBackup() {
  const input = el("input", { type: "file", accept: "application/json" });
  input.addEventListener("change", () => {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = importPayload(JSON.parse(String(reader.result || "")));
        state = imported.state;
        if (imported.audioBags) audio.replaceBags(imported.audioBags);
        persist();
        audio.setMode(state.settings.audioMode);
        audio.setRepChime(state.settings.repChime !== false);
        selectedDay = suggestedDayId(state.stats.daySessions);
        closeSettings();
        view = "home";
        releaseScreenAwake();
        render();
        showToast("Backup restored on this device.");
      } catch (error) {
        showToast(error.message || "Could not read that backup.");
      }
    };
    reader.readAsText(file);
  });
  input.click();
}

function barPositions() {
  const phase = phaseIndex(state.stats.daySessions);
  const left = [18, 42, 66, 90][phase];
  const fill = document.querySelector(".bar-fill");
  const knob = document.querySelector(".bar-knob");
  if (fill) fill.style.width = `${left}%`;
  if (knob) knob.style.left = `${left}%`;
}

const originalRender = render;
function renderAndBars() {
  originalRender();
  barPositions();
}

window.addEventListener("resize", () => {
  applyChrome();
  if (view === "home" || view === "summary") render();
});
window.addEventListener("orientationchange", () => {
  applyChrome();
  if (view === "home" || view === "summary") render();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    haltSpeechRecognition();
    return;
  }
  if (wakeWanted) holdScreenAwake();
  refreshServiceWorker();
  audio.unlock();
  if (canListenForVoice()) startVoiceListen();
  if (guideOpen) resumeGuideVideo();
  if (panelDemo) resumeDemoVideo(panelDemo);
});
window.addEventListener("pagehide", () => {
  releaseCapture();
});
window.addEventListener("beforeunload", () => {
  releaseCapture();
});
document.addEventListener("pointerdown", () => {
  lockLandscape();
  if (!audio.unlocked) audio.unlock();
}, { capture: true });
document.addEventListener("play", (event) => {
  if (!guideOpen) return;
  const target = event.target;
  if (target && target.tagName === "AUDIO") resumeGuideVideo();
}, true);
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (guideOpen) closeGuide();
  else closeSettings();
});

window.__kb = {
  version: VERSION,
  errors: () => window.__kbErrors.slice(),
  async startDay(id) {
    if (id) selectedDay = id;
    selectedProgram = "foundation";
    await start("program", true);
  },
  selectProgram(id) {
    selectedProgram = id || "foundation";
    view = "home";
    render();
  },
  async startProgram(id, demo = true) {
    if (id) selectedProgram = id;
    await start("program", demo);
  },
  async startLive(id) {
    if (id) selectedDay = id;
    await start("program", false);
  },
  async startExpress() {
    await start("express", true);
  },
  setRestLeft(ms) {
    if (!session) return;
    if (guideOpen) {
      session.guideContinue = false;
      closeGuide();
    }
    session.phase = "rest";
    session.restLeft = Math.max(0, Number(ms) || 0);
    paint(session.lastPose);
  },
  finishBlock() {
    if (!session) return;
    if (guideOpen) {
      session.guideContinue = false;
      closeGuide();
    }
    session.pausedManual = false;
    session.frame = { paused: false, awaySince: null, backSince: null };
    const counting = session.phase === "work" || session.phase === "celebrate";
    session.phase = "work";
    const exercise = current();
    if (counting && exercise && !exercise.timed) {
      const missing = Math.max(0, (exercise.reps || 0) - (session.setReps || 0));
      for (let i = 0; i < missing; i += 1) {
        session.totalReps += 1;
        session.totalClean += 1;
        session.setReps += 1;
        session.setClean += 1;
        noteFormRep(session.formLog, exercise, true);
      }
    } else if (counting && exercise && exercise.timed && !(session.setReps > 0)) {
      const units = Math.max(1, Math.round((exercise.seconds || 5) / 5));
      session.totalReps += units;
      session.totalClean += units;
      session.setReps = units;
      session.setClean = units;
      for (let i = 0; i < units; i += 1) noteFormRep(session.formLog, exercise, true);
    }
    enterCelebrate();
    session.celebrateLeft = 0;
    advanceAfterSet();
    paint(session.lastPose);
  },
  setGuideTab(tab) {
    if (!guideOpen) openGuide();
    setGuideTab(tab);
  },
  previewRep(value) {
    if (liveRefs.repRolodex) liveRefs.repRolodex.setValue(String(value), { direction: "up" });
    return liveRefs.repRolodex ? liveRefs.repRolodex.getValue() : "";
  },
  pinGuide(t = 0) {
    if (!guideOpen) openGuide();
    stopGuideAnim();
    const play = guidePlayback(t, currentGuideHolds());
    const step = play.step;
    guideAnimStep = step;
    paintDemoViews(step, { animate: false, guidePhase: play.phase });
    syncGuideChrome(step);
    paintGuideProgress(play.phase);
  },
  skipCalibration() {
    skipCalibration();
  },
  beginAngleCalibration(angle) {
    beginAngleCalibration(angle);
    paint(session && session.lastPose);
  },
  showCalibFor(exerciseId) {
    if (!session) return;
    if (guideOpen) closeGuide();
    const index = session.plan.exercises.findIndex((item) => item.id === exerciseId);
    if (index >= 0) session.index = index;
    session.input = "camera";
    session.cameraState = poseStatus.streamActive ? "live" : session.cameraState;
    session.calibDone = false;
    beginAngleCalibration(cameraAngleForExercise(current()));
    paint(session.lastPose);
  },
  previewCalibration(options = {}) {
    if (!session) return;
    if (guideOpen) closeGuide();
    const angle = options.angle === "front" ? "front" : "side";
    const exerciseId = options.exerciseId || (angle === "front" ? "march" : "deadlift");
    const index = session.plan.exercises.findIndex((item) => item.id === exerciseId);
    if (index >= 0) session.index = index;
    session.input = "camera";
    session.cameraState = "live";
    session.calibDone = false;
    session.calibPreview = true;
    session.frozen = true;
    session.phase = "calibrate";
    const calib = createCalibration(angle);
    const mode = options.mode || "hold";
    calib.pills = angle === "front"
      ? { head: "lock", shoulders: "lock", hips: "lock", knees: "lock" }
      : { head: "lock", shoulder: "lock", hip: "lock", knee: "lock" };
    if (mode === "look") {
      calib.step = "stance";
      calib.pills = angle === "front"
        ? { head: "wait", shoulders: "wait", hips: "wait", knees: "wait" }
        : { head: "wait", shoulder: "wait", hip: "wait", knee: "wait" };
      calib.progress = 0;
      calib.progressPeak = 0;
    } else if (mode === "hold") {
      calib.step = "lock";
      calib.allLockedAt = performance.now() - 1100;
      calib.holdProgress = 1100 / CALIB_ALL_LOCK_MS;
      calib.holdSeconds = 2;
      calib.progress = 0.62;
      calib.progressPeak = 0.62;
    } else if (mode === "success") {
      calib.step = "ready";
      calib.progress = 1;
      calib.progressPeak = 1;
      calib.successCopy = calibrationSuccessCopy(angle);
      session.calibSuccessAt = performance.now();
      if (session.calibSuccessTimer) clearTimeout(session.calibSuccessTimer);
      session.calibSuccessTimer = setTimeout(() => {
        if (session && session.phase === "calibrate" && session.calib && session.calib.step === "ready" && !session.calibDone) {
          session.calibPreview = false;
          session.frozen = false;
          finishCalibrationReady();
          paint(session.lastPose);
        }
      }, CALIB_SUCCESS_MS);
    }
    const previewPose = {
      inFrame: true,
      cameraAngle: angle,
      workingSide: "left",
      landmarks: Array.from({ length: 33 }, (_, i) => ({
        x: angle === "front" ? (i === 11 || i === 23 || i === 25 ? 0.42 : i === 12 || i === 24 || i === 26 ? 0.58 : 0.5) : (i === 12 || i === 24 || i === 26 ? 0.54 : 0.48),
        y: i === 0 ? 0.16 : i >= 25 ? 0.74 : i >= 23 ? 0.54 : i >= 11 ? 0.32 : 0.18,
        visibility: angle === "side" && (i === 12 || i === 24 || i === 26) ? 0.2 : 0.95,
        presence: 0.95,
      })),
    };
    const lookPose = { inFrame: false, cameraAngle: angle, landmarks: null, workingSide: "left" };
    session.lastPose = mode === "look" ? lookPose : previewPose;
    session.calib = calib;
    session.calibSnap = createCalibSnapState();
    session.calibLookSince = mode === "look" ? performance.now() - (options.lookingMs || 0) : 0;
    session.calibReveal = mode === "look" ? emptyCalibReveal() : {
      upperAt: performance.now() - 1600,
      lowerAt: performance.now() - 800,
      holdAt: mode === "success" ? performance.now() - 400 : 0,
      moveAt: mode === "success" ? performance.now() : 0,
      shownUpper: true,
      shownLower: true,
      shownHold: mode === "success",
      shownMove: mode === "success",
      donePeak: mode === "success" ? 4 : 2,
    };
    paint(session.lastPose);
  },
  calibMemory() {
    return session && session.calibMemory ? { ...session.calibMemory } : null;
  },
  openGuide,
  closeGuide,
  prime(options = {}) {
    if (!session) return;
    const index = session.plan.exercises.findIndex((item) => item.id === (options.exerciseId || "deadlift"));
    session.index = index >= 0 ? index : 0;
    session.block = options.block ?? 1;
    session.phase = "work";
    session.pausedManual = false;
    session.frame = { paused: false, awaySince: null, backSince: null };
    session.input = "demo";
    session.cameraState = "demo";
    session.peekGuide = false;
    const exercise = current();
    session.counter = createRepCounter(exercise.pattern, exercise.id);
    session.workLeft = exercise.timed ? exercise.seconds * 1000 : 0;
    session.counter.prime({ reps: options.reps ?? 8, phase: options.phase || "bottom", reachedDepth: options.phase !== "top" });
    session.lastRepQuality = (options.reps ?? 8) > 0 ? (options.form === "bad" ? "amber" : "good") : null;
    const form = options.form || "good";
    session.formMode = form;
    session.frozen = true;
    pose.setOptions({ pattern: exercise.pattern, exerciseId: exercise.id, form, frozen: true, out: false, hand: false, pin: null });
    pose.startDemo();
    pose.setDemoTime(options.t ?? 0);
    const frame = demoPose(options.t ?? 0, { pattern: exercise.pattern, exerciseId: exercise.id, form });
    syncForm(frame);
    paint(frame);
  },
  setOut(flag) {
    if (!session) return;
    session.frozen = false;
    pose.setOptions({ out: !!flag, frozen: false, pin: null, hand: false });
  },
  raiseHand() {
    pose.setOptions({ hand: true, out: false, frozen: false, pin: null });
    if (session) session.frozen = false;
  },
  lowerHand() {
    pose.setOptions({ hand: false });
  },
  finish() {
    if (session) completeWorkout();
  },
  setAudio(mode) {
    state.settings.audioMode = mode;
    audio.setMode(mode);
    persist();
  },
  openSettings,
  closeSettings,
  snapshot() {
    const pause = document.querySelector(".pause-veil:not(.is-hidden) h2");
    return {
      view,
      phase: session && session.phase,
      tone: session && session.tone,
      title: (document.querySelector(".live-title") || document.querySelector(".title") || {}).textContent || "",
      rep: (document.querySelector(".big-num") && (document.querySelector(".big-num").dataset.value || document.querySelector(".big-num").textContent)) || "",
      banner: (document.querySelector(".cue-pill") || {}).textContent || "",
      pill: (document.querySelector(".pill-text") || {}).textContent || "",
      setLabel: (document.querySelector(".set-label") || {}).textContent || "",
      repSegOn: document.querySelectorAll(".rep-segs i.is-on").length,
      repSegTotal: document.querySelectorAll(".rep-segs i").length,
      setPills: [...document.querySelectorAll(".set-pills i")].map((node) => node.className),
      doNowHidden: !document.querySelector(".do-now") || document.querySelector(".do-now").classList.contains("is-hidden"),
      checkHudHidden: !document.querySelector(".cam-check-hud") || document.querySelector(".cam-check-hud").classList.contains("is-hidden"),
      cueHidden: !document.querySelector(".cue-stack") || document.querySelector(".cue-stack").classList.contains("is-hidden"),
      status: (document.querySelector(".status-label") || {}).textContent || "",
      expanded: !!(document.querySelector(".live-grid") && document.querySelector(".live-grid").classList.contains("is-expanded")),
      overlay: pause ? pause.textContent : "",
      ready: (document.querySelector(".veil-title") || {}).textContent || "",
      doNow: (document.querySelector(".do-now-copy") || {}).textContent || "",
      hand: (document.querySelector(".hand-meter-label") || {}).textContent || "",
      handProgress: session && session.hand ? session.hand.progress || 0 : 0,
      version: (document.querySelector(".ver") || {}).textContent || "",
      cameraFacing: currentFacing(),
      cameraBadge: cameraBadgeText(),
      week: (document.querySelector(".pill") || {}).textContent || "",
      wake: document.body.dataset.wake || "off",
      layout: document.body.dataset.layout || "",
      stage: (document.querySelector(".stage") || {}).className || "",
      skeletonReady: demoVisualReady(liveDemo),
      guideSkeletonReady: demoVisualReady(guideDemo),
      liveVideo: !!(liveRefs.video && !liveRefs.video.classList.contains("is-hidden") && poseStatus.streamActive),
      videoOpacity: liveRefs.video ? getComputedStyle(liveRefs.video).opacity : "",
      overlayPoints: lastOverlay && lastOverlay.points ? lastOverlay.points.length : 0,
      overlayTone: lastOverlay && lastOverlay.tone ? lastOverlay.tone : "",
      calibStep: session && session.calib ? session.calib.step : "",
      calibAngle: session && session.calib ? session.calib.angle : "",
      calibMemory: session && session.calibMemory ? { ...session.calibMemory } : null,
      calibHud: !!(document.querySelector(".calib-hud") && !document.querySelector(".calib-hud").classList.contains("is-hidden")),
      calibReady: !!(document.querySelector(".calib-screen.is-ready") && !document.querySelector(".calib-screen").classList.contains("is-hidden")),
      calibHeading: (document.querySelector(".calib-heading") || {}).textContent || "",
      calibHint: (document.querySelector(".calib-hint") || {}).textContent || "",
      calibSetup: (document.querySelector(".calib-setup") || {}).textContent || "",
      calibSuccessCount: (document.querySelector(".calib-success-count") || {}).textContent || "",
      calibContinue: !!document.querySelector(".calib-continue"),
      audioSpeaking: !!audio.speaking,
      audioSrc: audio.clipUrlPlaying || (audio.player ? String(audio.player.src || "") : ""),
      voiceListening: !!voiceListening,
      voiceWanted: !!voiceWanted,
      voiceActive: !!voiceRec,
      voiceCommands: voiceCommandsEnabled(),
      micDefaultOffMigrated: state.settings.micDefaultOffMigrated === true,
      panelSkeleton: !!(liveRefs.panelCanvas && !liveRefs.panelCanvas.classList.contains("is-hidden")),
      panelSkeletonReady: demoVisualReady(panelDemo),
      selectedProgram,
      programNote: (document.querySelector(".program-note") || {}).textContent || "",
      programBadge: (document.querySelector(".program-badge") || {}).textContent || "",
      homeExercises: [...document.querySelectorAll(".ex-name")].map((node) => node.textContent),
      roundsCompleted: session && session.roundsCompleted,
      howtoSteps: document.querySelectorAll(".guide-steps:not(.guide-easier-steps) li").length,
      guideTab,
      recapStats: [...document.querySelectorAll(".recap-stat")].map((node) => ({
        id: node.dataset.stat,
        value: (node.querySelector(".recap-digits") || {}).dataset?.value || "",
        label: (node.querySelector("span") || {}).textContent || "",
      })),
      exitText: (document.querySelector(".exit-btn") || {}).textContent || "",
      guideOpen: !!guideOpen,
      guideHoldMs: currentGuideHoldMs(),
      sideGuideHoldMs: currentSideGuideHoldMs(),
      demoVideoSrc: panelDemo && panelDemo.video ? (panelDemo.video.getAttribute("src") || "") : "",
      liveDemoVideoSrc: liveDemo && liveDemo.video ? (liveDemo.video.getAttribute("src") || "") : "",
      guideVideoSrc: guideDemo && guideDemo.video ? (guideDemo.video.getAttribute("src") || "") : "",
      upLine: (document.querySelector(".up-line") || {}).textContent || "",
      veilTitle: (document.querySelector(".veil-title") || {}).textContent || "",
      guideStep: (document.querySelector(".guide-step") || {}).textContent || "",
      guideSeenFor: session && session.guideSeenFor,
      panelStep: panelAnimStep,
      guideAnimStep,
      demoStage: !!(session && session.input === "demo"),
      showPoints: state.settings.showPoints !== false,
      mirrorLiveVideo: liveVideoMirrored(),
      videoMirrored: !!(liveRefs.video && liveRefs.video.classList.contains("is-mirrored")),
      overlayMirrored: !!(liveRefs.canvas && liveRefs.canvas.classList.contains("is-mirrored")),
      audioMode: state.settings.audioMode,
      audioUnlocked: !!audio.unlocked,
      speechLog: audio.speechSnapshot(),
      restLeft: session && session.restLeft,
      restHeadline: session && session.phase === "rest" ? restHeadline() : "",
      restStance: (document.querySelector(".rest-stance") || {}).textContent || "",
      restStanceOn: !!(document.querySelector(".rest-stance") && document.querySelector(".rest-stance").classList.contains("is-on")),
      sidePill: (document.querySelector(".side-pill") || {}).textContent || "",
      sidePillHidden: !document.querySelector(".side-pill") || document.querySelector(".side-pill").classList.contains("is-hidden"),
      repQuality: document.querySelector(".rep-quality") ? document.querySelector(".rep-quality").className : "",
      formRecap: (document.querySelector(".form-recap") || {}).textContent || "",
      bellWeightLb: bellWeightLb(state.settings),
      repChime: state.settings.repChime !== false,
    };
  },
  holdPose() {
    pose.hold();
  },
  previewOverlay(landmarks, options = {}) {
    if (!session || !liveRefs.canvas) return null;
    session.input = "camera";
    session.previewLandmarks = landmarks;
    session.previewChecks = options.checks || null;
    session.previewFault = options.fault || null;
    session.previewTone = options.tone || null;
    if (options.keepLive) {
      session.frame = { paused: false, awaySince: null, backSince: null };
      session.pausedManual = false;
    }
    paint(session.lastPose);
    return lastOverlay;
  },
  overlayMath: { drawPoseOverlay },
};

async function loadMotion() {
  try {
    const response = await fetch(new URL("../assets/data/motion-curves.json", import.meta.url));
    if (!response.ok) throw new Error(String(response.status));
    setMotionLibrary(await response.json());
  } catch (error) {
    window.__kbErrors.push(`motion ${error && error.message ? error.message : error}`);
  }
}

async function refreshServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (reg) await reg.update();
  } catch {
    /* Offline foreground checks should not interrupt a workout. */
  }
}

async function boot() {
  mountRotateOverlay();
  lockLandscape();
  applyChrome();
  preloadDemoFrames();
  await Promise.all([audio.load(), loadMotion()]);
  renderAndBars();
  syncRotateOverlay();
  if ("serviceWorker" in navigator) {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController || swRefreshing) return;
      swRefreshing = true;
      window.location.reload();
    });
    navigator.serviceWorker.register("./sw.js").then((reg) => {
      reg.update().catch(() => {});
    }).catch(() => {});
  }
}

boot();
