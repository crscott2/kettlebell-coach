/**
 * Optional private-repo sync. The token is passed in by the caller
 * and is never written to disk by this module.
 */

import { decodeB64, encodeB64, mergeRemoteList, parseRepo, parseToken, safeError } from "./engine.js";

function githubHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json",
  };
}

function workoutsUrl(repo) {
  const [owner, name] = repo.split("/");
  return `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/contents/workouts.json`;
}

function sameWorkoutList(left, right) {
  if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) return false;
  return left.every((item, index) => JSON.stringify(item) === JSON.stringify(right[index]));
}

function commitMessage(entries) {
  if (entries.length === 1) return `Log workout ${entries[0].date} (${entries[0].program})`;
  return `Log ${entries.length} workouts`;
}

export async function syncWorkouts(entries, creds) {
  const repo = parseRepo(creds && creds.repo);
  const token = parseToken(creds && creds.token);
  if (!repo || !token) return { ok: false, error: "Add a valid repo and token first." };
  const incoming = (Array.isArray(entries) ? entries : [entries]).filter((entry) => entry && typeof entry === "object" && entry.id);
  if (!incoming.length) return { ok: true, count: 0, unchanged: true };
  const url = workoutsUrl(repo);
  const headers = githubHeaders(token);
  try {
    const got = await fetch(url, { headers });
    let sha = null;
    let remote = [];
    let list = [];
    if (got.status === 200) {
      const data = await got.json();
      sha = data.sha;
      let parsed;
      try {
        parsed = JSON.parse(decodeB64(data.content || ""));
      } catch {
        return { ok: false, error: "workouts.json could not be read. Sync skipped." };
      }
      const merged = mergeRemoteList(parsed, incoming);
      if (!merged.ok) return merged;
      remote = parsed;
      list = merged.list;
    } else if (got.status === 404) {
      const merged = mergeRemoteList([], incoming);
      if (!merged.ok) return merged;
      list = merged.list;
    } else {
      return { ok: false, error: `GitHub responded ${got.status}.` };
    }
    if (got.status === 200 && sameWorkoutList(remote, list)) {
      return { ok: true, count: incoming.length, unchanged: true };
    }
    const body = {
      message: commitMessage(incoming),
      content: encodeB64(`${JSON.stringify(list, null, 2)}\n`),
    };
    if (sha && got.status !== 404) body.sha = sha;
    const put = await fetch(url, { method: "PUT", headers, body: JSON.stringify(body) });
    if (!put.ok) return { ok: false, error: `GitHub responded ${put.status}.` };
    return { ok: true, count: incoming.length, unchanged: false };
  } catch (error) {
    return { ok: false, error: safeError(error && error.message ? error.message : "Network error") };
  }
}

export async function syncWorkout(entry, creds) {
  return syncWorkouts(entry ? [entry] : [], creds);
}

export async function checkRepo(creds) {
  const repo = parseRepo(creds && creds.repo);
  const token = parseToken(creds && creds.token);
  if (!repo || !token) return { ok: false, error: "Add a valid repo and token first." };
  const [owner, name] = repo.split("/");
  const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
  try {
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
    });
    if (response.status === 200) return { ok: true };
    if (response.status === 401 || response.status === 403) return { ok: false, error: "Token was rejected. Check the fine-grained permission." };
    if (response.status === 404) return { ok: false, error: "Repo not found for this token." };
    return { ok: false, error: `GitHub responded ${response.status}.` };
  } catch (error) {
    return { ok: false, error: safeError(error && error.message ? error.message : "Network error") };
  }
}
