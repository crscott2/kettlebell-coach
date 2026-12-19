/**
 * Device-local persistence. The GitHub token lives in its own key
 * and is excluded from backup export.
 */

import { freshState, normalizeState } from "./engine.js";

const STATE_KEY = "kb-coach-state-v1";
const GITHUB_KEY = "kb-coach-github-v1";

function readJSON(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadState() {
  return normalizeState(readJSON(STATE_KEY) || freshState());
}

export function saveState(state) {
  const clean = normalizeState(state);
  writeJSON(STATE_KEY, clean);
  return clean;
}

export function loadGithub() {
  const raw = readJSON(GITHUB_KEY);
  if (!raw || typeof raw !== "object") return { repo: "", token: "" };
  return {
    repo: typeof raw.repo === "string" ? raw.repo : "",
    token: typeof raw.token === "string" ? raw.token : "",
  };
}

export function saveGithub(creds) {
  writeJSON(GITHUB_KEY, {
    repo: String(creds.repo || "").trim(),
    token: String(creds.token || "").trim(),
  });
}

export function clearGithub() {
  try {
    localStorage.removeItem(GITHUB_KEY);
  } catch {
    /* ignore */
  }
}

export function exportPayload(state, bags) {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    state: normalizeState(state),
    audioBags: bags || {},
  };
}

export function importPayload(payload) {
  if (!payload || typeof payload !== "object") throw new Error("That file is not a KB Coach backup.");
  const source = payload.state && typeof payload.state === "object" ? payload.state : payload;
  if (!source.settings && !source.logs) throw new Error("That file is not a KB Coach backup.");
  return {
    state: normalizeState(source),
    audioBags: payload.audioBags && typeof payload.audioBags === "object" ? payload.audioBags : null,
  };
}
