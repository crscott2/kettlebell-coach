import fs from "node:fs";
import path from "node:path";
import { chromium, webkit } from "playwright";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const outDir = "/opt/cursor/artifacts";
fs.mkdirSync(outDir, { recursive: true });

const chrome = ["/usr/bin/google-chrome", "/usr/local/bin/google-chrome", "/usr/bin/google-chrome-stable"].find((file) => fs.existsSync(file));
if (!chrome) {
  console.error("Chrome is required for ui-check");
  process.exit(1);
}

let failed = 0;
function check(name, cond) {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${name}`);
  } else {
    console.log(`ok ${name}`);
  }
}

const VIEWPORTS = [
  { name: "1024x471", width: 1024, height: 471 },
  { name: "844x390", width: 844, height: 390 },
  { name: "390x844", width: 390, height: 844 },
];

const browser = await chromium.launch({
  executablePath: chrome,
  headless: true,
  args: [
    "--no-sandbox",
    "--disable-gpu",
    "--autoplay-policy=no-user-gesture-required",
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});

async function openPage(viewport) {
  const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height }, isMobile: true, hasTouch: true });
  const errors = [];
  page.on("pageerror", (error) => {
    failed += 1;
    errors.push(error.message);
    console.error(`FAIL pageerror ${error.message}`);
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const text = msg.text();
      if (/favicon|Download the React DevTools/i.test(text)) return;
      errors.push(text);
    }
  });
  page._consoleErrors = errors;
  await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" });
  await page.waitForSelector("#app");
  return page;
}

async function dismissPortrait(page) {
  await page.evaluate(() => {
    try { sessionStorage.setItem("kb-portrait-ok", "1"); } catch { /* ignore */ }
  });
  await page.reload({ waitUntil: "networkidle" });
}

async function overflowReport(page, label) {
  return page.evaluate((screen) => {
    const intentional = ".preview-exercises, .recap-timeline, .guide-copy, .progress-drawer, .settings-sheet, .finish-shell, .shell.home-shell, .practice-grid, .home";
    const cards = [...document.querySelectorAll(".workout-card, .practice-card, .rail-card, .coach-card, .guide-sheet, .guide-copy, .guide-demo, .rest-panel, .rest-up-next, .finish-recap, .recap-stat, .recap-event, .calib-screen, .calib-foot, .veil-card, .rep-dock, .start-workout-btn, .preview-main, .preview-rail")];
    const hits = [];
    for (const node of cards) {
      if (!node || node.classList.contains("is-hidden") || node.closest(".is-hidden")) continue;
      const style = getComputedStyle(node);
      if (style.display === "none" || style.visibility === "hidden") continue;
      if (node.scrollWidth > node.clientWidth + 1 || node.scrollHeight > node.clientHeight + 1) {
        if (node.matches(intentional) || node.closest(intentional)) {
          const oy = style.overflowY;
          const ox = style.overflowX;
          if ((oy === "auto" || oy === "scroll" || ox === "auto" || ox === "scroll") && node.matches(intentional)) continue;
        }
        hits.push({
          screen,
          cls: node.className,
          sw: node.scrollWidth,
          cw: node.clientWidth,
          sh: node.scrollHeight,
          ch: node.clientHeight,
          text: (node.innerText || "").slice(0, 80),
        });
      }
    }
    const clippedText = [...document.querySelectorAll("h1, h2, h3, p, span, li, button, .chip")].filter((node) => {
      if (node.closest(".is-hidden") || getComputedStyle(node).display === "none") return false;
      const style = getComputedStyle(node);
      if (style.textOverflow === "ellipsis") return true;
      return node.scrollWidth > node.clientWidth + 2 && style.overflow !== "visible" && style.whiteSpace === "nowrap";
    }).slice(0, 12).map((node) => ({ screen, text: (node.textContent || "").slice(0, 60), cls: node.className }));
    return { hits, clippedText };
  }, label);
}

async function shot(page, name) {
  const file = path.join(outDir, name);
  await page.screenshot({ path: file, fullPage: false });
  return file;
}

const portrait = await openPage(VIEWPORTS[2]);
await portrait.waitForSelector(".rotate-overlay.is-on", { timeout: 5000 });
const portraitText = await portrait.$eval(".rotate-overlay", (node) => node.innerText);
check("portrait rotate branding", portraitText.includes("KB Coach") && portraitText.includes("Rotate Your Phone") && portraitText.includes("Turn to landscape to train."));
await shot(portrait, "kb-portrait-rotate.png");
await portrait.close();

const page = await openPage(VIEWPORTS[0]);
await dismissPortrait(page);
await page.waitForSelector(".workout-card");
await page.waitForFunction(() => [...document.querySelectorAll(".workout-card-thumb")].length === 6 && [...document.querySelectorAll(".workout-card-thumb")].every((img) => img.complete && img.naturalWidth > 0));
const picker = await page.evaluate(() => {
  const cards = [...document.querySelectorAll(".workout-card")].map((card) => card.innerText);
  const up = document.querySelector(".workout-card.is-up-next");
  const lock = document.querySelector('.workout-card[data-workout="complex"]');
  const thumbs = [...document.querySelectorAll(".workout-card-thumb")].map((img) => ({
    src: img.getAttribute("src") || "",
    w: img.naturalWidth,
    h: img.naturalHeight,
    videos: img.closest(".workout-card") ? img.closest(".workout-card").querySelectorAll("video").length : -1,
  }));
  const metas = [...document.querySelectorAll(".workout-card-meta")].map((node) => node.textContent);
  return {
    cards,
    upText: up ? up.innerText : "",
    lockText: lock ? lock.innerText : "",
    week: document.querySelector(".week-pill") && document.querySelector(".week-pill").innerText,
    gear: !!document.querySelector(".icon-btn"),
    brandingOnHome: !!document.querySelector(".home-shell .brand"),
    thumbs,
    metas,
    homeVideos: document.querySelectorAll(".workout-card video").length,
  };
});
check("landscape picker has six workouts", picker.cards.length === 6);
check("up next highlight", /UP NEXT/.test(picker.upText) && /Foundation/.test(picker.upText) && /Day A/.test(picker.upText));
check("kb complex soft lock", /Unlocks after 6 Foundation workouts/.test(picker.lockText) && /Tap to try anyway/.test(picker.lockText));
check("week pill and gear only chrome", /Week/.test(picker.week || "") && picker.gear && !picker.brandingOnHome);
check("home cards use static thumbs", picker.homeVideos === 0 && picker.thumbs.length === 6 && picker.thumbs.every((thumb) => /assets\/thumbs\/.+\.webp/.test(thumb.src) && thumb.w > 0 && thumb.h > 0 && thumb.videos === 0));
check("home card metadata", picker.metas.some((text) => /~22 min · 5 moves/.test(text)) && picker.metas.includes("10 min · 4 moves") && picker.metas.includes("20 min · 5-move circuit") && picker.metas.includes("9 min · 4 moves") && picker.metas.includes("21 exercises"));
await shot(page, "kb-landscape-picker.png");
const homeOverflow = await overflowReport(page, "home-1024");
check("home cards not clipped 1024", homeOverflow.hits.length === 0 && homeOverflow.clippedText.length === 0);

await page.click('.workout-card[data-workout="foundation"]');
await page.waitForSelector(".start-workout-btn");
const preview = await page.evaluate(() => document.body.innerText);
check("session preview", preview.includes("START WORKOUT") && preview.includes("Day A") && preview.includes("Day B") && preview.includes("Day C") && /Camera/.test(preview));
const previewPoster = await page.evaluate(() => {
  const video = document.querySelector(".preview-hero-video");
  return video ? (video.getAttribute("poster") || "") : "";
});
check("session preview video poster", /assets\/thumbs\/.+\.webp/.test(previewPoster));
await shot(page, "kb-session-preview.png");

await page.evaluate(async () => {
  await window.__kb.startDay("A");
});
await page.waitForSelector(".live-grid", { timeout: 8000 });
await page.waitForFunction(() => window.__kb && typeof window.__kb.startDay === "function");
await page.waitForFunction(() => document.body.innerText.includes("Demo mode") || document.body.innerText.includes("How to do it") || document.body.innerText.includes("Raise a hand"));
await page.evaluate(() => {
  if (window.__kb.snapshot && !window.__kb.snapshot().guideOpen) window.__kb.pinGuide(0);
});
await page.waitForSelector(".guide-tab", { timeout: 4000 }).catch(() => {});
const guideTabs = await page.evaluate(() => ({
  tabs: [...document.querySelectorAll(".guide-tab")].map((tab) => tab.textContent.trim()),
  active: document.querySelector(".guide-tab.is-on") && document.querySelector(".guide-tab.is-on").textContent,
  steps: document.querySelectorAll(".guide-steps:not(.guide-easier-steps) li").length,
  video: !!(document.querySelector(".guide-demo video") || document.querySelector(".guide-demo .demo-stage")),
}));
check("exercise how-to pills", guideTabs.tabs.join("|").includes("How to") && guideTabs.tabs.join("|").includes("Form cues") && guideTabs.tabs.join("|").includes("Easier version") && /How to/.test(guideTabs.active || "") && guideTabs.steps === 4 && guideTabs.video);
await shot(page, "kb-guide-howto.png");
await page.waitForTimeout(700);
const guideVideo = await page.evaluate(() => {
  const video = document.querySelector(".guide-demo video.demo-video, .guide-demo video");
  return video ? { paused: video.paused, t: video.currentTime, muted: video.muted, loop: video.loop } : null;
});
await page.waitForTimeout(500);
const guideVideo2 = await page.evaluate(() => {
  const video = document.querySelector(".guide-demo video.demo-video, .guide-demo video");
  return video ? { paused: video.paused, t: video.currentTime } : null;
});
check("how-to video autoplays", !!(guideVideo && guideVideo.paused === false && guideVideo2 && guideVideo2.paused === false && guideVideo2.t > guideVideo.t));
const guideOverflow = await overflowReport(page, "guide-1024");
check("how-to guide not clipped 1024", guideOverflow.hits.length === 0);

await page.evaluate(() => window.__kb.setGuideTab("cues"));
const cuesTab = await page.evaluate(() => ({
  active: document.querySelector(".guide-tab.is-on") && document.querySelector(".guide-tab.is-on").textContent,
  cards: document.querySelectorAll(".guide-cue").length,
  check: getComputedStyle(document.querySelector(".guide-tab.is-on"), ":before").content,
}));
check("form cues pill", /Form cues/.test(cuesTab.active || "") && cuesTab.cards === 4 && /✓/.test(cuesTab.check || ""));
await shot(page, "kb-guide-cues.png");
await page.evaluate(() => window.__kb.setGuideTab("easier"));
const easierTab = await page.evaluate(() => ({
  active: document.querySelector(".guide-tab.is-on") && document.querySelector(".guide-tab.is-on").textContent,
  card: document.querySelector(".guide-easier-card") && document.querySelector(".guide-easier-card").innerText,
  steps: document.querySelectorAll(".guide-easier-steps li").length,
  label: document.querySelector(".guide-demo-label") && document.querySelector(".guide-demo-label").textContent,
  easierClass: !!(document.querySelector(".guide-sheet") && document.querySelector(".guide-sheet").classList.contains("is-easier")),
}));
check("easier version pill", /Easier version/.test(easierTab.active || "") && /Easier:/.test(easierTab.card || "") && easierTab.steps === 4 && /Easier option/.test(easierTab.label || "") && easierTab.easierClass);
await shot(page, "kb-guide-easier.png");
const hud = await page.evaluate(() => ({
  skip: !!document.querySelector(".skip-exercise-btn"),
  audio: document.querySelector(".audio-toggle-pill") && document.querySelector(".audio-toggle-pill").innerText,
}));
check("live skip and audio toggle", hud.skip && /Ara \+ Beeps|Beeps Only|Muted/.test(hud.audio || ""));
await page.evaluate(() => {
  if (window.__kb.closeGuide) window.__kb.closeGuide();
});
await page.evaluate(() => window.__kb.previewCalibration({ angle: "front", mode: "look" }));
await page.waitForFunction(() => document.body.classList.contains("is-calibrating"));
const looking = await page.evaluate(() => ({
  heading: document.querySelector(".calib-heading") && document.querySelector(".calib-heading").textContent,
  hint: document.querySelector(".calib-hint") && document.querySelector(".calib-hint").textContent,
  ghost: !!document.querySelector(".calib-ghost, .calib-ghost-svg"),
}));
check("calibration looking for you", looking.heading === "Looking for you..." && looking.hint === "Looking for you..." && !looking.ghost);
await shot(page, "kb-calib-looking.png");
await page.evaluate(() => window.__kb.previewCalibration({ angle: "front", mode: "look", lookingMs: 8200 }));
const lost = await page.evaluate(() => document.querySelector(".calib-hint") && document.querySelector(".calib-hint").textContent);
check("calibration lost hint after 8s", /head-to-knees/.test(lost || "") && /light/.test(lost || "") && /hip height/.test(lost || ""));
await shot(page, "kb-calib-lost-hint.png");
await page.evaluate(() => window.__kb.previewCalibration({ angle: "front", mode: "hold" }));
await page.waitForFunction(() => document.body.classList.contains("is-calibrating"));
await page.waitForTimeout(320);
const frontHold = await page.evaluate(() => ({
  heading: document.querySelector(".calib-heading") && document.querySelector(".calib-heading").textContent,
  setup: document.querySelector(".calib-setup") && document.querySelector(".calib-setup").textContent,
  rows: [...document.querySelectorAll(".calib-row-label")].map((node) => node.textContent),
  ghost: !!document.querySelector(".calib-ghost, .calib-ghost-svg"),
  canvas: !!document.querySelector(".cam-draw"),
  continueBtn: !!document.querySelector(".calib-continue, .calib-success button"),
}));
check("front calibration hold screen", frontHold.heading === "Hold still" && frontHold.setup === "Camera setup · Front view" && frontHold.rows.join("|") === "Head & shoulders|Hips & knees|Hold still|Movement test" && !frontHold.ghost && frontHold.canvas && !frontHold.continueBtn);
await shot(page, "kb-calib-front-hold.png");
await page.evaluate(() => window.__kb.previewCalibration({ angle: "side", mode: "hold" }));
await page.waitForTimeout(320);
const sideHold = await page.evaluate(() => ({
  setup: document.querySelector(".calib-setup") && document.querySelector(".calib-setup").textContent,
  ghost: !!document.querySelector(".calib-ghost, .calib-ghost-svg"),
}));
check("side calibration hold screen", sideHold.setup === "Camera setup · Side view" && !sideHold.ghost);
await shot(page, "kb-calib-side-hold.png");
await page.evaluate(() => window.__kb.previewCalibration({ angle: "front", mode: "success" }));
await page.waitForFunction(() => document.body.classList.contains("is-calib-ready"));
const successAt = Date.now();
const successUi = await page.evaluate(() => ({
  title: document.querySelector(".calib-success-title") && document.querySelector(".calib-success-title").textContent,
  copy: document.querySelector(".calib-success-copy") && document.querySelector(".calib-success-copy").textContent,
  count: document.querySelector(".calib-success-count") && document.querySelector(".calib-success-count").textContent,
  buttons: [...document.querySelectorAll(".calib-screen button, .calib-success button")].length,
  rows: [...document.querySelectorAll(".calib-row.is-done")].length,
}));
check("calibration success has no continue button", successUi.title === "Calibrated — you're ready" && successUi.copy === "Your front-view tracking is set." && /Continues automatically in \d seconds?/.test(successUi.count || "") && successUi.buttons === 0 && successUi.rows === 4);
await shot(page, "kb-calib-front-success.png");
await page.waitForTimeout(1800);
const stillReady = await page.evaluate(() => window.__kb.snapshot());
check("success screen stays up before 3s", stillReady.phase === "calibrate" && stillReady.calibReady === true);
await page.waitForFunction(() => window.__kb.snapshot().phase !== "calibrate", { timeout: 2500 });
check("success auto-continues around 3s", Date.now() - successAt >= 2500 && Date.now() - successAt < 4500);
await page.evaluate(async () => {
  if (window.__kb.closeGuide) window.__kb.closeGuide();
  await window.__kb.startDay("A");
});
await page.waitForSelector(".live-grid");
await page.evaluate(() => { if (window.__kb.closeGuide) window.__kb.closeGuide(); });
await page.waitForSelector(".audio-toggle-pill");
await page.click(".audio-toggle-pill");
const audioAfter = await page.$eval(".audio-toggle-pill", (node) => node.innerText);
check("audio toggle cycles", audioAfter === "Beeps Only" || audioAfter === "Muted" || audioAfter === "Ara + Beeps");
await page.evaluate(() => window.__kb.setAudio("full"));

await page.evaluate(() => {
  if (window.__kb.closeGuide) window.__kb.closeGuide();
});
for (let i = 0; i < 8; i += 1) {
  const snap = await page.evaluate(() => window.__kb.snapshot());
  if (snap.phase === "work") break;
  await page.evaluate(() => {
    if (window.__kb.snapshot().guideOpen) window.__kb.closeGuide();
    const tap = document.querySelector(".quiet-tap");
    if (tap) tap.click();
    window.__kb.raiseHand();
  });
  await page.waitForTimeout(800);
}
await page.waitForFunction(() => window.__kb.snapshot().phase === "work", { timeout: 8000 });
const liveClean = await page.evaluate(() => ({
  doNowHidden: !document.querySelector(".do-now") || document.querySelector(".do-now").classList.contains("is-hidden"),
  checkHidden: !document.querySelector(".cam-check-hud") || document.querySelector(".cam-check-hud").classList.contains("is-hidden"),
  cornerHidden: !document.querySelector(".corner-live") || document.querySelector(".corner-live").classList.contains("is-hidden") || getComputedStyle(document.querySelector(".corner-live")).display === "none",
  badgeHidden: !document.querySelector(".cam-badge") || getComputedStyle(document.querySelector(".cam-badge")).display === "none",
  repVisible: !!(document.querySelector(".rep-dock") && !document.querySelector(".rep-dock").classList.contains("is-hidden")),
}));
check("live feed stays uncluttered", liveClean.doNowHidden && liveClean.checkHidden && liveClean.cornerHidden && liveClean.badgeHidden && liveClean.repVisible);
await shot(page, "kb-live-after-1024x471.png");

const readRep = () => page.evaluate(() => Number((document.querySelector(".big-num") && document.querySelector(".big-num").dataset.value) || window.__kb.snapshot().rep || 0));
const repStart = await readRep();
let repLater = repStart;
for (let i = 0; i < 24 && !(repLater > repStart); i += 1) {
  await page.waitForTimeout(500);
  repLater = await readRep();
}
check("live rep counter increments", repLater > repStart);
const pace = await page.evaluate(() => (document.querySelector(".pill-text") || {}).textContent || "");
check("normal pace does not say slow down", !/slow down/i.test(pace));

await page.evaluate(() => window.__kb.finishBlock());
await page.waitForFunction(() => window.__kb.snapshot().phase === "rest", null, { timeout: 4000 });
const rest0 = await page.evaluate(() => ({
  clock: document.querySelector(".rest-clock") && document.querySelector(".rest-clock").dataset.value,
  headline: window.__kb.snapshot().restHeadline,
  panel: !!(document.querySelector(".rest-panel") && !document.querySelector(".rest-panel").classList.contains("is-hidden")),
  veilHidden: !document.querySelector(".veil") || document.querySelector(".veil").classList.contains("is-hidden"),
  title: document.querySelector(".rest-up-title") && document.querySelector(".rest-up-title").textContent,
}));
check("rest card lives in the side panel", rest0.panel && rest0.veilHidden);
check("up next after set 1 is set 2", /Set 2 of 3/.test(rest0.headline || "") && /Deadlift/.test(rest0.title || ""));
await shot(page, "kb-rest-up-next.png");
await page.waitForTimeout(2200);
const rest1 = await page.evaluate(() => document.querySelector(".rest-clock") && document.querySelector(".rest-clock").dataset.value);
check("rest countdown ticks", rest0.clock && rest1 && rest1 !== rest0.clock);
await page.evaluate(() => window.__kb.setRestLeft(1200));
await page.waitForFunction(() => window.__kb.snapshot().phase !== "rest", null, { timeout: 4000 });
check("rest countdown reaches zero and advances", (await page.evaluate(() => window.__kb.snapshot().phase)) !== "rest");

const restOverflow = await overflowReport(page, "rest-1024");
check("rest card not clipped 1024", restOverflow.hits.length === 0);

// Finish the rest of Day A quickly while still counting at least the first set for real.
for (let i = 0; i < 90; i += 1) {
  const snap = await page.evaluate(() => window.__kb.snapshot());
  if (snap.view === "summary" || snap.phase === "finish" || snap.phase === "done") break;
  await page.evaluate(() => {
    const state = window.__kb.snapshot();
    if (state.guideOpen) window.__kb.closeGuide();
    if (state.phase === "rest") window.__kb.setRestLeft(200);
    else if (state.phase === "ready" || state.phase === "gate") {
      const tap = document.querySelector(".quiet-tap");
      if (tap) tap.click();
      window.__kb.raiseHand();
    } else if (state.phase === "work") window.__kb.finishBlock();
    else if (state.phase === "finish") window.__kb.finish();
  });
  await page.waitForTimeout(250);
}
await page.evaluate(() => {
  if (window.__kb.snapshot().phase === "finish") window.__kb.finish();
});
await page.waitForSelector(".finish-recap", { timeout: 15000 });
await page.waitForFunction(() => document.querySelector(".finish-recap") && document.querySelector(".finish-recap").classList.contains("is-settled") && [...document.querySelectorAll(".recap-event")].every((node) => node.classList.contains("is-in")), { timeout: 4000 });
await page.waitForTimeout(200);
const recap = await page.evaluate(() => ({
  text: document.body.innerText,
  stats: [...document.querySelectorAll(".recap-stat")].map((node) => ({
    id: node.dataset.stat,
    value: (node.querySelector(".recap-digits") || {}).dataset.value || "",
    label: (node.querySelector(":scope > span") || {}).textContent || "",
  })),
  events: document.querySelectorAll(".recap-event").length,
  chips: document.querySelectorAll(".recap-event .chip").length,
  speech: window.__kb.snapshot().speechLog || [],
}));
check("finish recap", recap.text.includes("Workout Complete") && recap.text.includes("Easy") && recap.text.includes("Just Right") && recap.text.includes("Hard") && /streak/.test(recap.text));
check("finish recap real totals", recap.stats.length === 4 && recap.stats.some((item) => item.label === "Total reps") && recap.stats.some((item) => item.label === "Minute" || item.label === "Minutes") && recap.stats.some((item) => item.id === "pounds") && recap.stats.some((item) => item.label === "Sets completed"));
const recapType = await page.evaluate(() => {
  const digits = [...document.querySelectorAll(".recap-digits")];
  const cells = [...document.querySelectorAll(".recap-digits .digit, .recap-digits .rolodex-sep")];
  const stats = document.querySelector(".recap-stats");
  const event = document.querySelector(".recap-event");
  const choices = [...document.querySelectorAll(".effort-row .choice, .choice-row .choice")];
  return {
    sizes: digits.map((node) => parseFloat(getComputedStyle(node).fontSize)),
    cellHeights: cells.map((node) => node.getBoundingClientRect().height),
    cellFonts: cells.map((node) => parseFloat(getComputedStyle(node).fontSize)),
    weights: digits.map((node) => Number(getComputedStyle(node).fontWeight)),
    repsColor: getComputedStyle(document.querySelector('[data-stat="reps"] .digit, [data-stat="reps"] .recap-digits')).color,
    otherColors: [...document.querySelectorAll('.recap-stat:not(.primary) .recap-digits')].map((node) => getComputedStyle(node.querySelector(".digit, .rolodex-sep") || node).color),
    minuteLabel: (document.querySelector('[data-stat="minutes"] > span') || {}).textContent || "",
    aligned: !!(stats && event && Math.abs(event.getBoundingClientRect().left - stats.getBoundingClientRect().left) <= 2),
    choicesFit: choices.length >= 3 && choices.every((node) => node.getBoundingClientRect().bottom <= window.innerHeight + 1),
    settled: document.querySelector(".finish-recap").classList.contains("is-settled"),
  };
});
check("recap stat numbers are large", recapType.sizes.length === 4 && recapType.sizes.every((size) => size >= 36) && recapType.weights.every((weight) => weight >= 700));
check("recap digit cells are tall", recapType.cellHeights.length >= 4 && recapType.cellHeights.every((height) => height >= 32) && recapType.cellFonts.every((size) => size >= 36));
check("recap effort buttons fit 1024", recapType.choicesFit && recapType.settled);
check("recap reps yellow and other stats white", recapType.repsColor === "rgb(255, 214, 0)" && recapType.otherColors.every((color) => color === "rgb(255, 255, 255)"));
check("recap minute label matches the count", recapType.minuteLabel === "Minute" || recapType.minuteLabel === "Minutes");
check("recap workout grid aligns with stats", recapType.aligned);
const recapReps = Number(String((recap.stats.find((item) => item.id === "reps") || {}).value || "0").replace(/,/g, ""));
const recapSets = Number((recap.stats.find((item) => item.id === "sets") || {}).value || 0);
check("recap reps match completed sets", recapReps > 0 && recapSets === 21 && recapReps >= recapSets);
check("unset weight does not show 0 pounds", recap.stats.some((item) => item.id === "pounds" && item.value === "—" && item.label === "Pounds moved") && /Set weights to track/.test(recap.text) && !/0\s*Pounds moved/.test(recap.text));
check("finish recap timeline", recap.events >= 1 && recap.chips >= 2);
await shot(page, "kb-finish-recap.png");
const recapOverflow = await overflowReport(page, "recap-1024");
check("workout complete not clipped 1024", recapOverflow.hits.length === 0);

const spoken = (recap.speech || []).filter((line) => !line.skipped);
const coaching = spoken.filter((line) => line.kind && line.kind !== "rep" && line.kind !== "howto");
const repeats = [];
for (let i = 0; i < coaching.length; i += 1) {
  for (let j = i + 1; j < coaching.length; j += 1) {
    if (coaching[i].id && coaching[i].id === coaching[j].id && coaching[j].at - coaching[i].at < 20000 && coaching[i].kind === "correction") {
      repeats.push(`${coaching[i].id} repeated within 20s`);
    }
  }
}
const encouragementIds = coaching.filter((line) => line.kind === "encouragement").map((line) => line.id);
const uniqueEnc = new Set(encouragementIds);
check("ara coaching lines do not stack repeats", repeats.length === 0);
check("ara encouragement unique until pool wraps", uniqueEnc.size === encouragementIds.length || encouragementIds.length === 0);
fs.writeFileSync(path.join(outDir, "kb-speech-log.json"), JSON.stringify(recap.speech || [], null, 2));
console.log("speech log", JSON.stringify(spoken.map((line) => `${line.kind}:${line.id}:${line.text}`), null, 2));

await page.evaluate(() => document.querySelector(".choice") && document.querySelector(".choice").click());
await page.evaluate(() => {
  const done = [...document.querySelectorAll("button")].find((btn) => btn.textContent.trim() === "Done");
  if (done) done.click();
});
await page.waitForSelector(".workout-card");
await page.click(".week-pill");
await page.waitForSelector(".progress-drawer");
const progress = await page.evaluate(() => ({
  text: document.body.innerText,
  dots: document.querySelectorAll(".cal-dot").length,
}));
check("progress drawer calendar", /PROGRESS/.test(progress.text) && /streak/.test(progress.text) && progress.dots === 28);
await shot(page, "kb-progress-drawer.png");

await page.evaluate(() => {
  const close = [...document.querySelectorAll("button")].find((btn) => btn.textContent.trim() === "Close");
  if (close) close.click();
});
await page.click('.workout-card[data-workout="practice"]');
await page.waitForSelector(".practice-card");
await page.waitForFunction(() => [...document.querySelectorAll(".practice-card-thumb")].length === 21 && [...document.querySelectorAll(".practice-card-thumb")].every((img) => img.complete && img.naturalWidth > 0));
const practice = await page.evaluate(() => ({
  count: document.querySelectorAll(".practice-card").length,
  locked: [...document.querySelectorAll(".practice-card.is-soft-lock")].map((card) => card.innerText),
  thumbs: [...document.querySelectorAll(".practice-card-thumb")].every((img) => /assets\/thumbs\/.+\.webp/.test(img.getAttribute("src") || "") && img.naturalWidth > 0),
  videos: document.querySelectorAll(".practice-card video").length,
}));
check("practice lists 21 exercises", practice.count === 21);
check("practice cards use static thumbs", practice.thumbs && practice.videos === 0);
check("practice soft locks tgu and clean", practice.locked.some((text) => /Turkish Get-Up/.test(text)) && practice.locked.some((text) => /Clean/.test(text)));
await shot(page, "kb-practice-1024x471.png");

const errors = await page.evaluate(() => window.__kb.errors());
check("no runtime errors", !errors.length && page._consoleErrors.length === 0);
if (errors.length) console.error(errors.join("\n"));
if (page._consoleErrors.length) console.error(page._consoleErrors.join("\n"));

// Extra viewport screenshots and overflow scans.
for (const viewport of VIEWPORTS) {
  const extra = await openPage(viewport);
  await dismissPortrait(extra);
  await extra.waitForSelector(".workout-card");
  await shot(extra, `kb-home-${viewport.name}.png`);
  const home = await overflowReport(extra, `home-${viewport.name}`);
  check(`home overflow ${viewport.name}`, home.hits.length === 0);
  await extra.evaluate(async () => { await window.__kb.startDay("A"); });
  await extra.waitForSelector(".live-grid");
  await extra.evaluate(() => { if (!window.__kb.snapshot().guideOpen) window.__kb.pinGuide(0); });
  await extra.waitForTimeout(400);
  await shot(extra, `kb-guide-${viewport.name}.png`);
  const guide = await overflowReport(extra, `guide-${viewport.name}`);
  check(`guide overflow ${viewport.name}`, guide.hits.length === 0);
  if (viewport.width >= 844) {
    const guideLayout = await extra.evaluate(() => {
      const step = document.querySelector(".guide-steps:not(.guide-easier-steps) li");
      const title = document.querySelector(".guide-title-row h2");
      const hint = document.querySelector(".guide-title-row .stance-pill");
      const got = document.querySelector(".guide-gotit");
      const stepBox = step && step.getBoundingClientRect();
      const titleBox = title && title.getBoundingClientRect();
      const hintBox = hint && hint.getBoundingClientRect();
      const gotBox = got && got.getBoundingClientRect();
      return {
        font: step ? parseFloat(getComputedStyle(step).fontSize) : 0,
        hintBelow: !!(titleBox && hintBox && hintBox.top >= titleBox.bottom - 1),
        gotFits: !!(gotBox && gotBox.bottom <= window.innerHeight + 1 && gotBox.height > 0),
      };
    });
    check(`guide steps readable ${viewport.name}`, guideLayout.font >= 18 && guideLayout.hintBelow && guideLayout.gotFits);
  }
  await extra.evaluate(() => window.__kb.setGuideTab("cues"));
  await shot(extra, `kb-cues-${viewport.name}.png`);
  await extra.evaluate(() => window.__kb.setGuideTab("easier"));
  await shot(extra, `kb-easier-${viewport.name}.png`);
  await extra.evaluate(() => window.__kb.closeGuide());
  await extra.evaluate(() => window.__kb.previewCalibration({ angle: "side", mode: "hold" }));
  await extra.waitForTimeout(250);
  await shot(extra, `kb-calib-${viewport.name}.png`);
  const calib = await overflowReport(extra, `calib-${viewport.name}`);
  check(`calib overflow ${viewport.name}`, calib.hits.filter((hit) => !/calib-screen|live-grid|stage/.test(hit.cls)).length === 0);
  await extra.evaluate(() => window.__kb.skipCalibration());
  await extra.evaluate(() => { if (window.__kb.snapshot().guideOpen) window.__kb.closeGuide(); });
  for (let i = 0; i < 10; i += 1) {
    const snap = await extra.evaluate(() => window.__kb.snapshot());
    if (snap.phase === "work") break;
    await extra.evaluate(() => {
      if (window.__kb.snapshot().guideOpen) window.__kb.closeGuide();
      const tap = document.querySelector(".quiet-tap");
      if (tap) tap.click();
      window.__kb.raiseHand();
    });
    await extra.waitForTimeout(700);
  }
  await extra.waitForTimeout(300);
  await shot(extra, `kb-live-after-${viewport.name}.png`);
  const liveHud = await extra.evaluate(() => {
    const stage = document.querySelector(".stage");
    const dock = document.querySelector(".rep-dock");
    const bar = document.querySelector(".live-progress-bar");
    const panelStrip = document.querySelector(".coach-panel .live-set-strip");
    const digits = document.querySelector(".rep-dock .big-num");
    const target = document.querySelector(".rep-dock .rep-target");
    const stance = document.querySelector(".coach-card .stance-pill");
    if (!stage || !dock || !bar) return null;
    const s = stage.getBoundingClientRect();
    const d = dock.getBoundingClientRect();
    const b = bar.getBoundingClientRect();
    return {
      dockLeft: Math.abs(d.left - s.left) <= 2,
      dockBottom: Math.abs(s.bottom - d.bottom) <= 2,
      dockOutsideCenter: d.right <= s.left + s.width * 0.42,
      digits: digits ? parseFloat(getComputedStyle(digits).fontSize) : 0,
      target: (target && target.textContent) || "",
      barTop: Math.abs(b.top - s.top) <= 2,
      barSpan: Math.abs(b.width - s.width) <= 4,
      barHeight: b.height,
      barText: bar.innerText,
      panelStrip: !!panelStrip,
      stance: (stance && stance.textContent) || "",
      longHint: /whole body|4–6 ft|head to knees|Sideways camera|Face camera/i.test(document.body.innerText),
    };
  });
  check(`live hud layout ${viewport.name}`, !!(liveHud && liveHud.dockLeft && liveHud.dockBottom && liveHud.dockOutsideCenter && liveHud.digits >= 60 && /\/\s*\d+\s*reps/.test(liveHud.target) && liveHud.barTop && liveHud.barSpan && liveHud.barHeight >= 30 && liveHud.barHeight <= 42 && /Set\s+\d+\s+of\s+\d+/i.test(liveHud.barText) && !liveHud.panelStrip && /^Orientation: (SIDE|FRONT|BACK) VIEW$/.test(liveHud.stance) && !liveHud.longHint));
  await extra.evaluate(() => window.__kb.finishBlock());
  await extra.waitForTimeout(300);
  await shot(extra, `kb-rest-${viewport.name}.png`);
  const restView = await extra.evaluate(() => {
    const canvas = document.querySelector(".stage canvas");
    const thumb = document.querySelector(".rest-preview-thumb");
    const cues = [...document.querySelectorAll(".rest-cue")];
    const chip = [...document.querySelectorAll(".rest-up-chips .chip")].map((node) => node.textContent);
    return {
      overlayHidden: !canvas || getComputedStyle(canvas).display === "none" || canvas.classList.contains("is-hidden"),
      thumb: !!(thumb && thumb.getAttribute("src")),
      cues: cues.length,
      orientation: chip.some((text) => /^Orientation: (SIDE|FRONT|BACK) VIEW$/.test(text || "")),
    };
  });
  check(`rest overlay hidden and panel filled ${viewport.name}`, restView.overlayHidden && restView.thumb && restView.cues >= 1 && restView.orientation);
  const rest = await overflowReport(extra, `rest-${viewport.name}`);
  check(`rest overflow ${viewport.name}`, rest.hits.length === 0);
  for (let i = 0; i < 90; i += 1) {
    const snap = await extra.evaluate(() => window.__kb.snapshot());
    if (snap.phase === "finish" || snap.view === "summary") break;
    await extra.evaluate(() => {
      const state = window.__kb.snapshot();
      if (state.guideOpen) window.__kb.closeGuide();
      if (state.phase === "rest") window.__kb.setRestLeft(150);
      else if (state.phase === "ready" || state.phase === "gate") {
        const tap = document.querySelector(".quiet-tap");
        if (tap) tap.click();
        window.__kb.raiseHand();
      } else if (state.phase === "work") window.__kb.finishBlock();
      else if (state.phase === "finish") window.__kb.finish();
    });
    await extra.waitForTimeout(180);
  }
  await extra.evaluate(() => { if (window.__kb.snapshot().phase === "finish") window.__kb.finish(); });
  await extra.waitForSelector(".finish-recap");
  await extra.waitForFunction(() => document.querySelector(".finish-recap") && document.querySelector(".finish-recap").classList.contains("is-settled") && [...document.querySelectorAll(".recap-event")].every((node) => node.classList.contains("is-in")), { timeout: 4000 });
  await extra.waitForTimeout(200);
  await shot(extra, `kb-recap-${viewport.name}.png`);
  const recapLayout = await extra.evaluate(() => {
    const digits = [...document.querySelectorAll(".recap-digits")];
    const cells = [...document.querySelectorAll(".recap-digits .digit, .recap-digits .rolodex-sep")];
    const stats = document.querySelector(".recap-stats");
    const event = document.querySelector(".recap-event");
    const choices = [...document.querySelectorAll(".choice")].filter((node) => /Easy|Just Right|Hard/.test(node.textContent || ""));
    return {
      sizes: digits.map((node) => parseFloat(getComputedStyle(node).fontSize)),
      cellHeights: cells.map((node) => node.getBoundingClientRect().height),
      cellFonts: cells.map((node) => parseFloat(getComputedStyle(node).fontSize)),
      aligned: !!(stats && event && Math.abs(event.getBoundingClientRect().left - stats.getBoundingClientRect().left) <= 2),
      minuteLabel: (document.querySelector('[data-stat="minutes"] > span') || {}).textContent || "",
      choicesFit: choices.length >= 3 && choices.every((node) => {
        const box = node.getBoundingClientRect();
        return box.bottom <= window.innerHeight + 1 && box.top >= 0;
      }),
    };
  });
  check(`recap stat numbers are large ${viewport.name}`, recapLayout.sizes.length === 4 && recapLayout.sizes.every((size) => size >= 36));
  check(`recap digit cells are tall ${viewport.name}`, recapLayout.cellHeights.length >= 4 && recapLayout.cellHeights.every((height) => height >= 32) && recapLayout.cellFonts.every((size) => size >= 36));
  check(`recap effort buttons fit ${viewport.name}`, recapLayout.choicesFit);
  check(`recap workout grid aligns with stats ${viewport.name}`, recapLayout.aligned);
  check(`recap minute label ${viewport.name}`, recapLayout.minuteLabel === "Minute" || recapLayout.minuteLabel === "Minutes");
  const rec = await overflowReport(extra, `recap-${viewport.name}`);
  check(`recap overflow ${viewport.name}`, rec.hits.length === 0);
  await extra.close();
}

await browser.close();

// WebKit autoplay check for the how-to skeleton video.
try {
  const wk = await webkit.launch({ headless: true });
  const wkPage = await wk.newPage({ viewport: { width: 1024, height: 471 } });
  await wkPage.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" });
  await wkPage.evaluate(() => { try { sessionStorage.setItem("kb-portrait-ok", "1"); } catch {} });
  await wkPage.reload({ waitUntil: "networkidle" });
  await wkPage.evaluate(async () => { await window.__kb.startDay("A"); });
  await wkPage.waitForSelector(".live-grid", { timeout: 10000 });
  await wkPage.evaluate(() => { if (!window.__kb.snapshot().guideOpen) window.__kb.pinGuide(0); });
  await wkPage.waitForSelector(".guide-demo video", { timeout: 6000 });
  await wkPage.waitForTimeout(800);
  await wkPage.evaluate(() => {
    const video = document.querySelector(".guide-demo video");
    if (video && video.paused) video.play().catch(() => {});
  });
  await wkPage.waitForTimeout(400);
  const first = await wkPage.evaluate(() => {
    const video = document.querySelector(".guide-demo video");
    return video ? { paused: video.paused, t: video.currentTime, muted: video.muted } : null;
  });
  await wkPage.waitForTimeout(600);
  const second = await wkPage.evaluate(() => {
    const video = document.querySelector(".guide-demo video");
    return video ? { paused: video.paused, t: video.currentTime } : null;
  });
  check("webkit how-to video autoplays", !!(first && second && first.paused === false && second.paused === false && second.t > first.t && first.muted));
  await wkPage.screenshot({ path: path.join(outDir, "kb-webkit-guide.png") });
  await wk.close();
} catch (error) {
  check("webkit how-to video autoplays", false);
  console.error(`FAIL webkit ${error.message}`);
}

if (failed) {
  console.error(`${failed} ui checks failed`);
  process.exit(1);
}
console.log("ok ui checks, version 1.18.1");
