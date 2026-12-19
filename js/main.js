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
  applyDifficulty,
  describeAdjustment,
  momentumPhase,
  displayRep,
  remainingReps,
  bannerCopy,
  createRepCounter,
  assessForm,
  demoPose,
  handHold,
  framePause,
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
import { DAYS, WARMUP, WARMUP_GUIDE, WARMUP_TUTORIAL, dayPlan, expressPlan, estimateMinutes, formatDose, suggestedDayId, figureSrc } from "./program.js";
import { AudioEngine } from "./audio.js";
import { cameraErrorMessage, createPoseController } from "./pose.js";
import { checkRepo, syncWorkout } from "./sync.js";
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
const pose = createPoseController((framePose, now) => onFrame(framePose, now));

let state = loadState();
let view = "home";
let selectedDay = suggestedDayId(state.stats.daySessions);
let session = null;
let summary = null;
let modalOpen = false;
let liveRefs = {};
let frameRefs = {};
let guideRefs = {};
let guideOpen = false;
let guideRaf = 0;
let booting = false;
const GUIDE_REP_MS = 4200;
audio.setMode(state.settings.audioMode);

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

function lockIcon() {
  return el("svg", { viewBox: "0 0 24 24", width: "18", height: "18", "aria-hidden": "true" }, [
    el("rect", { x: "6", y: "11", width: "12", height: 9, rx: "2", fill: "#12181f" }),
    el("path", { d: "M8 11V8a4 4 0 0 1 8 0v3", fill: "none", stroke: "#12181f", "stroke-width": "2" }),
  ]);
}

function gearIcon() {
  return svgIcon("M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zm8.2 3.1-1.5-.3a6.8 6.8 0 0 0-.6-1.5l.9-1.2a.8.8 0 0 0-.1-1l-1.4-1.4a.8.8 0 0 0-1-.1l-1.2.9a6.8 6.8 0 0 0-1.5-.6L13.4 4.8a.8.8 0 0 0-.8-.8h-2a.8.8 0 0 0-.8.8l-.3 1.5a6.8 6.8 0 0 0-1.5.6l-1.2-.9a.8.8 0 0 0-1 .1L3.4 7.5a.8.8 0 0 0-.1 1l.9 1.2c-.3.5-.5 1-.6 1.5l-1.5.3a.8.8 0 0 0-.7.8v2c0 .4.3.7.7.8l1.5.3c.1.5.3 1 .6 1.5l-.9 1.2a.8.8 0 0 0 .1 1l1.4 1.4a.8.8 0 0 0 1 .1l1.2-.9c.5.3 1 .5 1.5.6l.3 1.5c.1.4.4.7.8.7h2c.4 0 .7-.3.8-.7l.3-1.5c.5-.1 1-.3 1.5-.6l1.2.9a.8.8 0 0 0 1-.1l1.4-1.4a.8.8 0 0 0 .1-1l-.9-1.2c.3-.5.5-1 .6-1.5l1.5-.3a.8.8 0 0 0 .7-.8v-2a.8.8 0 0 0-.7-.8z");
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
    el("div", { class: "logo", "aria-hidden": "true" }, [lockIcon()]),
    el("div", { class: "wordmark" }, [
      el("span", { class: "word-kb", text: "kb" }),
      el("span", { class: "word-coach", text: "coach" }),
      el("span", { class: "ver", text: `v${VERSION}` }),
    ]),
  ]);
}

function settingsButton() {
  return el("button", { class: "icon-btn", type: "button", "aria-label": "Settings", onClick: openSettings }, [gearIcon()]);
}

function tvButton() {
  const on = document.body.dataset.layout === "tv";
  return el("button", {
    class: `tv-btn${on ? " is-on" : ""}`,
    type: "button",
    "data-tv": "1",
    "aria-pressed": on ? "true" : "false",
    onClick: () => {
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
    onClick: () => toggleFullScreenTv(),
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
  return el("div", { class: "pill", text: `Strength Program · Week ${week}` });
}

function render() {
  applyChrome();
  if (view === "home") root.replaceChildren(renderHome());
  else if (view === "live") root.replaceChildren(renderLive());
  else if (view === "framing") root.replaceChildren(renderFraming());
  else if (view === "summary") root.replaceChildren(renderSummary());
  if (modalOpen) root.append(renderSettings());
  if (guideOpen) root.append(renderGuide());
  if (view === "live" && session) paint(session.lastPose || demoPose(0, { pattern: current().pattern, exerciseId: current().id, form: session.formMode }));
  barPositions();
}

function renderHome() {
  const plan = dayPlan(selectedDay, state.modifiers);
  const minutes = estimateMinutes(plan);
  const goal = state.settings.sessionsPerWeek;
  const done = countWeek(state.logs);
  const rhythm = consecutiveRhythm(state.logs, goal);
  const phase = phaseIndex(state.stats.daySessions);
  return el("div", { class: "shell" }, [
    el("header", { class: "topbar" }, [brand(), el("div", { class: "top-actions" }, [weekChip(), tvButton(), settingsButton()])]),
    el("div", { class: "home" }, [
      el("section", { class: "session" }, [
        el("div", { class: "kicker-row" }, [
          el("p", { class: "kicker", text: "Today's session" }),
          el("div", { class: "day-switch" }, DAYS.map((day) => el("button", {
            class: `day-btn${day.id === selectedDay ? " is-selected" : ""}`,
            type: "button",
            onClick: () => {
              selectedDay = day.id;
              render();
            },
          }, day.id))),
        ]),
        el("h1", { class: "title", text: `Day ${plan.id}: ${plan.name}` }),
        el("p", { class: "sub", text: `~${minutes} min · Includes 2-min mobility warm-up` }),
        el("div", { class: "rhythm" }, [
          el("div", { class: "pips" }, Array.from({ length: goal }, (_, index) => el("span", { class: `pip${index < done ? " is-filled" : ""}` }))),
          el("span", {}, [
            el("b", { text: `${Math.min(done, goal)} of ${goal}` }),
            " this week",
          ]),
          el("span", { class: "hint", text: rhythm > 0 ? `Rhythm held ${rhythm} week${rhythm === 1 ? "" : "s"}` : "Any days count" }),
        ]),
        el("ol", { class: "exercises" }, plan.exercises.map((exercise, index) => el("li", { class: `ex${index === 0 ? " is-up" : ""}` }, [
          el("span", { class: "num", text: String(index + 1) }),
          el("div", {}, [
            el("h2", { class: "ex-name", text: exercise.name }),
            el("p", { class: "ex-detail", text: exercise.detail }),
          ]),
          el("span", { class: "dose", text: formatDose(exercise) }),
        ]))),
      ]),
      el("aside", { class: "rail" }, [
        el("section", { class: "card cam-card" }, [
          el("div", { class: "cam-head" }, [
            el("p", { class: "cam-kicker", text: "Camera setup" }),
            fullScreenTvButton(),
          ]),
          el("p", { class: "tv-hint", text: "Rotate iPhone sideways, then Add to Home Screen once. That hides Safari’s bars when you mirror to Apple TV." }),
          cameraArt(),
          el("div", { class: "cam-actions" }, [
            el("button", { class: "ghost-btn", type: "button", onClick: openFraming }, [svgIcon("M9 7l10 5-10 5V7z"), "Test Camera Framing"]),
          ]),
          el("button", { class: "text-btn", type: "button", onClick: () => start("program", true) }, "Practice without camera"),
          state.settings.demo ? el("p", { class: "practice-note", text: "Practice mode is on — the camera stays off." }) : null,
        ]),
        el("button", { class: "start-btn", type: "button", onClick: () => start("program", false) }, [svgIcon("M8 5l12 7-12 7z", "#12181f"), "Start Workout"]),
        el("button", { class: "express-btn", type: "button", onClick: () => start("express", false) }, [
          el("b", { text: "10-Min Express" }),
          el("span", { text: "Low-energy day" }),
        ]),
        progressionCard(phase),
      ]),
    ]),
  ]);
}

function cameraArt() {
  return el("div", { class: "cam-visual" }, [
    el("img", { class: "cam-skel", alt: "", src: "assets/skeleton-lockout.jpg" }),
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
    el("div", { class: "cam-distance", text: "6–8 ft" }),
    el("div", { class: "cam-tag", text: "SIDE VIEW · PROP PHONE 6–8 FT AWAY" }),
  ]);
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

function blocksFor(exercise) {
  return exercise.perSide ? exercise.sets * 2 : exercise.sets;
}

async function start(kind, forceDemo) {
  if (booting) return;
  booting = true;
  audio.unlock();
  holdScreenAwake();
  if (forceDemo) {
    state.settings.demo = true;
    persist();
  }
  pose.stop();
  const plan = kind === "express" ? expressPlan(state.modifiers) : dayPlan(selectedDay, state.modifiers);
  session = {
    plan,
    express: kind === "express",
    index: 0,
    block: 0,
    phase: "gate",
    warmupIndex: 0,
    warmupLeft: WARMUP[0].seconds * 1000,
    restLeft: 0,
    workLeft: 0,
    celebrateLeft: 0,
    counter: createRepCounter(plan.exercises[0].pattern, plan.exercises[0].id),
    pausedManual: false,
    frame: { paused: false, awaySince: null, backSince: null },
    hand: { since: null, fired: false },
    frozen: false,
    formMode: "good",
    tone: "good",
    badFrames: 0,
    goodFrames: 3,
    primary: null,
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
    samples: 0,
    goodSamples: 0,
    setReps: 0,
    setClean: 0,
    banterPlayed: false,
    guideOpen: false,
    id: newId(),
    saved: false,
    input: state.settings.demo || forceDemo ? "demo" : "camera",
    lastPose: null,
  };
  summary = null;
  view = "live";
  render();
  pose.setOptions({ pattern: current().pattern, exerciseId: current().id, form: "good", out: false, hand: false, speed: 1, frozen: false, pin: null });
  try {
    if (session.input === "demo") pose.startDemo();
    else await pose.startCamera(liveRefs.video, state.settings.cameraFacing);
  } catch (error) {
    session.input = "demo";
    showToast(cameraErrorMessage(error));
    pose.startDemo();
  }
  booting = false;
}

function beginWarmup() {
  session.phase = "warmup";
  session.warmupIndex = 0;
  session.warmupLeft = WARMUP[0].seconds * 1000;
  session.promptedFor = `warm-${session.warmupIndex}`;
  audio.cue("warmup");
}

function beginReady() {
  session.phase = "ready";
  session.promptedFor = "";
  audio.cue("prompt");
  session.promptedFor = `ready-${session.index}-${session.block}`;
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
  session.momentum = "warm";
  session.counter.reset();
  pose.setOptions({ pattern: exercise.pattern, exerciseId: exercise.id, form: session.formMode, frozen: session.frozen });
}

function maybeBanter() {
  if (session.banterPlayed || state.settings.audioMode !== "full") return;
  if (Math.random() < 0.34) {
    session.banterPlayed = true;
    audio.cue("banter");
  }
}

function enterCelebrate() {
  const exercise = current();
  if (session.setReps > 0 && session.setClean === session.setReps) session.perfectSets += 1;
  audio.cue("set-end");
  session.phase = "celebrate";
  session.celebrateLeft = 650;
}

function advanceAfterSet() {
  const exercise = current();
  if (session.block + 1 < blocksFor(exercise)) {
    session.block += 1;
    session.counter.reset();
    if (exercise.perSide && session.block % 2 === 1) {
      session.phase = "ready";
      session.promptedFor = "";
      audio.cue("prompt");
      session.promptedFor = `side-${session.index}-${session.block}`;
      return;
    }
    session.phase = "rest";
    session.restLeft = exercise.rest * 1000;
    maybeBanter();
    return;
  }
  if (session.index + 1 < session.plan.exercises.length) {
    const previousRest = exercise.rest;
    session.index += 1;
    session.block = 0;
    const next = current();
    session.counter = createRepCounter(next.pattern, next.id);
    pose.setOptions({ pattern: next.pattern, exerciseId: next.id, form: session.formMode });
    session.phase = "rest";
    session.restLeft = Math.max(previousRest, next.rest) * 1000;
    maybeBanter();
    return;
  }
  completeWorkout();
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
  const shown = Math.min(exercise.reps, displayRep(result));
  audio.cue("rep", { rep: shown });
  const phase = momentumPhase(shown, exercise.reps);
  if (phase.id !== session.momentum) {
    session.momentum = phase.id;
    if (shown > 0) audio.cue("phase", { phase: phase.id });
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
  const cleanPct = cleanPercent();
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
    program: session.express ? "10-Min Express" : `Day ${session.plan.id}`,
    programName: session.plan.name,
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
  };
  state.stats = applySessionToStats(state.stats, {
    express: !!session.express,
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

async function pushSummary() {
  if (!summary) return;
  const creds = loadGithub();
  if (!parseRepo(creds.repo) || !parseToken(creds.token)) {
    summary.sync = { status: "off" };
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

function onHand() {
  if (session.phase === "gate") beginWarmup();
  else if (session.phase === "ready" || session.phase === "rest") beginSet();
}

function held() {
  return session.pausedManual || session.frame.paused || session.frozen || session.guideOpen || guideOpen;
}

function syncForm(poseFrame) {
  const exercise = current();
  const snap = session.counter.snapshot();
  const assessed = assessForm(poseFrame, exercise.pattern, { phase: snap.phase, reachedDepth: snap.reachedDepth, exerciseId: exercise.id });
  session.checks = assessed;
  if (session.frozen) {
    session.primary = assessed.primary;
    session.tone = assessed.primary ? "bad" : "good";
    return;
  }
  if (session.phase !== "work" && session.phase !== "celebrate") {
    session.primary = null;
    session.tone = "good";
    return;
  }
  if (assessed.primary) {
    session.badFrames += 1;
    session.goodFrames = 0;
  } else {
    session.goodFrames += 1;
    session.badFrames = 0;
  }
  if (session.badFrames >= 3) session.tone = "bad";
  if (session.goodFrames >= 3) session.tone = "good";
  session.primary = session.tone === "bad" ? assessed.primary || session.primary : null;
  if (session.tone === "bad" && session.badFrames === 3) audio.cue("fault", { fault: session.primary });
}

function onFrame(poseFrame, now) {
  if (view === "framing") {
    paintFraming(poseFrame);
    return;
  }
  if (!session || view !== "live") return;
  session.lastPose = poseFrame;
  if (!session.frozen) {
    const dt = session.lastFrame ? Math.min(80, now - session.lastFrame) : 0;
    session.lastFrame = now;
    session.frame = framePause(session.frame, poseFrame.inFrame, now);
    const paused = session.pausedManual || session.frame.paused || session.guideOpen || guideOpen;
    if (!paused && (session.phase === "gate" || session.phase === "ready" || session.phase === "rest")) {
      session.hand = handHold(session.hand, poseFrame, now, 800);
      if (session.hand.justFired) {
        session.hand = { since: null, fired: false };
        pose.setOptions({ hand: false });
        onHand();
      }
    } else if (!poseFrame.handRaised) {
      session.hand = { since: null, fired: false };
    }
    if (!paused) {
      session.elapsed += dt;
      if (session.phase === "warmup") {
        session.warmupLeft -= dt;
        if (session.warmupLeft <= 0) {
          if (session.warmupIndex + 1 < WARMUP.length) {
            session.warmupIndex += 1;
            session.warmupLeft = WARMUP[session.warmupIndex].seconds * 1000;
            audio.cue("warmup");
          } else beginReady();
        }
      } else if (session.phase === "rest") {
        session.restLeft -= dt;
        if (session.restLeft <= 0) beginReady();
      } else if (session.phase === "celebrate") {
        session.celebrateLeft -= dt;
        if (session.celebrateLeft <= 0) advanceAfterSet();
      } else if (session.phase === "work") {
        syncForm(poseFrame);
        session.samples += 1;
        if (!session.primary) session.goodSamples += 1;
        if (current().timed) {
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
        } else {
          const result = session.counter.update(poseFrame, now);
          if (result.counted) onCounted(result);
        }
      }
    }
    if (session.phase === "gate" && session.promptedFor !== "gate") {
      session.promptedFor = "gate";
      audio.cue("prompt");
    }
  } else {
    syncForm(poseFrame);
  }
  paint(poseFrame);
}

function renderLive() {
  liveRefs = {};
  const video = el("video", { class: "cam is-hidden", playsinline: true, muted: true, autoplay: true });
  video.muted = true;
  video.playsInline = true;
  const canvas = el("canvas", { class: "cam-draw is-hidden" });
  const imgHinge = el("img", { class: "fig hinge", alt: "", src: figureSrc("hinge") });
  const imgLock = el("img", { class: "fig lock", alt: "", src: figureSrc("lock") });
  const refHinge = el("img", { class: "fig hinge", alt: "", src: figureSrc("hinge") });
  const refLock = el("img", { class: "fig lock", alt: "", src: figureSrc("lock") });
  const jointLines = DEMO_EDGES.map(() => el("line", { "stroke-width": "1.7", "stroke-linecap": "round" }));
  const jointDots = DEMO_JOINTS.map(() => el("circle", { r: "1.25" }));
  const joints = el("svg", { class: "joints", viewBox: "0 0 100 100", "aria-hidden": "true" }, [...jointLines, ...jointDots]);
  liveRefs.joints = joints;
  liveRefs.jointLines = jointLines;
  liveRefs.jointDots = jointDots;
  const segs = [];
  const meter = el("svg", { class: "meter", viewBox: "0 0 100 100", "aria-hidden": "true" });
  const start = (150 * Math.PI) / 180;
  const sweep = (240 * Math.PI) / 180;
  for (let i = 0; i < 12; i += 1) {
    const a0 = start + (sweep * i) / 12 + 0.035;
    const a1 = start + (sweep * (i + 1)) / 12 - 0.035;
    const path = el("path", { d: segmentPath(50, 54, 34, 46, a0, a1), fill: "rgba(255,255,255,0.1)" });
    segs.push(path);
    meter.append(path);
  }
  const phaseRows = PHASE_ORDER.map((item) => el("div", { class: "phase-row", "data-phase": item.id }, [
    el("i"),
    el("span", { text: item.label }),
  ]));
  const guideCards = ["a", "b"].map((key) => el("div", { class: "guide-card", "data-guide": key }, [
    el("img", { alt: "", src: figureSrc("hinge") }),
    el("div", { class: "guide-meta" }, [el("b"), el("span", { class: "guide-tag" })]),
  ]));
  const checkRows = [0, 1, 2].map(() => el("div", { class: "check" }, [
    el("span", { class: "mark empty" }),
    el("span", { class: "check-label" }),
    el("span", { class: "spacer" }),
    el("span", { class: "next-tag" }),
  ]));
  liveRefs = {
    video,
    canvas,
    imgHinge,
    imgLock,
    refHinge,
    refLock,
    jointLines,
    jointDots,
    joints,
    segs,
    stage: el("div", { class: "stage is-idle" }),
    title: el("h1", { class: "live-title", text: "Warm-up" }),
    setPill: el("div", { class: "set-pill", text: "Warm-up" }),
    audio: el("button", { class: "audio-pill", type: "button" }, [el("span", { class: "dot" }), el("span", { class: "audio-label" })]),
    pause: el("button", { class: "pause-btn", type: "button", text: "Pause" }),
    side: el("div", { class: "side-chip" }, [el("span", { class: "dot" }), el("span", { class: "side-label", text: "SIDE VIEW · FULL BODY LOCKED" })]),
    lock: el("div", { class: "lock-readout", text: "POSE LOCK 98% · 30 FPS · ON-DEVICE" }),
    momentum: el("div", { class: "momentum", text: "MOMENTUM · WARM-UP" }),
    big: el("div", { class: "big-num", text: "00" }),
    of: el("div", { class: "big-of", text: "REPS" }),
    phaseRows,
    angle: el("div", { class: "angle-tag", text: "0°" }),
    pill: el("div", { class: "cue-pill" }, [el("span", { class: "mark" }), el("span", { class: "pill-text" })]),
    banner: el("div", { class: "cue-banner is-soft", text: "Smooth start — set your hinge" }),
    veil: el("div", { class: "veil" }),
    veilTitle: el("h2", { class: "veil-title", text: "Raise a hand to start" }),
    veilCopy: el("p", { class: "veil-copy", text: "Or tap the button. A raised hand never means thumbs-up." }),
    pauseVeil: el("div", { class: "pause-veil is-hidden" }, [
      el("div", { class: "pause-card" }, [
        el("h2", { text: "Paused — step back in frame" }),
        el("p", { class: "veil-copy", text: "Timers and rep counting are held. They resume when you're fully back." }),
      ]),
    ]),
    pauseTitle: null,
    guideCards,
    checkRows,
    upTitle: el("h3", { text: "Next" }),
    upMeta: el("p"),
    practice: el("div", { class: "practice-pop is-hidden" }),
    figure: el("div", { class: "figure" }),
  };
  liveRefs.pauseTitle = liveRefs.pauseVeil.querySelector("h2");
  liveRefs.audio.addEventListener("click", () => {
    const order = ["full", "short", "chimes"];
    const next = order[(order.indexOf(state.settings.audioMode) + 1) % order.length];
    state.settings.audioMode = next;
    audio.setMode(next);
    persist();
    paint(session && session.lastPose);
  });
  liveRefs.pause.addEventListener("click", () => {
    if (!session) return;
    session.pausedManual = !session.pausedManual;
    if (session.pausedManual) audio.cue("pause");
    paint(session.lastPose);
  });
  const tap = el("button", { class: "ghost-btn", type: "button", onClick: () => onHand() }, "Tap to start");
  const skip = el("button", { class: "text-btn", type: "button", onClick: () => beginReady() }, "Skip warm-up");
  const howBtn = el("button", { class: "text-btn how-btn", type: "button", onClick: () => openGuide() }, "How to do it");
  liveRefs.tap = tap;
  liveRefs.skip = skip;
  liveRefs.howBtn = howBtn;
  liveRefs.veil.append(
    el("div", { class: "veil-card" }, [
      liveRefs.veilTitle,
      liveRefs.veilCopy,
      el("div", { class: "veil-actions" }, [tap, skip, howBtn]),
    ]),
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
  const practiceBtn = el("button", {
    class: `text-btn${session && session.input === "demo" ? "" : " is-hidden"}`,
    type: "button",
    onClick: () => liveRefs.practice.classList.toggle("is-hidden"),
  }, "Practice");
  liveRefs.practiceBtn = practiceBtn;
  const figure = liveRefs.figure;
  figure.append(imgHinge, imgLock, joints);
  const reflect = el("div", { class: "reflect" }, [refHinge, refLock]);
  liveRefs.reflect = reflect;
  const stageInner = el("div", { class: "stage-inner" }, [
    el("div", { class: "halo" }),
    el("div", { class: "floor" }),
    video,
    canvas,
    figure,
    reflect,
    el("div", { class: "hud-top" }, [liveRefs.side, liveRefs.lock]),
    el("div", { class: "hud-left" }, [
      meter,
      el("div", { class: "big-rep" }, [liveRefs.big, liveRefs.of]),
      liveRefs.momentum,
      el("div", { class: "phase-list" }, phaseRows),
    ]),
    liveRefs.angle,
    el("div", { class: "cue-stack" }, [liveRefs.pill, liveRefs.banner]),
    liveRefs.veil,
    liveRefs.pauseVeil,
    liveRefs.practice,
  ]);
  const stage = liveRefs.stage;
  stage.append(el("div", { class: "beam" }), stageInner);
  return el("div", { class: "shell" }, [
    el("header", { class: "topbar live-top" }, [
      el("div", {}, [liveRefs.title, el("div", { class: "ver", text: `v${VERSION}` })]),
      liveRefs.setPill,
      el("div", { class: "top-actions" }, [liveRefs.audio, liveRefs.pause, practiceBtn, settingsButton()]),
    ]),
    el("div", { class: "live-grid" }, [
      stage,
      el("aside", { class: "rail" }, [
        el("section", { class: "card rail-card" }, [
          el("div", { class: "guide-head" }, [
            el("p", { class: "guide-kicker", text: "Exercise guide" }),
            el("button", { class: "text-btn how-link", type: "button", onClick: () => openGuide() }, "How to do it"),
          ]),
          el("div", { class: "guide-row" }, [guideCards[0], el("div", { class: "guide-arrow", text: "→" }), guideCards[1]]),
        ]),
        el("section", { class: "card rail-card checks" }, [
          el("p", { class: "guide-kicker", text: "Live form checks" }),
          ...checkRows,
        ]),
        el("section", { class: "card rail-card upnext" }, [
          el("p", { class: "up-kicker", text: "Up next" }),
          liveRefs.upTitle,
          liveRefs.upMeta,
        ]),
      ]),
    ]),
  ]);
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

function paint(poseFrame) {
  if (view !== "live" || !session || !liveRefs.stage) return;
  const exercise = current();
  const warmup = session.phase === "gate" || session.phase === "warmup";
  const working = session.phase === "work" || session.phase === "celebrate";
  liveRefs.title.textContent = warmup ? (session.phase === "warmup" ? WARMUP[session.warmupIndex].name : "Warm-up") : exercise.name;
  if (session.phase === "warmup") liveRefs.setPill.textContent = `Move ${session.warmupIndex + 1} of ${WARMUP.length}`;
  else if (session.phase === "gate") liveRefs.setPill.textContent = "2-min warm-up";
  else {
    const setNo = exercise.perSide ? Math.floor(session.block / 2) + 1 : session.block + 1;
    const side = exercise.perSide ? (session.block % 2 === 0 ? " · Left" : " · Right") : "";
    liveRefs.setPill.textContent = `Set ${setNo} of ${exercise.sets}${side}`;
  }
  const modeLabel = { full: "Audio Cues: ON", short: "Short Cues", chimes: "Chimes Only" }[state.settings.audioMode] || "Audio Cues: ON";
  liveRefs.audio.querySelector(".audio-label").textContent = modeLabel;
  liveRefs.pause.textContent = session.pausedManual ? "Resume" : "Pause";
  const demo = session.input !== "camera";
  liveRefs.video.classList.toggle("is-hidden", demo);
  liveRefs.canvas.classList.toggle("is-hidden", demo);
  liveRefs.figure.classList.toggle("is-hidden", !demo);
  if (demo) setFigure(poseFrame || {});
  else drawLandmarks(poseFrame);

  const snap = session.counter.snapshot();
  const shown = working ? displayRep(snap) : 0;
  const target = exercise.timed ? exercise.seconds : exercise.reps;
  let fraction = 0;
  let phase = momentumPhase(0, target);
  if (session.phase === "warmup") {
    liveRefs.big.textContent = clock(session.warmupLeft);
    liveRefs.of.textContent = "WARM-UP";
    fraction = 1 - session.warmupLeft / (WARMUP[session.warmupIndex].seconds * 1000);
  } else if (exercise.timed && working) {
    const left = Math.max(0, Math.ceil(session.workLeft / 1000));
    liveRefs.big.textContent = String(left);
    liveRefs.of.textContent = "SECONDS";
    fraction = 1 - left / exercise.seconds;
    phase = momentumPhase(Math.round(fraction * 12), 12);
  } else {
    liveRefs.big.textContent = String(Math.min(target, shown)).padStart(2, "0");
    liveRefs.of.textContent = `/ ${target} REPS`;
    fraction = target ? Math.min(target, shown) / target : 0;
    phase = momentumPhase(Math.min(target, shown), target);
  }
  liveRefs.momentum.textContent = `MOMENTUM · ${phase.label.toUpperCase()}`;
  fillMeter(fraction);
  const phaseIndexNow = PHASE_ORDER.findIndex((item) => item.id === phase.id);
  liveRefs.phaseRows.forEach((row, index) => row.classList.toggle("is-on", working && index <= phaseIndexNow && shown + fraction > 0));

  const inFrame = !poseFrame || poseFrame.inFrame !== false;
  liveRefs.side.querySelector(".side-label").textContent = inFrame ? "SIDE VIEW · FULL BODY LOCKED" : "STEP BACK IN FRAME";
  liveRefs.side.querySelector(".dot").classList.toggle("bad", !inFrame || session.tone === "bad");
  const lockPct = Math.round(((poseFrame && poseFrame.visibility) || 0) * 100);
  const fps = Math.max(1, Math.round((poseFrame && poseFrame.fps) || 30));
  liveRefs.lock.textContent = `POSE LOCK ${lockPct}% · ${fps} FPS · ON-DEVICE`;
  if (poseFrame && Number.isFinite(poseFrame.torsoFromHorizontal)) {
    liveRefs.angle.textContent = `${Math.round(poseFrame.torsoFromHorizontal)}°`;
    const hint = poseFrame.phaseHint ?? 0.2;
    liveRefs.angle.style.left = `${40 + hint * 6}%`;
    liveRefs.angle.style.top = `${42 + (1 - hint) * 8}%`;
  }

  const fault = working ? session.primary : null;
  const cue = warmup ? WARMUP[session.warmupIndex].cue : (fault ? exercise.cues[fault] || exercise.cues.spine : exercise.cues.good);
  liveRefs.pill.querySelector(".pill-text").textContent = cue;
  const mark = liveRefs.pill.querySelector(".mark");
  mark.classList.toggle("bad", !!fault);
  mark.textContent = fault ? "×" : "✓";
  const remaining = remainingReps(Math.min(target, shown), exercise.reps || target);
  const banner = warmup
    ? WARMUP[session.warmupIndex].cue
    : bannerCopy({
      fault,
      phase: phase.id,
      remaining,
      timed: exercise.timed,
      secondsLeft: session.workLeft,
    });
  liveRefs.banner.textContent = banner;
  liveRefs.banner.classList.toggle("is-bad", !!fault);
  liveRefs.banner.classList.toggle("is-soft", !fault && phase.id !== "final");

  const stageOn = working && inFrame;
  liveRefs.stage.classList.toggle("is-good", stageOn && session.tone !== "bad");
  liveRefs.stage.classList.toggle("is-bad", stageOn && session.tone === "bad");
  liveRefs.stage.classList.toggle("is-idle", !stageOn);

  const showVeil = session.phase === "gate" || session.phase === "ready" || session.phase === "rest";
  liveRefs.veil.classList.toggle("is-hidden", !showVeil);
  liveRefs.skip.classList.toggle("is-hidden", session.phase !== "gate");
  if (session.phase === "gate") {
    liveRefs.veilTitle.textContent = "Raise a hand to start";
    liveRefs.veilCopy.textContent = "Two easy minutes: hinges, shoulders, hamstrings. Skip if you're already warm.";
    liveRefs.tap.textContent = "Tap to start warm-up";
  } else if (session.phase === "ready") {
    const side = exercise.perSide ? (session.block % 2 === 0 ? " — left side" : " — right side") : "";
    liveRefs.veilTitle.textContent = `Raise a hand to start${side}`;
    liveRefs.veilCopy.textContent = exercise.name;
    liveRefs.tap.textContent = "Tap to start";
  } else if (session.phase === "rest") {
    liveRefs.veilTitle.textContent = clock(session.restLeft);
    liveRefs.veilCopy.textContent = "Rest. Raise a hand when you want the next set.";
    liveRefs.tap.textContent = "Tap to start";
  }

  const framePaused = session.frame.paused && !session.pausedManual;
  const manual = session.pausedManual;
  liveRefs.pauseVeil.classList.toggle("is-hidden", !framePaused && !manual);
  if (framePaused) {
    liveRefs.pauseTitle.textContent = "Paused — step back in frame";
    liveRefs.pauseVeil.querySelector("p").textContent = "Timers and rep counting are held. They resume when you're fully back.";
  } else if (manual) {
    liveRefs.pauseTitle.textContent = "Paused";
    liveRefs.pauseVeil.querySelector("p").textContent = "Tap Resume when you want the clock to move again.";
  }
  liveRefs.stage.classList.toggle("has-overlay", showVeil || framePaused || manual);

  const guide = warmup ? WARMUP_GUIDE : exercise.guide;
  const active = (poseFrame && (poseFrame.phaseHint ?? 1) < 0.45) ? "a" : "b";
  liveRefs.guideCards.forEach((card) => {
    const key = card.getAttribute("data-guide");
    const spec = guide[key];
    card.classList.toggle("is-active", key === active && working);
    card.querySelector("img").src = figureSrc(spec.image);
    card.querySelector("b").textContent = spec.kicker;
    card.querySelector(".guide-tag").textContent = spec.tag;
  });
  exercise.checks.forEach((check, index) => {
    const row = liveRefs.checkRows[index];
    const status = (session.checks && session.checks[check.id]) || "pending";
    row.querySelector(".check-label").textContent = checkLabel(check, status);
    const icon = row.querySelector(".mark");
    icon.className = `mark${status === "pass" ? "" : status === "fail" ? " bad" : " empty"}`;
    icon.textContent = status === "pass" ? "✓" : status === "fail" ? "×" : "";
    const next = row.querySelector(".next-tag");
    next.textContent = status === "pending" && check.id === "lockout" ? "NEXT" : "";
  });
  const upcoming = upNext();
  liveRefs.upTitle.textContent = upcoming.title;
  liveRefs.upMeta.textContent = upcoming.meta;
  liveRefs.practiceBtn.classList.toggle("is-hidden", session.input !== "demo");
}

function upNext() {
  const next = session.plan.exercises[session.index + 1];
  if (next) return { title: next.name, meta: `${formatDose(next)} (${next.rest}s rest)` };
  const exercise = current();
  if (session.block + 1 < blocksFor(exercise)) return { title: exercise.name, meta: "Last exercise · next set" };
  return { title: "Summary", meta: "This is the last set" };
}

function clock(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function projectDemoJoints(joints, bounds) {
  const box = bounds || { minX: -1.2, maxX: 1.2, minY: -1.6, maxY: 1.8 };
  const pad = 10;
  const spanX = Math.max(0.4, box.maxX - box.minX);
  const spanY = Math.max(0.4, box.maxY - box.minY);
  const scale = Math.min((100 - pad * 2) / spanX, (100 - pad * 2) / spanY);
  const ox = (100 - spanX * scale) / 2 - box.minX * scale;
  const oy = (100 - spanY * scale) / 2 - box.minY * scale;
  return joints.map(([x, y]) => [x * scale + ox, y * scale + oy]);
}

function setFigure(poseFrame) {
  const tone = session.tone === "bad" ? "#ff5b66" : "#d7fff1";
  if (poseFrame.demoJoints && poseFrame.demoJoints.length === DEMO_JOINTS.length) {
    liveRefs.imgHinge.style.opacity = "0";
    liveRefs.imgLock.style.opacity = "0";
    liveRefs.refHinge.style.opacity = "0";
    liveRefs.refLock.style.opacity = "0";
    if (liveRefs.reflect) liveRefs.reflect.classList.add("is-hidden");
    liveRefs.joints.classList.remove("is-hidden");
    const points = projectDemoJoints(poseFrame.demoJoints, poseFrame.demoBounds);
    const at = (landmark) => points[DEMO_JOINTS.indexOf(landmark)];
    liveRefs.jointDots.forEach((dot, index) => {
      const point = points[index];
      dot.setAttribute("cx", point[0].toFixed(2));
      dot.setAttribute("cy", point[1].toFixed(2));
      const spine = DEMO_JOINTS[index] === 0 || DEMO_JOINTS[index] === 11 || DEMO_JOINTS[index] === 12 || DEMO_JOINTS[index] === 23 || DEMO_JOINTS[index] === 24;
      dot.setAttribute("fill", session.tone === "bad" && spine ? "#ff2e3b" : "#f4f7fb");
    });
    liveRefs.jointLines.forEach((line, index) => {
      const [from, to] = DEMO_EDGES[index];
      const a = at(from);
      const b = at(to);
      line.setAttribute("x1", a[0].toFixed(2));
      line.setAttribute("y1", a[1].toFixed(2));
      line.setAttribute("x2", b[0].toFixed(2));
      line.setAttribute("y2", b[1].toFixed(2));
      line.setAttribute("stroke", tone);
    });
    return;
  }
  if (liveRefs.reflect) liveRefs.reflect.classList.remove("is-hidden");
  liveRefs.joints.classList.add("is-hidden");
  const hint = poseFrame.phaseHint ?? 0.2;
  const showLock = hint >= 0.5;
  liveRefs.imgHinge.style.opacity = showLock ? "0" : "1";
  liveRefs.imgLock.style.opacity = showLock ? "1" : "0";
  liveRefs.refHinge.style.opacity = showLock ? "0" : "1";
  liveRefs.refLock.style.opacity = showLock ? "1" : "0";
}

function drawLandmarks(poseFrame) {
  const canvas = liveRefs.canvas;
  const video = liveRefs.video;
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const width = Math.max(1, Math.round(rect.width * dpr));
  const height = Math.max(1, Math.round(rect.height * dpr));
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, rect.width, rect.height);
  if (!poseFrame || !poseFrame.landmarks) return;
  const box = fitBox(video.videoWidth, video.videoHeight, rect.width, rect.height);
  const color = session.tone === "bad" ? "#ff2e3b" : "#b9ffe4";
  ctx.lineWidth = 3;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  const point = (index) => {
    const landmark = poseFrame.landmarks[index];
    if (!landmark || (landmark.visibility ?? 1) < 0.4) return null;
    return { x: box.x + landmark.x * box.w, y: box.y + landmark.y * box.h };
  };
  for (const [a, b] of POSE_EDGES) {
    const pa = point(a);
    const pb = point(b);
    if (!pa || !pb) continue;
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
  }
  for (const index of [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) {
    const p = point(index);
    if (!p) continue;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function fitBox(vw, vh, cw, ch) {
  if (!vw || !vh) return { x: 0, y: 0, w: cw, h: ch };
  const scale = Math.min(cw / vw, ch / vh);
  const w = vw * scale;
  const h = vh * scale;
  return { x: (cw - w) / 2, y: (ch - h) / 2, w, h };
}

function fillMeter(fraction) {
  const lit = Math.round(Math.max(0, Math.min(1, fraction)) * 12);
  liveRefs.segs.forEach((path, index) => {
    path.setAttribute("fill", index < lit ? segColor(index) : "rgba(255,255,255,0.1)");
  });
}

function segColor(index) {
  const t = index / 11;
  if (t < 0.45) return mixHex("#3c8dff", "#10b981", t / 0.45);
  return mixHex("#10b981", "#eafff6", (t - 0.45) / 0.55);
}

function mixHex(a, b, t) {
  const pa = hex(a);
  const pb = hex(b);
  const c = pa.map((channel, i) => Math.round(channel + (pb[i] - channel) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

function hex(value) {
  return [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16));
}

function segmentPath(cx, cy, r0, r1, a0, a1) {
  const polar = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  const [x0, y0] = polar(r1, a0);
  const [x1, y1] = polar(r1, a1);
  const [x2, y2] = polar(r0, a1);
  const [x3, y3] = polar(r0, a0);
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r1} ${r1} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)} L ${x2.toFixed(2)} ${y2.toFixed(2)} A ${r0} ${r0} 0 ${large} 0 ${x3.toFixed(2)} ${y3.toFixed(2)} Z`;
}

function renderSummary() {
  if (!summary) return renderHome();
  const mins = Math.max(1, Math.round(summary.duration / 60));
  const sync = summary.sync || { status: "idle" };
  const syncText = {
    idle: "Not synced yet",
    off: "GitHub sync off",
    syncing: "Syncing…",
    synced: "Synced to GitHub",
    error: sync.error || "Sync failed",
  }[sync.status] || "Not synced yet";
  return el("div", { class: "shell" }, [
    el("header", { class: "topbar" }, [brand(), el("div", { class: "top-actions" }, [weekChip(), settingsButton()])]),
    el("div", { class: "summary-grid" }, [
      el("section", { class: "card score-card" }, [
        el("p", { class: "kicker", text: "Session complete" }),
        el("h1", { class: "title", text: summary.programName || summary.program }),
        el("div", { class: "score-num" }, [String(summary.cleanPct), el("span", { text: "% clean" })]),
        el("div", { class: "stat-grid" }, [
          stat(String(summary.totalReps), "Reps"),
          stat(`${mins}m`, "Duration"),
          stat(String(summary.weeklyCount), "This week"),
        ]),
        el("ul", { class: "pr-list" }, (summary.prs.length ? summary.prs : ["Solid session. No new marks — the work still counts."]).map((item) => el("li", { text: item }))),
        summary.newMilestones && summary.newMilestones.length
          ? el("div", { class: "miles" }, summary.newMilestones.map((item) => el("span", { text: `Unlocked · ${item.label}` })))
          : null,
      ]),
      el("section", { class: "card done-card" }, [
        el("p", { class: "kicker", text: "How was that?" }),
        el("h2", { class: "title", text: "One tap tunes the next session" }),
        el("div", { class: "choice-row" }, [
          choice("easy", "Too easy"),
          choice("right", "Just right"),
          choice("tough", "Tough"),
        ]),
        summary.difficulty ? el("p", { class: "sub", text: describeAdjustment(summary.difficulty, state.modifiers) }) : el("p", { class: "sub", text: "Too easy adds reps. Tough adds rest. Just right stays put." }),
        el("div", { class: `sync-badge${sync.status === "synced" ? " is-ok" : sync.status === "error" ? " is-bad" : ""}`, text: syncText }),
        el("div", { class: "row-actions" }, [
          el("button", { class: "ghost-btn", type: "button", onClick: () => copySummary(summary) }, "Copy Summary for Ara"),
          el("button", { class: "ghost-btn", type: "button", onClick: () => pushSummary() }, "Sync now"),
          el("button", { class: "start-btn", type: "button", onClick: () => { if (!summary.difficulty) pushSummary(); releaseScreenAwake(); view = "home"; session = null; render(); } }, "Done"),
        ]),
      ]),
    ]),
  ]);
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
  pose.startCamera(frameRefs.video, state.settings.cameraFacing).catch((error) => {
    showToast(cameraErrorMessage(error));
    state.settings.demo = true;
    persist();
    render();
  });
}

function renderFraming() {
  frameRefs = {};
  const video = el("video", { class: "cam", playsinline: true, muted: true, autoplay: true });
  video.muted = true;
  const status = el("h1", { class: "title", text: state.settings.demo ? "Practice skeleton is standing in" : "Looking for a full body" });
  frameRefs.video = video;
  frameRefs.status = status;
  return el("div", { class: "shell" }, [
    el("header", { class: "topbar" }, [
      brand(),
      el("button", { class: "ghost-btn", type: "button", onClick: () => { pose.stop(); view = "home"; render(); } }, "Back"),
    ]),
    el("div", { class: "live-grid" }, [
      el("div", { class: "stage is-idle" }, [
        el("div", { class: "stage-inner" }, [
          state.settings.demo ? el("img", { class: "fig", alt: "", src: figureSrc("lock") }) : video,
          el("div", { class: "veil" }, [
            status,
            el("p", { class: "veil-copy", text: "Side view. Prop the phone 6–8 ft away so head and feet both stay in frame." }),
          ]),
        ]),
      ]),
      el("aside", { class: "rail" }, [
        el("section", { class: "card rail-card" }, [
          el("p", { class: "kicker", text: "Framing" }),
          el("h2", { class: "ex-name", text: "Phone on its side" }),
          el("p", { class: "sub", text: "The screen can mirror to the TV. You watch the TV. The phone watches you." }),
          el("button", { class: "start-btn", type: "button", onClick: () => start("program", state.settings.demo) }, "Start Workout"),
        ]),
      ]),
    ]),
  ]);
}

function paintFraming(poseFrame) {
  if (!frameRefs.status) return;
  frameRefs.status.textContent = poseFrame && poseFrame.inFrame ? "Full body locked" : "Step back so your whole body fits";
}

function currentTutorial() {
  if (!session || session.phase === "gate" || session.phase === "warmup") return WARMUP_TUTORIAL;
  const exercise = current();
  const tutorial = exercise.tutorial || {};
  return {
    name: exercise.name,
    pattern: exercise.pattern,
    exerciseId: exercise.id,
    camera: tutorial.camera || "Stand sideways to the camera, full body in frame.",
    steps: tutorial.steps || [exercise.detail, exercise.cues.good, exercise.cues.lockout],
    watch: tutorial.watch || exercise.cues.spine,
  };
}

function paintGuideFigure(poseFrame) {
  if (!guideRefs.jointDots || !poseFrame || !poseFrame.demoJoints) return;
  const points = projectDemoJoints(poseFrame.demoJoints, poseFrame.demoBounds);
  const at = (landmark) => points[DEMO_JOINTS.indexOf(landmark)];
  guideRefs.jointDots.forEach((dot, index) => {
    const point = points[index];
    dot.setAttribute("cx", point[0].toFixed(2));
    dot.setAttribute("cy", point[1].toFixed(2));
  });
  guideRefs.jointLines.forEach((line, index) => {
    const [from, to] = DEMO_EDGES[index];
    const a = at(from);
    const b = at(to);
    line.setAttribute("x1", a[0].toFixed(2));
    line.setAttribute("y1", a[1].toFixed(2));
    line.setAttribute("x2", b[0].toFixed(2));
    line.setAttribute("y2", b[1].toFixed(2));
  });
}

function stopGuideAnim() {
  if (guideRaf) cancelAnimationFrame(guideRaf);
  guideRaf = 0;
}

function startGuideAnim() {
  stopGuideAnim();
  const started = performance.now();
  const tick = (now) => {
    if (!guideOpen || !guideRefs.step) return;
    const t = now - started;
    const spec = currentTutorial();
    const poseFrame = demoPose(t, {
      pattern: spec.pattern,
      exerciseId: spec.exerciseId,
      form: "good",
      repMs: GUIDE_REP_MS,
    });
    paintGuideFigure(poseFrame);
    const u = (((t % GUIDE_REP_MS) + GUIDE_REP_MS) % GUIDE_REP_MS) / GUIDE_REP_MS;
    const step = u < 1 / 3 ? 0 : u < 2 / 3 ? 1 : 2;
    guideRefs.step.textContent = `Step ${step + 1}`;
    guideRefs.steps.forEach((item, index) => item.classList.toggle("is-on", index === step));
    guideRaf = requestAnimationFrame(tick);
  };
  guideRaf = requestAnimationFrame(tick);
}

function renderGuide() {
  const spec = currentTutorial();
  const jointLines = DEMO_EDGES.map(() => el("line", { "stroke-width": "1.8", "stroke-linecap": "round", stroke: "#d7fff1" }));
  const jointDots = DEMO_JOINTS.map(() => el("circle", { r: "1.35", fill: "#f4f7fb" }));
  const steps = spec.steps.map((text, index) => el("li", {}, [
    el("b", { text: String(index + 1) }),
    el("span", { text }),
  ]));
  guideRefs = {
    jointLines,
    jointDots,
    step: el("div", { class: "guide-step", text: "Step 1" }),
    steps,
  };
  const sheet = el("div", { class: "card guide-sheet", role: "dialog", "aria-modal": "true", "aria-label": "How to do it" }, [
    el("div", { class: "guide-demo" }, [
      el("svg", { viewBox: "0 0 100 100", "aria-hidden": "true" }, [...jointLines, ...jointDots]),
      guideRefs.step,
    ]),
    el("div", { class: "guide-copy" }, [
      el("p", { class: "guide-kicker", text: "How to do it" }),
      el("h2", { text: spec.name }),
      el("p", { class: "guide-camera", text: spec.camera }),
      el("ol", { class: "guide-steps" }, steps),
      el("p", { class: "guide-watch", text: `Watch out for: ${spec.watch}` }),
      el("button", { class: "guide-gotit", type: "button", onClick: closeGuide }, "Got it"),
    ]),
  ]);
  const scrim = el("div", {
    class: "guide-modal",
    onClick: (event) => { if (event.target === scrim) closeGuide(); },
  }, [sheet]);
  queueMicrotask(() => startGuideAnim());
  return scrim;
}

function openGuide() {
  if (!session || view !== "live") return;
  guideOpen = true;
  session.guideOpen = true;
  const existing = root.querySelector(".guide-modal");
  if (existing) existing.remove();
  root.append(renderGuide());
  paint(session.lastPose);
}

function closeGuide() {
  if (!guideOpen) return;
  guideOpen = false;
  if (session) session.guideOpen = false;
  stopGuideAnim();
  const existing = root.querySelector(".guide-modal");
  if (existing) existing.remove();
  guideRefs = {};
  if (session) paint(session.lastPose);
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
  const weightInput = el("input", { type: "number", min: "1", max: "150", step: "0.5", placeholder: "Optional", value: state.settings.weight ?? "" });
  const unit = el("select", {}, [el("option", { value: "lb", text: "lb" }), el("option", { value: "kg", text: "kg" })]);
  unit.value = state.settings.weightUnit;
  const perWeek = el("input", { type: "number", min: "1", max: "7", value: String(state.settings.sessionsPerWeek) });
  const time = el("input", { type: "time", value: state.settings.reminderTime });
  const status = el("p", { class: "help", text: creds.repo ? "Saved on this device only." : "Not configured." });
  const dialog = el("div", { class: "card dialog", role: "dialog", "aria-modal": "true", "aria-label": "Settings" }, [
    el("div", { class: "kicker-row" }, [
      el("h2", { text: "Settings" }),
      el("button", { class: "ghost-btn", type: "button", onClick: closeSettings }, "Close"),
    ]),
    el("p", { class: "ver", text: `v${VERSION} · cache ${CACHE_NAME}` }),
    el("h3", { text: "Audio" }),
    el("div", { class: "seg" }, ["full", "short", "chimes"].map((mode) => el("button", {
      class: `ghost-btn${state.settings.audioMode === mode ? " is-on" : ""}`,
      type: "button",
      onClick: () => {
        state.settings.audioMode = mode;
        audio.setMode(mode);
        persist();
        closeSettings();
        openSettings();
      },
    }, { full: "Full Coach", short: "Short Cues", chimes: "Chimes Only" }[mode]))),
    el("h3", { text: "Practice" }),
    el("button", {
      class: "ghost-btn",
      type: "button",
      onClick: () => {
        state.settings.demo = !state.settings.demo;
        persist();
        showToast(state.settings.demo ? "Practice mode on." : "Practice mode off.");
        closeSettings();
        render();
      },
    }, state.settings.demo ? "Practice mode: on" : "Practice mode: off"),
    el("h3", { text: "Skeleton lighting" }),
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
    el("h3", { text: "Optional bell weight" }),
    el("div", { class: "row-actions" }, [
      weightInput,
      unit,
      el("button", { class: "ghost-btn", type: "button", onClick: () => {
        const value = Number(weightInput.value);
        state.settings.weight = Number.isFinite(value) && value > 0 ? value : null;
        state.settings.weightUnit = unit.value === "kg" ? "kg" : "lb";
        persist();
        showToast(state.settings.weight ? "Saved for your log only." : "Weight cleared.");
      } }, "Save weight"),
    ]),
    el("p", { class: "help", text: "Never shown on the workout cards. Leave blank if you don't want it stored." }),
    el("h3", { text: "Week rhythm" }),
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
    el("h3", { text: "Backup" }),
    el("div", { class: "row-actions" }, [
      el("button", { class: "ghost-btn", type: "button", onClick: () => download("kb-coach-backup.json", JSON.stringify(exportPayload(state, audio.bagSnapshot()), null, 2), "application/json") }, "Export JSON"),
      el("button", { class: "ghost-btn", type: "button", onClick: pickBackup }, "Import JSON"),
      el("button", { class: "ghost-btn", type: "button", onClick: () => copySummary(latestEntry()) }, "Copy Summary for Ara"),
    ]),
    el("h3", { text: "Recent sessions" }),
    el("ul", { class: "history" }, state.logs.slice(-6).reverse().map((log) => el("li", { text: `${log.date} · ${log.program} · ${log.totalReps} reps · ${log.cleanPct}% clean` })) ),
    state.logs.length ? null : el("p", { class: "help", text: "No sessions yet." }),
    el("h3", { text: "Private GitHub sync" }),
    el("p", { class: "help", text: "Optional. A fine-grained token with Contents on one private repo, stored only in localStorage on this device. It is not in the backup and not written into the app." }),
    el("label", { class: "field" }, ["Repo", repoInput]),
    el("label", { class: "field" }, ["Token", tokenInput]),
    status,
    el("div", { class: "row-actions" }, [
      el("button", { class: "ghost-btn", type: "button", onClick: () => {
        const repo = parseRepo(repoInput.value);
        const token = parseToken(tokenInput.value);
        if (!repo || !token) {
          status.textContent = "Use owner/repo and a token of letters, numbers, _ or -.";
          return;
        }
        saveGithub({ repo, token });
        status.textContent = "Saved on this device only.";
      } }, "Save token"),
      el("button", { class: "ghost-btn", type: "button", onClick: async () => {
        status.textContent = "Checking…";
        const result = await checkRepo({ repo: repoInput.value, token: tokenInput.value });
        status.textContent = result.ok ? "Repo reachable." : result.error;
      } }, "Check access"),
      el("button", { class: "ghost-btn", type: "button", onClick: () => { clearGithub(); tokenInput.value = ""; repoInput.value = ""; status.textContent = "Removed from this device."; } }, "Remove token"),
    ]),
    el("h3", { text: "Reset" }),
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
  ]);
  const scrim = el("div", { class: "modal", onClick: (event) => { if (event.target === scrim) closeSettings(); } }, [dialog]);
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
document.addEventListener("visibilitychange", () => {
  if (wakeWanted && document.visibilityState === "visible") holdScreenAwake();
});
document.addEventListener("pointerdown", () => audio.unlock(), { once: true });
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
    await start("program", true);
  },
  async startExpress() {
    await start("express", true);
  },
  skipWarmup() {
    if (session) beginReady();
  },
  openGuide,
  closeGuide,
  prime(options = {}) {
    if (!session) return;
    const index = session.plan.exercises.findIndex((item) => item.id === (options.exerciseId || "swing"));
    session.index = index >= 0 ? index : 0;
    session.block = options.block ?? 1;
    session.phase = "work";
    session.pausedManual = false;
    session.frame = { paused: false, awaySince: null, backSince: null };
    session.input = "demo";
    const exercise = current();
    session.counter = createRepCounter(exercise.pattern, exercise.id);
    session.counter.prime({ reps: options.reps ?? 8, phase: "bottom", reachedDepth: true });
    const form = options.form || "good";
    session.formMode = form;
    session.frozen = true;
    pose.setOptions({ pattern: exercise.pattern, exerciseId: exercise.id, form, frozen: true, out: false, hand: false, pin: null });
    pose.startDemo();
    const frame = demoPose(0, { pattern: exercise.pattern, exerciseId: exercise.id, form });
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
      rep: (document.querySelector(".big-num") || {}).textContent || "",
      banner: (document.querySelector(".cue-banner") || {}).textContent || "",
      pill: (document.querySelector(".pill-text") || {}).textContent || "",
      overlay: pause ? pause.textContent : "",
      ready: (document.querySelector(".veil-title") || {}).textContent || "",
      version: (document.querySelector(".ver") || {}).textContent || "",
      week: (document.querySelector(".pill") || {}).textContent || "",
      wake: document.body.dataset.wake || "off",
      layout: document.body.dataset.layout || "",
      stage: (document.querySelector(".stage") || {}).className || "",
    };
  },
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

async function boot() {
  applyChrome();
  await Promise.all([audio.load(), loadMotion()]);
  renderAndBars();
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
}

boot();
