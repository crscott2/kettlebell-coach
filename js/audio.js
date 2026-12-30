/**
 * Ara audio engine.
 * Plays manifest MP3s when they exist, otherwise Web Speech + soft chimes.
 * Shuffle bags persist in localStorage so a line is not repeated until the pool is done.
 *
 * iOS Safari blocks HTMLAudioElement.play() unless a single reusable element was
 * started synchronously inside a user tap. Unlock that element and AudioContext
 * on Start / Voice / Got it. Coaching MP3s play through AudioContext so a silent
 * guide <video> can start immediately without iOS pausing it for HTML audio.
 */

import { createBagStore } from "./engine.js";

const BAG_KEY = "kb-coach-audio-bags-v1";
const SHORT_OK = new Set(["rep_counts", "form_corrections", "prompts", "rest_finish", "warmup", "milestones", "tempo"]);
export const RECENT_CLIP_LIMIT = 12;
export const FAULT_COOLDOWN_MS = 20000;
export const TEMPO_COOLDOWN_MS = 20000;
export const CORRECTION_COOLDOWN_MS = 20000;
export const FAULT_SET_CAP = 1;
export const FAULT_CLIP_MAX_CHARS = 52;

export function clipMentionsFeet(item) {
  const hay = `${item && item.id ? item.id : ""} ${item && item.text ? item.text : ""}`.toLowerCase();
  return /\b(feet|foot|plant(?:ed)?|stance)\b/.test(hay) || /quiet feet|reset the feet|midfoot/.test(hay);
}

export function createRecentClipRing(limit = RECENT_CLIP_LIMIT) {
  const ids = [];
  const cap = Math.max(1, Number(limit) || RECENT_CLIP_LIMIT);
  return {
    push(id) {
      if (!id) return;
      ids.push(String(id));
      while (ids.length > cap) ids.shift();
    },
    ids() {
      return ids.slice();
    },
    last() {
      return ids.length ? ids[ids.length - 1] : null;
    },
    has(id) {
      return ids.includes(id);
    },
    reset() {
      ids.length = 0;
    },
  };
}

export function clipsAvoidingRecent(items, recentIds, lastId) {
  const list = (items || []).filter(Boolean);
  if (list.length <= 1) return list;
  const recent = new Set(recentIds || []);
  const last = lastId || null;
  const fresh = list.filter((item) => item.id !== last && !recent.has(item.id));
  if (fresh.length) return fresh;
  const notLast = list.filter((item) => item.id !== last);
  return notLast.length ? notLast : list;
}

const TEMPO_FALLBACK = {
  too_fast: {
    swing: "Let the bell float — don't rush.",
    default: "Slow it down — control the rep.",
  },
  too_slow: {
    swing: "Snap the hips faster.",
    default: "Keep a steady pace.",
  },
};

const HINGE_CLIP = /hinge-|lock-01|brace-01/;
const NON_HINGE_MOVES = new Set([
  "overheadPress", "squat", "hornCurl", "handToHandCurl", "plank", "pushup",
  "halo", "russianTwist", "trident", "woodchop", "thruster", "curlPullover", "march",
  "gobletReverseLunge", "floorPress", "turkishGetUp",
]);
const SIDE_PROMPT_IDS = new Set([
  "prompt-04", "prompt-11", "start-left-hand", "switch-right-hand",
  "switch-left-hand", "switch-halo-right", "switch-woodchop-right",
]);
const MOVE_MARKERS = [
  { ids: ["deadlift", "row", "twoHandRow", "kickback", "cleanAndPress"], re: /\b(deadlifts?|hinge|car door)\b/i },
  { ids: ["squat", "thruster", "gobletReverseLunge"], re: /\b(squats?|goblet)\b/i },
  { ids: ["row", "twoHandRow"], re: /\b(bent-over row|one-arm row|two-hand(?:ed)? row|\brows?\b)/i },
  { ids: ["overheadPress", "thruster"], re: /\b(overhead press|press the kettlebell|two-hand overhead)\b/i },
  { ids: ["march"], re: /\b(march(?:ing)?|suitcase|carry)\b/i },
  { ids: ["halo"], re: /\b(halo|around your head|circle the kettlebell)\b/i },
  { ids: ["plank", "pushup"], re: /\b(plank|pull-through)\b/i },
  { ids: ["pushup", "plank"], re: /\b(push-?ups?)\b/i },
  { ids: ["hornCurl", "handToHandCurl", "curlPullover"], re: /\b(curls?|pullover)\b/i },
  { ids: ["trident"], re: /\b(trident)\b/i },
  { ids: ["russianTwist"], re: /\b(russian twist|twists?)\b/i },
  { ids: ["woodchop"], re: /\b(woodchop(?:pers)?)\b/i },
  { ids: ["kickback"], re: /\b(kickbacks?)\b/i },
  { ids: ["thruster"], re: /\b(thrusters?)\b/i },
  { ids: ["gobletReverseLunge"], re: /\b(reverse lunge|lunges?)\b/i },
  { ids: ["floorPress"], re: /\b(floor press)\b/i },
  { ids: ["cleanAndPress"], re: /\b(clean and press|clean & press)\b/i },
  { ids: ["turkishGetUp"], re: /\b(turkish get-?up|get-ups?)\b/i },
];

export function clipTalksAboutOtherMove(item, exerciseId) {
  if (!item || !exerciseId) return false;
  const hay = `${item.id || ""} ${item.text || ""}`;
  if (String(item.id || "").startsWith("howto-") && item.id !== `howto-${exerciseId}`) return true;
  for (const marker of MOVE_MARKERS) {
    if (marker.ids.includes(exerciseId)) continue;
    if (marker.re.test(hay)) return true;
  }
  return false;
}

export function clipFitsExercise(item, exerciseId) {
  if (!item) return false;
  const id = String(item.id || "");
  if (!exerciseId) return true;
  if (id.startsWith("howto-") && id !== `howto-${exerciseId}`) return false;
  if (id.includes("plank") && exerciseId !== "plank" && exerciseId !== "pushup") return false;
  if (id.includes("carry") && exerciseId !== "march") return false;
  if (id.includes("knee-03") && exerciseId !== "swing") return false;
  if (id.includes("lock-03") && exerciseId !== "swing") return false;
  if (NON_HINGE_MOVES.has(exerciseId) && HINGE_CLIP.test(id)) return false;
  if ((exerciseId === "squat" || exerciseId === "overheadPress" || exerciseId === "thruster") && id.includes("spine-02")) return false;
  if (id.includes("spine-02") && exerciseId !== "row" && exerciseId !== "twoHandRow" && exerciseId !== "deadlift" && exerciseId !== "kickback") return false;
  if (clipTalksAboutOtherMove(item, exerciseId)) return false;
  return true;
}

export function shortestClips(items, maxChars = FAULT_CLIP_MAX_CHARS) {
  const list = (items || []).filter(Boolean);
  if (!list.length) return list;
  const short = list.filter((item) => String(item.text || "").length <= maxChars);
  if (short.length) return short;
  const ranked = list.slice().sort((a, b) => String(a.text || "").length - String(b.text || "").length);
  return ranked.slice(0, Math.max(1, Math.min(3, ranked.length)));
}

function faultNeedles(fault, exerciseId) {
  if (fault === "spine") {
    if (exerciseId === "plank" || exerciseId === "pushup") return ["plank-01", "plank-02", "reset-01"];
    if (exerciseId === "row" || exerciseId === "twoHandRow" || exerciseId === "kickback" || exerciseId === "deadlift") return ["spine-02", "spine-05", "spine-06", "reset-01"];
    if (exerciseId === "overheadPress" || exerciseId === "thruster" || exerciseId === "cleanAndPress" || exerciseId === "floorPress") return ["brace-02", "spine-06", "reset-01"];
    if (exerciseId === "march") return ["carry-01", "brace-02"];
    if (exerciseId === "halo" || exerciseId === "hornCurl" || exerciseId === "handToHandCurl" || exerciseId === "curlPullover") return ["brace-02", "reset-01", "spine-06"];
    return ["spine-05", "spine-06", "reset-01"];
  }
  if (fault === "depth") {
    if (exerciseId === "plank" || exerciseId === "pushup") return ["plank-02", "reset-01"];
    if (exerciseId === "squat" || exerciseId === "thruster" || exerciseId === "gobletReverseLunge") return ["knee-01", "knee-02", "reset-01"];
    if (exerciseId === "row" || exerciseId === "twoHandRow") return ["spine-02", "hinge-01", "hinge-04"];
    if (exerciseId === "deadlift") return ["hinge-01", "hinge-02", "hinge-03", "hinge-04"];
    if (exerciseId === "halo") return ["brace-02", "reset-01"];
    if (exerciseId === "march") return ["carry-01", "carry-02"];
    if (exerciseId === "kickback") return ["spine-02", "reset-01"];
    return ["reset-01", "brace-02"];
  }
  if (fault === "knees") {
    if (exerciseId === "march") return [];
    if (exerciseId === "swing") return ["knee-03", "knee-01", "hinge-01"];
    if (exerciseId === "squat" || exerciseId === "thruster" || exerciseId === "gobletReverseLunge") return ["knee-02", "knee-01"];
    if (exerciseId === "plank" || exerciseId === "pushup") return ["plank-01", "reset-01"];
    if (NON_HINGE_MOVES.has(exerciseId)) return ["reset-01", "brace-02"];
    return ["knee-01", "hinge-01"];
  }
  if (fault === "lockout") {
    if (exerciseId === "swing") return ["lock-03", "lock-01", "lock-02", "reset-02"];
    if (exerciseId === "deadlift") return ["lock-01", "reset-02"];
    if (exerciseId === "overheadPress" || exerciseId === "thruster" || exerciseId === "cleanAndPress" || exerciseId === "floorPress" || exerciseId === "turkishGetUp") return ["brace-02", "reset-02"];
    if (exerciseId === "plank" || exerciseId === "pushup") return ["plank-01", "reset-01"];
    return ["reset-02", "brace-02"];
  }
  if (fault === "level") {
    if (exerciseId === "plank" || exerciseId === "pushup") return ["plank-02", "reset-01"];
    if (exerciseId === "march") return ["carry-01", "brace-02"];
    if (exerciseId === "halo") return ["brace-02", "reset-01"];
    return ["brace-02", "reset-01"];
  }
  return [];
}

export function faultClipFilter(fault, exerciseId) {
  const needles = faultNeedles(fault, exerciseId);
  return (item) => {
    if (!clipFitsExercise(item, exerciseId)) return false;
    if (fault === "knees" && clipMentionsFeet(item) && !/knee/.test(String(item.id || ""))) return false;
    if (clipMentionsFeet(item) && fault !== "knees") return false;
    if (exerciseId === "march" && clipMentionsFeet(item)) return false;
    if (!needles.length) return fault !== "knees";
    return needles.some((needle) => String(item.id || "").includes(needle));
  };
}

export function faultClipIds(items, fault, exerciseId) {
  return (items || []).filter(faultClipFilter(fault, exerciseId)).map((item) => item.id);
}

const TEMPO_BLOCKED_IDS = new Set(["enc-groove-03", "warm-05", "rep-10b", "banter-04"]);

function tempoNeedles(tempo, exerciseId) {
  if (tempo === "too_fast") {
    if (exerciseId === "swing") return ["lock-03", "enc-warm-03"];
    if (exerciseId === "halo") return ["enc-warm-03"];
    if (exerciseId === "plank") return ["plank-02", "enc-warm-03", "enc-locked-03"];
    if (exerciseId === "march") return ["enc-locked-03", "carry-01", "enc-warm-03"];
    if (exerciseId === "overheadPress") return ["enc-warm-03", "form-brace-01", "enc-groove-05", "lock-01"];
    return ["enc-warm-03", "form-brace-01", "enc-groove-05"];
  }
  if (tempo === "too_slow") {
    if (exerciseId === "swing") return ["enc-warm-04", "enc-locked-01", "lock-03"];
    return ["enc-locked-03", "enc-warm-04"];
  }
  return [];
}

export function tempoClipFilter(tempo, exerciseId) {
  const needles = tempoNeedles(tempo, exerciseId);
  return (item) => {
    if (!item || TEMPO_BLOCKED_IDS.has(item.id)) return false;
    if (String(item.id || "").startsWith("rep-")) return false;
    if (!clipFitsExercise(item, exerciseId)) return false;
    const hay = `${item.id || ""} ${item.text || ""}`.toLowerCase();
    if (/tempo's honest/.test(hay)) return false;
    if (String(item.id || "").startsWith("howto-") || String(item.id || "").startsWith("warm-") || String(item.id || "").startsWith("banter-") || String(item.id || "").startsWith("rest-") || String(item.id || "").startsWith("prompt-")) return false;
    if (needles.some((needle) => hay.includes(String(needle).toLowerCase()))) return true;
    if (tempo === "too_fast") return /slow|unhurried|rushed|smooth is fast|brace before|don't add drama/.test(hay);
    if (tempo === "too_slow") return /add speed|trust the hips|float the bell|hips through|steady/.test(hay);
    return false;
  };
}

export function tempoClipIds(items, tempo, exerciseId) {
  return (items || []).filter(tempoClipFilter(tempo, exerciseId)).map((item) => item.id);
}

export function tempoFallbackText(tempo, exerciseId) {
  const bag = TEMPO_FALLBACK[tempo] || TEMPO_FALLBACK.too_fast;
  return (exerciseId === "swing" ? bag.swing : bag.default) || bag.default;
}

const NUMBER_WORDS = {
  1: "One", 2: "Two", 3: "Three", 4: "Four", 5: "Five", 6: "Six", 7: "Seven", 8: "Eight",
  9: "Nine", 10: "Ten", 11: "Eleven", 12: "Twelve", 13: "Thirteen", 14: "Fourteen",
  15: "Fifteen", 16: "Sixteen", 17: "Seventeen", 18: "Eighteen", 19: "Nineteen", 20: "Twenty",
};

function loadBags() {
  try {
    const raw = JSON.parse(localStorage.getItem(BAG_KEY) || "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}

function saveBags(snapshot) {
  try {
    localStorage.setItem(BAG_KEY, JSON.stringify(snapshot));
  } catch {
    /* private mode */
  }
}

export function clearAudioBags() {
  try {
    localStorage.removeItem(BAG_KEY);
  } catch {
    /* ignore */
  }
}

function clipUrl(file) {
  return new URL(`../assets/audio/${file}`, import.meta.url).href;
}

export class AudioEngine {
  constructor() {
    this.mode = "full";
    this.manifest = null;
    this.bags = createBagStore(loadBags());
    this.ctx = null;
    this.speaking = false;
    this.player = null;
    this.faultAt = {};
    this.faultsThisSet = 0;
    this.issuesThisSet = {};
    this.tempoAt = 0;
    this.exerciseId = null;
    this.recentClips = createRecentClipRing(RECENT_CLIP_LIMIT);
    this.pendingTempo = null;
    this.voice = null;
    this.unlocked = false;
    this.playToken = 0;
    this.seqToken = 0;
    this.repChime = true;
    this.silentUrl = clipUrl("silent.wav");
    this.clipSource = null;
    this.clipGain = null;
    this.clipBuffers = new Map();
    this.clipUrlPlaying = "";
    this.speechLog = [];
    this.workoutUsed = { encouragement: new Set(), rest_finish: new Set(), banter: new Set(), prompts: new Set(), form_corrections: new Set() };
    this.lineAt = {};
    this.beepUrls = {};
    this.beepPlayer = null;
    this.currentKind = "";
  }

  async load() {
    try {
      const url = new URL("../assets/audio/manifest.json", import.meta.url);
      const response = await fetch(url);
      if (!response.ok) throw new Error(String(response.status));
      this.manifest = await response.json();
    } catch {
      this.manifest = { categories: {} };
    }
    this.pickVoice();
    if (window.speechSynthesis) {
      window.speechSynthesis.addEventListener("voiceschanged", () => this.pickVoice());
    }
  }

  setMode(mode) {
    this.mode = mode === "short" || mode === "chimes" || mode === "muted" ? mode : "full";
  }

  setRepChime(on) {
    this.repChime = on !== false;
  }

  replaceBags(snapshot) {
    this.bags = createBagStore(snapshot || {});
    saveBags(this.bags.snapshot());
  }

  bagSnapshot() {
    return this.bags.snapshot();
  }

  pickVoice() {
    if (!window.speechSynthesis) return;
    const voices = window.speechSynthesis.getVoices();
    const preferred = [/samantha/i, /google uk english female/i, /female/i, /google us english/i, /karen/i, /moira/i];
    for (const pattern of preferred) {
      const found = voices.find((voice) => pattern.test(voice.name) && /en/i.test(voice.lang));
      if (found) {
        this.voice = found;
        return;
      }
    }
    this.voice = voices.find((voice) => /^en/i.test(voice.lang)) || voices[0] || null;
  }

  ensurePlayer() {
    if (this.player) return this.player;
    const audio = new Audio();
    audio.preload = "auto";
    audio.playsInline = true;
    audio.setAttribute("playsinline", "");
    audio.setAttribute("webkit-playsinline", "");
    audio.volume = 0.92;
    audio.addEventListener("ended", () => {
      this.speaking = false;
      this.currentKind = "";
    });
    audio.addEventListener("error", () => {
      this.speaking = false;
      this.currentKind = "";
    });
    this.player = audio;
    return audio;
  }

  resumeContext() {
    const ctx = this.context();
    if (!ctx) return null;
    if (ctx.state === "suspended" || ctx.state === "interrupted") {
      try {
        const pending = ctx.resume();
        if (pending && typeof pending.catch === "function") pending.catch(() => {});
      } catch {
        /* resume is best-effort outside a gesture */
      }
    }
    return ctx;
  }

  unlock() {
    this.unlocked = true;
    const ctx = this.resumeContext();
    if (ctx) {
      try {
        const buffer = ctx.createBuffer(1, 1, 22050);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start(0);
      } catch {
        /* Context unlock is best-effort; the HTMLAudio element is the iOS path. */
      }
    }
    const audio = this.ensurePlayer();
    audio.muted = false;
    const keepGoing = this.speaking && audio.src && !audio.src.endsWith("silent.wav") && !audio.paused;
    if (keepGoing) return;
    const previousVolume = audio.volume;
    audio.volume = 0;
    try {
      audio.src = this.silentUrl;
      const pending = audio.play();
      if (pending && typeof pending.then === "function") {
        pending.then(() => {
          if (this.speaking) return;
          if (!String(audio.src).includes("silent.wav")) return;
          audio.pause();
          try {
            audio.currentTime = 0;
          } catch {
            /* ignore */
          }
          audio.volume = 0.92;
        }).catch(() => {
          audio.volume = previousVolume || 0.92;
        });
      } else {
        audio.volume = 0.92;
      }
    } catch {
      audio.volume = 0.92;
    }
  }

  context() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AC({ latencyHint: "interactive" });
      } catch {
        try {
          this.ctx = new AC();
        } catch {
          this.ctx = null;
        }
      }
    }
    return this.ctx;
  }

  beepUrl(kind) {
    if (this.beepUrls[kind]) return this.beepUrls[kind];
    const spec = {
      fault: [{ f: 196, ms: 140 }],
      phase: [{ f: 523, ms: 90 }, { f: 784, ms: 120 }],
      complete: [{ f: 523, ms: 100 }, { f: 659, ms: 100 }, { f: 784, ms: 160 }],
      prompt: [{ f: 660, ms: 80 }],
      pause: [{ f: 440, ms: 120 }],
      rep: [{ f: 932, ms: 40 }],
      "rep-final": [{ f: 988, ms: 36 }, { f: 1319, ms: 50 }],
    }[kind] || [{ f: 740, ms: 60 }];
    const sampleRate = 22050;
    const gap = Math.floor(sampleRate * 0.02);
    const chunks = spec.map((tone) => Math.floor(sampleRate * tone.ms / 1000));
    const samples = chunks.reduce((sum, n) => sum + n + gap, 0);
    const bytes = new ArrayBuffer(44 + samples * 2);
    const view = new DataView(bytes);
    const write = (offset, text) => {
      for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i));
    };
    write(0, "RIFF");
    view.setUint32(4, 36 + samples * 2, true);
    write(8, "WAVE");
    write(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    write(36, "data");
    view.setUint32(40, samples * 2, true);
    let cursor = 0;
    spec.forEach((tone, index) => {
      const n = chunks[index];
      for (let i = 0; i < n; i += 1) {
        const env = Math.min(1, i / 80) * Math.min(1, (n - i) / 120);
        const sample = Math.sin((2 * Math.PI * tone.f * i) / sampleRate) * env * 0.18;
        view.setInt16(44 + cursor * 2, Math.max(-1, Math.min(1, sample)) * 32767, true);
        cursor += 1;
      }
      cursor += gap;
    });
    const url = URL.createObjectURL(new Blob([bytes], { type: "audio/wav" }));
    this.beepUrls[kind] = url;
    return url;
  }

  playHtmlChime(kind) {
    try {
      if (!this.beepPlayer) {
        this.beepPlayer = new Audio();
        this.beepPlayer.preload = "auto";
        this.beepPlayer.playsInline = true;
        this.beepPlayer.setAttribute("playsinline", "");
        this.beepPlayer.setAttribute("webkit-playsinline", "");
      }
      this.beepPlayer.muted = false;
      this.beepPlayer.volume = 0.22;
      this.beepPlayer.src = this.beepUrl(kind);
      const pending = this.beepPlayer.play();
      if (pending && typeof pending.catch === "function") pending.catch(() => {});
    } catch {
      /* HTML beep fallback is best-effort */
    }
  }

  chime(kind) {
    if (this.mode === "muted") return;
    if ((kind === "rep" || kind === "rep-final") && this.repChime === false) return;
    const ctx = this.resumeContext();
    if (!ctx || ctx.state !== "running") {
      this.playHtmlChime(kind);
      return;
    }
    this.playOscillatorChime(kind, ctx);
  }

  playOscillatorChime(kind, ctx) {
    const now = ctx.currentTime + 0.01;
    const tone = (freq, dur, type, at, gain) => {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, at);
      amp.gain.setValueAtTime(0.0001, at);
      amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), at + 0.012);
      amp.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start(at);
      osc.stop(at + dur + 0.02);
    };
    if (kind === "fault") tone(196, 0.14, "triangle", now, 0.035);
    else if (kind === "phase") {
      tone(523, 0.09, "sine", now, 0.04);
      tone(784, 0.12, "sine", now + 0.09, 0.04);
    } else if (kind === "complete") {
      tone(523, 0.1, "sine", now, 0.045);
      tone(659, 0.1, "sine", now + 0.11, 0.045);
      tone(784, 0.16, "sine", now + 0.22, 0.04);
    } else if (kind === "prompt") tone(660, 0.08, "sine", now, 0.03);
    else if (kind === "pause") tone(440, 0.12, "sine", now, 0.03);
    else if (kind === "rep") {
      if (this.repChime === false) return;
      tone(932, 0.034, "sine", now, 0.016);
    } else if (kind === "rep-final") {
      if (this.repChime === false) return;
      tone(988, 0.03, "sine", now, 0.018);
      tone(1319, 0.046, "sine", now + 0.052, 0.016);
    } else tone(740, 0.06, "sine", now, 0.045);
  }

  haltPlayback() {
    this.playToken += 1;
    this.stopClipSource();
    this.clipUrlPlaying = "";
    if (this.player) {
      this.player.pause();
      try {
        this.player.currentTime = 0;
      } catch {
        /* ignore */
      }
    }
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    this.speaking = false;
  }

  stopClipSource() {
    const source = this.clipSource;
    this.clipSource = null;
    if (source) {
      try {
        source.onended = null;
        source.stop();
      } catch {
        /* already stopped */
      }
      try {
        source.disconnect();
      } catch {
        /* ignore */
      }
    }
    if (this.clipGain) {
      try {
        this.clipGain.disconnect();
      } catch {
        /* ignore */
      }
      this.clipGain = null;
    }
  }

  stopSpeech() {
    this.seqToken += 1;
    this.pendingTempo = null;
    this.currentKind = "";
    this.haltPlayback();
  }

  setExercise(exerciseId) {
    this.exerciseId = exerciseId || null;
    this.pendingTempo = null;
  }

  resetSetCues() {
    this.faultsThisSet = 0;
    this.issuesThisSet = {};
    this.pendingTempo = null;
  }

  beginWorkout() {
    this.workoutUsed = { encouragement: new Set(), rest_finish: new Set(), banter: new Set(), prompts: new Set(), form_corrections: new Set() };
    this.lineAt = {};
    this.speechLog = [];
    this.resetSetCues();
    this.recentClips.reset();
  }

  speechSnapshot() {
    return this.speechLog.slice();
  }

  flushForTransition(exerciseId) {
    this.stopSpeech();
    this.resetSetCues();
    if (exerciseId) this.setExercise(exerciseId);
  }

  queueTempoAfterSpeech() {
    this.pendingTempo = null;
  }

  logSpeech(entry) {
    this.speechLog.push({
      at: Date.now(),
      ...entry,
    });
  }

  coachingBusy() {
    return !!this.speaking && this.currentKind !== "rep";
  }

  lineKey(clip, fallback = "") {
    if (clip && clip.id) return String(clip.id);
    if (clip && clip.text) return `text:${clip.text}`;
    return fallback;
  }

  recentlySpoken(key, windowMs = CORRECTION_COOLDOWN_MS) {
    if (!key) return false;
    const at = this.lineAt[key] || 0;
    return at && performance.now() - at < windowMs;
  }

  rememberLine(key) {
    if (!key) return;
    this.lineAt[key] = performance.now();
    this.recentClips.push(key);
  }

  pickWorkoutClip(category, items, poolKey) {
    const list = (items || []).filter(Boolean);
    if (!list.length) return null;
    const used = this.workoutUsed[category] || (this.workoutUsed[category] = new Set());
    let fresh = list.filter((item) => item.id && !used.has(item.id));
    if (!fresh.length) {
      used.clear();
      fresh = list.slice();
    }
    const clip = this.rotatePool(fresh, poolKey || category);
    if (clip && clip.id) used.add(clip.id);
    return clip;
  }

  canSpeakCoaching({ key, correction = false, issue = "" } = {}) {
    if (this.coachingBusy()) return false;
    if (correction && key && this.recentlySpoken(key, CORRECTION_COOLDOWN_MS)) return false;
    if (issue) {
      const seen = this.issuesThisSet[issue] || 0;
      if (seen >= FAULT_SET_CAP) {
        const last = this.faultAt[issue] || 0;
        if (!last || performance.now() - last < CORRECTION_COOLDOWN_MS) return false;
      }
    }
    return true;
  }

  clipById(id) {
    if (!id || !this.manifest || !this.manifest.categories) return null;
    for (const items of Object.values(this.manifest.categories)) {
      const found = (items || []).find((item) => item && item.id === id);
      if (found) return found;
    }
    return null;
  }

  waitUntilIdle(token, timeoutMs = 12000) {
    const started = Date.now();
    return new Promise((resolve) => {
      const tick = () => {
        if (token !== this.playToken) {
          resolve(false);
          return;
        }
        if (!this.speaking) {
          resolve(true);
          return;
        }
        if (Date.now() - started > timeoutMs) {
          this.speaking = false;
          resolve(true);
          return;
        }
        setTimeout(tick, 40);
      };
      tick();
    });
  }

  async playSequence(steps) {
    this.stopSpeech();
    const seq = this.seqToken;
    for (const step of steps || []) {
      if (seq !== this.seqToken) return;
      const clip = step && step.id ? this.clipById(step.id) : null;
      if (clip && clip.file) this.playClip(clip, { preempt: true });
      else if (clip && clip.text) this.speakText(clip.text, { preempt: true });
      else if (step && step.text) this.speakText(step.text, { preempt: true });
      else continue;
      const token = this.playToken;
      await this.waitUntilIdle(token);
    }
  }

  poolItems(category, filter) {
    let items = (this.manifest && this.manifest.categories && this.manifest.categories[category]) || [];
    if (category === "prompts") items = items.filter((item) => item && !SIDE_PROMPT_IDS.has(item.id));
    if (!filter) return items;
    const filtered = items.filter(filter);
    return filtered.length ? filtered : [];
  }

  allItems() {
    if (!this.manifest || !this.manifest.categories) return [];
    return Object.values(this.manifest.categories).flat().filter(Boolean);
  }

  rememberClip(clip) {
    if (clip && clip.id) this.recentClips.push(clip.id);
  }

  rotatePool(items, poolKey) {
    const rotated = clipsAvoidingRecent(items, this.recentClips.ids(), this.recentClips.last());
    if (!rotated.length) return null;
    const clip = this.bags.next(poolKey, rotated);
    saveBags(this.bags.snapshot());
    this.rememberClip(clip);
    return clip;
  }

  nextAnyClip(filter, poolKey) {
    const items = this.allItems().filter(filter || (() => true));
    if (!items.length) return null;
    return this.rotatePool(items, poolKey || "any");
  }

  nextClip(category, filter, poolKey) {
    const items = this.poolItems(category, filter);
    if (!items.length) return null;
    const scoped = category === "form_corrections" ? shortestClips(items) : items;
    return this.rotatePool(scoped, poolKey || category);
  }

  speakText(text, { preempt = false, kind = "coach" } = {}) {
    if (!text) return false;
    const key = `text:${text}`;
    if (kind !== "rep" && kind !== "howto") {
      if (this.speaking && !preempt) {
        this.logSpeech({ kind, id: key, text, skipped: "busy" });
        return false;
      }
      if (this.recentlySpoken(key)) {
        this.logSpeech({ kind, id: key, text, skipped: "repeat" });
        return false;
      }
    }
    if (!window.speechSynthesis) return false;
    this.rememberLine(key);
    this.logSpeech({ kind, id: key, text, skipped: "" });
    this.haltPlayback();
    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.04;
      utterance.pitch = 1;
      utterance.lang = "en-US";
      if (this.voice) utterance.voice = this.voice;
      utterance.onend = () => {
        this.speaking = false;
        this.currentKind = "";
      };
      utterance.onerror = () => {
        this.speaking = false;
        this.currentKind = "";
      };
      this.speaking = true;
      this.currentKind = kind;
      window.speechSynthesis.speak(utterance);
      return true;
    } catch {
      this.speaking = false;
      this.currentKind = "";
      return false;
    }
  }

  async decodeClip(url) {
    if (this.clipBuffers.has(url)) return this.clipBuffers.get(url);
    const ctx = this.context();
    if (!ctx) return null;
    const response = await fetch(url);
    if (!response.ok) return null;
    const raw = await response.arrayBuffer();
    const buffer = await ctx.decodeAudioData(raw.slice(0));
    this.clipBuffers.set(url, buffer);
    return buffer;
  }

  async playViaContext(url, token) {
    const ctx = this.context();
    if (!ctx) return false;
    if (ctx.state === "suspended" || ctx.state === "interrupted") {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }
    if (ctx.state !== "running") return false;
    try {
      const buffer = await this.decodeClip(url);
      if (!buffer) return false;
      if (token !== this.playToken) return true;
      this.stopClipSource();
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      gain.gain.value = 0.92;
      source.buffer = buffer;
      source.connect(gain);
      gain.connect(ctx.destination);
      this.clipSource = source;
      this.clipGain = gain;
      this.clipUrlPlaying = url;
      this.speaking = true;
      source.onended = () => {
        if (this.clipSource === source) this.clipSource = null;
        if (token === this.playToken) {
          this.speaking = false;
          this.clipUrlPlaying = "";
          this.currentKind = "";
        }
      };
      source.start(0);
      return true;
    } catch {
      return false;
    }
  }

  playViaElement(clip, url, token) {
    const audio = this.ensurePlayer();
    audio.muted = false;
    audio.volume = 0.92;
    audio.src = url;
    this.clipUrlPlaying = url;
    this.speaking = true;
    const pending = audio.play();
    if (pending && typeof pending.then === "function") {
      pending.catch(async () => {
        if (token !== this.playToken) return;
        this.speaking = false;
        this.speakText(clip.text, { preempt: true });
      });
    }
  }

  playClip(clip, { preempt = false, kind = "coach" } = {}) {
    if (!clip) return false;
    const key = this.lineKey(clip);
    if (kind !== "rep" && kind !== "howto") {
      if (this.speaking && !preempt) {
        this.logSpeech({ kind, id: key, text: clip.text || "", skipped: "busy" });
        return false;
      }
      if (this.recentlySpoken(key) && kind !== "prompt-fixed") {
        this.logSpeech({ kind, id: key, text: clip.text || "", skipped: "repeat" });
        return false;
      }
    } else if (this.coachingBusy() && kind === "rep") {
      this.logSpeech({ kind, id: key, text: clip.text || "", skipped: "busy" });
      return false;
    } else if (this.speaking && kind === "rep" && this.currentKind === "rep") {
      this.haltPlayback();
    }
    this.rememberLine(key);
    this.currentKind = kind;
    this.logSpeech({ kind, id: key, text: clip.text || "", skipped: "" });
    if (clip.file) {
      this.haltPlayback();
      const token = this.playToken;
      const url = clipUrl(clip.file);
      this.speaking = true;
      this.currentKind = kind;
      this.clipUrlPlaying = url;
      const ctx = this.context();
      if (ctx) {
        this.playViaContext(url, token).then((played) => {
          if (played || token !== this.playToken) return;
          this.playViaElement(clip, url, token);
        }).catch(() => {
          if (token !== this.playToken) return;
          this.playViaElement(clip, url, token);
        });
        return;
      }
      this.playViaElement(clip, url, token);
      return;
    }
    this.speakText(clip.text, { preempt, kind });
    return true;
  }

  preview() {
    this.unlock();
    if (this.mode === "chimes") {
      this.chime("prompt");
      return;
    }
    const clip = this.nextClip("prompts", (item) => item.id === "prompt-08", "prompts:preview")
      || this.nextClip("prompts")
      || { file: "prompts/prompt-08.mp3", text: "Raise a hand to continue." };
    this.playClip(clip, { preempt: true, kind: "howto" });
  }

  allowed(category) {
    if (this.mode === "chimes" || this.mode === "muted") return false;
    if (this.mode === "short" && !SHORT_OK.has(category)) return false;
    return true;
  }

  cue(event, detail = {}) {
    if (event === "rep") {
      if (detail.clean !== false) this.chime(detail.finishing ? "rep-final" : "rep");
      if (!this.allowed("rep_counts")) return;
      const rep = detail.rep;
      const exerciseId = detail.exerciseId;
      const clip = this.nextClip("rep_counts", (item) => item.rep === rep && !clipMentionsFeet(item), `rep_counts:${rep}:${exerciseId || "any"}`);
      if (clip) this.playClip(clip, { kind: "rep" });
      else if (NUMBER_WORDS[rep]) this.speakText(`${NUMBER_WORDS[rep]}.`, { kind: "rep" });
      return;
    }
    if (event === "fault") {
      const now = performance.now();
      const exerciseId = detail.exerciseId || this.exerciseId;
      if (exerciseId && this.exerciseId && exerciseId !== this.exerciseId) return;
      const issue = `${detail.fault || "form"}:${exerciseId || "any"}`;
      if (!this.canSpeakCoaching({ correction: true, issue })) return;
      if (now - (this.faultAt[issue] || 0) < FAULT_COOLDOWN_MS && (this.issuesThisSet[issue] || 0) >= FAULT_SET_CAP) return;
      this.faultAt[issue] = now;
      this.issuesThisSet[issue] = (this.issuesThisSet[issue] || 0) + 1;
      this.faultsThisSet += 1;
      this.chime("fault");
      if (!this.allowed("form_corrections")) return;
      const fault = detail.fault;
      if (fault === "knees" && exerciseId === "march") return;
      const filter = faultClipFilter(fault, exerciseId);
      const pool = this.poolItems("form_corrections", filter).filter((item) => clipFitsExercise(item, exerciseId));
      const clip = this.pickWorkoutClip("form_corrections", shortestClips(pool), `form_corrections:${fault || "any"}:${exerciseId || "any"}`);
      if (clip) this.playClip(clip, { kind: "correction" });
      return;
    }
    if (event === "tempo") {
      const now = performance.now();
      const exerciseId = detail.exerciseId || this.exerciseId;
      if (exerciseId && this.exerciseId && exerciseId !== this.exerciseId) return;
      const issue = `tempo:${detail.tempo || "any"}:${exerciseId || "any"}`;
      if (!this.canSpeakCoaching({ correction: true, issue })) return;
      if (now - this.tempoAt < TEMPO_COOLDOWN_MS) return;
      this.tempoAt = now;
      this.faultAt[issue] = now;
      this.issuesThisSet[issue] = (this.issuesThisSet[issue] || 0) + 1;
      this.chime("prompt");
      if (this.mode === "chimes" || this.mode === "muted") return;
      const tempo = detail.tempo;
      const formPool = this.poolItems("form_corrections", tempoClipFilter(tempo, exerciseId));
      const encPool = ((this.manifest && this.manifest.categories && this.manifest.categories.encouragement) || [])
        .filter((item) => tempoClipFilter(tempo, exerciseId)(item) && clipFitsExercise(item, exerciseId));
      const clip = this.pickWorkoutClip("form_corrections", formPool, `tempo:${tempo || "any"}:${exerciseId || "any"}`)
        || this.pickWorkoutClip("encouragement", encPool, `tempo-enc:${tempo || "any"}:${exerciseId || "any"}`);
      if (clip) this.playClip(clip, { kind: "correction" });
      else this.speakText(tempoFallbackText(tempo, exerciseId), { kind: "correction" });
      return;
    }
    if (event === "phase") {
      if (!this.canSpeakCoaching()) return;
      this.chime("phase");
      if (!this.allowed("encouragement")) return;
      const phase = detail.phase || "groove";
      const exerciseId = detail.exerciseId || this.exerciseId;
      if (exerciseId && this.exerciseId && exerciseId !== this.exerciseId) return;
      const tempoFault = detail.tempoCue === "too_fast" || detail.tempoCue === "too_slow";
      const honestTempo = (item) => item && (item.id === "enc-groove-03" || /tempo's honest/i.test(item.text || ""));
      const fits = (item) => clipFitsExercise(item, exerciseId) && !(tempoFault && honestTempo(item));
      const primary = ((this.manifest && this.manifest.categories && this.manifest.categories.encouragement) || [])
        .filter((item) => item.phase === phase && fits(item));
      const wide = ((this.manifest && this.manifest.categories && this.manifest.categories.encouragement) || [])
        .filter((item) => (item.phase === "groove" || item.phase === "locked" || item.phase === phase) && fits(item));
      const clip = this.pickWorkoutClip("encouragement", primary.length ? primary : wide, `encouragement:${phase}`);
      if (clip) this.playClip(clip, { kind: "encouragement" });
      return;
    }
    if (event === "set-end") {
      this.chime("complete");
      if (!this.allowed("rest_finish") || !this.canSpeakCoaching()) return;
      const pool = this.poolItems("rest_finish", (item) => !clipMentionsFeet(item));
      this.playClip(this.pickWorkoutClip("rest_finish", pool, "rest_finish:set"), { kind: "encouragement" });
      return;
    }
    if (event === "rest") {
      this.chime("phase");
      if (!this.allowed("rest_finish") || !this.canSpeakCoaching()) return;
      const pool = this.poolItems("rest_finish", (item) => !/session|workout|book|write/i.test(item.text) && !clipMentionsFeet(item));
      this.playClip(this.pickWorkoutClip("rest_finish", pool, "rest_finish:rest"), { kind: "encouragement" });
      return;
    }
    if (event === "workout-end") {
      this.chime("complete");
      if (!this.allowed("rest_finish")) return;
      const pool = this.poolItems("rest_finish", (item) => /session|workout|book|write|finish|clean work/i.test(item.text));
      this.playClip(this.pickWorkoutClip("rest_finish", pool, "rest_finish:end"), { kind: "encouragement", preempt: true });
      return;
    }
    if (event === "prompt") {
      this.chime("prompt");
      if (!this.allowed("prompts") || !this.canSpeakCoaching()) return;
      const pool = this.poolItems("prompts");
      this.playClip(this.pickWorkoutClip("prompts", pool, "prompts"), { kind: "prompt" });
      return;
    }
    if (event === "side-switch") {
      this.chime("prompt");
      if (!this.allowed("prompts")) return;
      const clipId = detail.clipId || "switch-right-hand";
      const clip = this.clipById(clipId) || this.clipById("prompt-11") || { id: "prompt-11", file: "prompts/prompt-11.mp3", text: "Switch sides, then a hand to start." };
      this.playClip(clip, { preempt: true, kind: "prompt-fixed" });
      return;
    }
    if (event === "ready-hand") {
      this.chime("prompt");
      if (!this.allowed("prompts")) return;
      const clip = detail.clipId ? this.clipById(detail.clipId) : null;
      if (clip) this.playClip(clip, { preempt: true, kind: "prompt-fixed" });
      else if (this.canSpeakCoaching()) this.playClip(this.pickWorkoutClip("prompts", this.poolItems("prompts"), "prompts"), { kind: "prompt" });
      return;
    }
    if (event === "calibrate") {
      this.chime("prompt");
      if (!this.allowed("prompts") || !this.canSpeakCoaching()) return;
      const pool = this.poolItems("prompts", (item) => /mark|ready|continue|wait/i.test(item.text));
      this.playClip(this.pickWorkoutClip("prompts", pool.length ? pool : this.poolItems("prompts"), "prompts:calibrate"), { kind: "prompt" });
      return;
    }
    if (event === "calibrated") {
      this.chime("complete");
      if (!this.allowed("encouragement") || !this.canSpeakCoaching()) return;
      const pool = ((this.manifest && this.manifest.categories && this.manifest.categories.encouragement) || []).filter((item) => item.phase === "locked");
      this.playClip(this.pickWorkoutClip("encouragement", pool.length ? pool : this.poolItems("prompts"), "encouragement:calibrated"), { kind: "encouragement" });
      return;
    }
    if (event === "exercise") {
      this.chime("prompt");
      if (!this.allowed("prompts") || !this.canSpeakCoaching()) return;
      this.playClip(this.pickWorkoutClip("prompts", this.poolItems("prompts"), "prompts"), { kind: "prompt" });
      return;
    }
    if (event === "warmup") {
      if (!this.allowed("warmup")) {
        this.chime("prompt");
        return;
      }
      if (!this.canSpeakCoaching()) return;
      this.playClip(this.pickWorkoutClip("prompts", this.poolItems("warmup"), "warmup"), { kind: "prompt" });
      return;
    }
    if (event === "banter") {
      if (this.mode !== "full" || !this.canSpeakCoaching()) return;
      const pool = this.poolItems("banter", (item) => !/inbox|playlist|phone/i.test(item.text) && clipFitsExercise(item, detail.exerciseId || this.exerciseId));
      this.playClip(this.pickWorkoutClip("banter", pool, "banter:coach"), { kind: "encouragement" });
      return;
    }
    if (event === "milestone") {
      this.chime("complete");
      if (!this.allowed("milestones") || !this.canSpeakCoaching()) return;
      const id = detail.milestone;
      const clip = this.nextClip("milestones", (item) => item.milestone === id, `milestones:${id}`);
      this.playClip(clip, { kind: "encouragement" });
      return;
    }
    if (event === "pause") this.chime("pause");
  }
}
