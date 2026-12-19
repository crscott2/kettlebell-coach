/**
 * Ara audio engine.
 * Plays manifest MP3s when they exist, otherwise Web Speech + soft chimes.
 * Shuffle bags persist in localStorage so a line is not repeated until the pool is done.
 *
 * iOS Safari blocks HTMLAudioElement.play() unless a single reusable element was
 * started synchronously inside a user tap. Unlock that element (and AudioContext)
 * on Start / Voice / Got it, then swap .src for every later coaching cue.
 */

import { createBagStore } from "./engine.js";

const BAG_KEY = "kb-coach-audio-bags-v1";
const SHORT_OK = new Set(["rep_counts", "form_corrections", "prompts", "rest_finish", "warmup", "milestones"]);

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
    this.voice = null;
    this.unlocked = false;
    this.playToken = 0;
    this.seqToken = 0;
    this.silentUrl = clipUrl("silent.wav");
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
    this.mode = mode === "short" || mode === "chimes" ? mode : "full";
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
    });
    audio.addEventListener("error", () => {
      this.speaking = false;
    });
    this.player = audio;
    return audio;
  }

  unlock() {
    this.unlocked = true;
    const ctx = this.context();
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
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
        this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    return this.ctx;
  }

  chime(kind) {
    const ctx = this.context();
    if (!ctx) return;
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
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
    else tone(740, 0.06, "sine", now, 0.045);
  }

  haltPlayback() {
    this.playToken += 1;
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

  stopSpeech() {
    this.seqToken += 1;
    this.haltPlayback();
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
    const items = (this.manifest && this.manifest.categories && this.manifest.categories[category]) || [];
    if (!filter) return items;
    const filtered = items.filter(filter);
    return filtered.length ? filtered : [];
  }

  nextClip(category, filter, poolKey) {
    const items = this.poolItems(category, filter);
    if (!items.length) return null;
    const clip = this.bags.next(poolKey || category, items);
    saveBags(this.bags.snapshot());
    return clip;
  }

  speakText(text, { preempt = false } = {}) {
    if (!text) return;
    if (this.speaking && !preempt) return;
    if (!window.speechSynthesis) return;
    this.haltPlayback();
    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.04;
      utterance.pitch = 1;
      utterance.lang = "en-US";
      if (this.voice) utterance.voice = this.voice;
      utterance.onend = () => {
        this.speaking = false;
      };
      utterance.onerror = () => {
        this.speaking = false;
      };
      this.speaking = true;
      window.speechSynthesis.speak(utterance);
    } catch {
      this.speaking = false;
    }
  }

  async playViaContext(url, token) {
    const ctx = this.context();
    if (!ctx) return false;
    if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }
    try {
      const response = await fetch(url);
      if (!response.ok) return false;
      const raw = await response.arrayBuffer();
      const buffer = await ctx.decodeAudioData(raw.slice(0));
      if (token !== this.playToken) return true;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      this.speaking = true;
      source.onended = () => {
        if (token === this.playToken) this.speaking = false;
      };
      source.start(0);
      return true;
    } catch {
      return false;
    }
  }

  playClip(clip, { preempt = false } = {}) {
    if (!clip) return;
    if (this.speaking && !preempt) return;
    if (clip.file) {
      this.haltPlayback();
      const token = this.playToken;
      const audio = this.ensurePlayer();
      const url = clipUrl(clip.file);
      audio.muted = false;
      audio.volume = 0.92;
      audio.src = url;
      this.speaking = true;
      const pending = audio.play();
      if (pending && typeof pending.then === "function") {
        pending.catch(async () => {
          if (token !== this.playToken) return;
          const played = await this.playViaContext(url, token);
          if (played || token !== this.playToken) return;
          this.speaking = false;
          this.speakText(clip.text, { preempt: true });
        });
      }
      return;
    }
    this.speakText(clip.text, { preempt });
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
    this.playClip(clip, { preempt: true });
  }

  allowed(category) {
    if (this.mode === "chimes") return false;
    if (this.mode === "short" && !SHORT_OK.has(category)) return false;
    return true;
  }

  cue(event, detail = {}) {
    if (event === "rep") {
      this.chime("rep");
      if (!this.allowed("rep_counts")) return;
      const rep = detail.rep;
      const clip = this.nextClip("rep_counts", (item) => item.rep === rep, `rep_counts:${rep}`);
      if (clip) this.playClip(clip);
      else if (NUMBER_WORDS[rep]) this.speakText(`${NUMBER_WORDS[rep]}.`);
      return;
    }
    if (event === "fault") {
      const now = performance.now();
      const key = detail.fault || "form";
      if (now - (this.faultAt[key] || 0) < 5000) return;
      this.faultAt[key] = now;
      this.chime("fault");
      if (!this.allowed("form_corrections")) return;
      const fault = detail.fault;
      const filter = (item) => {
        if (fault === "spine") return item.id.includes("spine") || item.id.includes("brace") || item.id.includes("reset");
        if (fault === "depth") return item.id.includes("hinge") || item.id.includes("plank");
        if (fault === "knees") return item.id.includes("knee");
        if (fault === "lockout") return item.id.includes("lock");
        if (fault === "level") return item.id.includes("carry") || item.id.includes("plank");
        return true;
      };
      const clip = this.nextClip("form_corrections", filter, `form_corrections:${fault || "any"}`);
      this.playClip(clip || this.nextClip("form_corrections", null, "form_corrections"), { preempt: true });
      return;
    }
    if (event === "phase") {
      this.chime("phase");
      if (!this.allowed("encouragement")) return;
      const phase = detail.phase || "groove";
      const clip = this.nextClip("encouragement", (item) => item.phase === phase, `encouragement:${phase}`);
      this.playClip(clip);
      return;
    }
    if (event === "set-end") {
      this.chime("complete");
      if (!this.allowed("rest_finish")) return;
      this.playClip(this.nextClip("rest_finish"));
      return;
    }
    if (event === "rest") {
      this.chime("phase");
      if (!this.allowed("rest_finish")) return;
      this.playClip(this.nextClip("rest_finish", (item) => /rest|breathe|quiet|water|walk/i.test(item.text), "rest_finish:rest"));
      return;
    }
    if (event === "workout-end") {
      this.chime("complete");
      if (!this.allowed("rest_finish")) return;
      this.playClip(this.nextClip("rest_finish", (item) => /session|workout|book|write/i.test(item.text), "rest_finish:end"));
      return;
    }
    if (event === "prompt") {
      this.chime("prompt");
      if (!this.allowed("prompts")) return;
      this.playClip(this.nextClip("prompts"));
      return;
    }
    if (event === "calibrate") {
      this.chime("prompt");
      if (!this.allowed("prompts")) return;
      this.playClip(this.nextClip("prompts", (item) => /mark|ready|continue|wait/i.test(item.text), "prompts:calibrate") || this.nextClip("prompts"), { preempt: true });
      return;
    }
    if (event === "calibrated") {
      this.chime("complete");
      if (!this.allowed("encouragement")) return;
      this.playClip(this.nextClip("encouragement", (item) => item.phase === "locked", "encouragement:calibrated") || this.nextClip("prompts"), { preempt: true });
      return;
    }
    if (event === "exercise") {
      this.chime("prompt");
      if (!this.allowed("prompts")) return;
      this.playClip(this.nextClip("prompts"), { preempt: true });
      return;
    }
    if (event === "warmup") {
      if (!this.allowed("warmup")) {
        this.chime("prompt");
        return;
      }
      this.playClip(this.nextClip("warmup"), { preempt: true });
      return;
    }
    if (event === "banter") {
      if (this.mode !== "full") return;
      this.playClip(this.nextClip("banter"));
      return;
    }
    if (event === "milestone") {
      this.chime("complete");
      if (!this.allowed("milestones")) return;
      const id = detail.milestone;
      const clip = this.nextClip("milestones", (item) => item.milestone === id, `milestones:${id}`);
      this.playClip(clip, { preempt: true });
      return;
    }
    if (event === "pause") this.chime("pause");
  }
}
