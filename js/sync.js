/**
 * Optional private-repo sync. The token is passed in by the caller
 * and is never written to disk by this module.
 */

import { decodeB64, encodeB64, mergeRemoteList, parseRepo, parseToken, safeError } from "./engine.js";

export async function syncWorkout(entry, creds) {
  const repo = parseRepo(creds && creds.repo);
  const token = parseToken(creds && creds.token);
  if (!repo || !token) return { ok: false, error: "Add a valid repo and token first." };
  const [owner, name] = repo.split("/");
  const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/contents/workouts.json`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json",
  };
  try {
    const got = await fetch(url, { headers });
    let sha = null;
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
      const merged = mergeRemoteList(parsed, entry);
      if (!merged.ok) return merged;
      list = merged.list;
    } else if (got.status === 404) {
      list = [entry];
    } else {
      return { ok: false, error: `GitHub responded ${got.status}.` };
    }
    const body = {
      message: `Log workout ${entry.date} (${entry.program})`,
      content: encodeB64(`${JSON.stringify(list, null, 2)}\n`),
    };
    if (sha && got.status !== 404) body.sha = sha;
    const put = await fetch(url, { method: "PUT", headers, body: JSON.stringify(body) });
    if (!put.ok) return { ok: false, error: `GitHub responded ${put.status}.` };
    return { ok: true };
  } catch (error) {
    return { ok: false, error: safeError(error && error.message ? error.message : "Network error") };
  }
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
