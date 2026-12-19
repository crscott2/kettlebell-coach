/**
 * Ara audio engine.
 * Plays manifest MP3s when they exist, otherwise Web Speech + soft chimes.
 * Shuffle bags persist in localStorage so a line is not repeated until the pool is done.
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

export class AudioEngine {
  constructor() {
    this.mode = "full";
    this.manifest = null;
    this.bags = createBagStore(loadBags());
    this.ctx = null;
    this.speaking = false;
    this.currentAudio = null;
    this.faultAt = {};
    this.voice = null;
    this.unlocked = false;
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

  unlock() {
    this.unlocked = true;
    const ctx = this.context();
    if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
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

  stopSpeech() {
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.src = "";
      this.currentAudio = null;
    }
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    this.speaking = false;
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
    this.stopSpeech();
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

  playClip(clip, { preempt = false } = {}) {
    if (!clip) return;
    if (this.speaking && !preempt) return;
    if (clip.file) {
      this.stopSpeech();
      const audio = new Audio(new URL(`../assets/audio/${clip.file}`, import.meta.url));
      audio.preload = "auto";
      audio.volume = 0.9;
      this.currentAudio = audio;
      this.speaking = true;
      audio.addEventListener("ended", () => {
        this.speaking = false;
      });
      audio.addEventListener("error", () => {
        this.speaking = false;
        this.currentAudio = null;
        this.speakText(clip.text, { preempt: true });
      });
      audio.play().catch(() => {
        this.speaking = false;
        this.speakText(clip.text, { preempt: true });
      });
      return;
    }
    this.speakText(clip.text, { preempt });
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
