import fs from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer-core";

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

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: "new",
  args: ["--no-sandbox", "--disable-gpu", "--autoplay-policy=no-user-gesture-required"],
});

async function openPage(viewport) {
  const page = await browser.newPage();
  await page.setViewport(viewport);
  page.on("pageerror", (error) => {
    failed += 1;
    console.error(`FAIL pageerror ${error.message}`);
  });
  await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle0" });
  await page.waitForSelector("#app");
  return page;
}

const portrait = await openPage({ width: 390, height: 844, isMobile: true, hasTouch: true });
await portrait.waitForSelector(".rotate-overlay.is-on", { timeout: 5000 });
const portraitText = await portrait.$eval(".rotate-overlay", (node) => node.innerText);
check("portrait rotate branding", portraitText.includes("KB Coach") && portraitText.includes("Rotate Your Phone") && portraitText.includes("Turn to landscape to train."));
await portrait.screenshot({ path: path.join(outDir, "kb-portrait-rotate.png") });
await portrait.close();

const page = await openPage({ width: 932, height: 430, isMobile: true, hasTouch: true });
await page.evaluate(() => {
  try { sessionStorage.setItem("kb-portrait-ok", "1"); } catch { /* ignore */ }
});
await page.reload({ waitUntil: "networkidle0" });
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
await page.screenshot({ path: path.join(outDir, "kb-landscape-picker.png") });

await page.click('.workout-card[data-workout="foundation"]');
await page.waitForSelector(".start-workout-btn");
const preview = await page.evaluate(() => document.body.innerText);
check("session preview", preview.includes("START WORKOUT") && preview.includes("Day A") && preview.includes("Day B") && preview.includes("Day C") && /Camera/.test(preview));
const previewPoster = await page.evaluate(() => {
  const video = document.querySelector(".preview-hero-video");
  return video ? (video.getAttribute("poster") || "") : "";
});
check("session preview video poster", /assets\/thumbs\/.+\.webp/.test(previewPoster));
await page.screenshot({ path: path.join(outDir, "kb-session-preview.png") });

await page.click(".start-workout-btn");
await page.waitForSelector(".live-grid", { timeout: 8000 });
await page.waitForFunction(() => window.__kb && typeof window.__kb.startDay === "function");
await new Promise((resolve) => setTimeout(resolve, 400));
await page.evaluate(async () => {
  await window.__kb.startDay("B");
});
await page.waitForSelector(".skip-exercise-btn");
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
await page.screenshot({ path: path.join(outDir, "kb-guide-howto.png") });
await page.evaluate(() => window.__kb.setGuideTab("cues"));
const cuesTab = await page.evaluate(() => ({
  active: document.querySelector(".guide-tab.is-on") && document.querySelector(".guide-tab.is-on").textContent,
  cards: document.querySelectorAll(".guide-cue").length,
  check: getComputedStyle(document.querySelector(".guide-tab.is-on"), ":before").content,
}));
check("form cues pill", /Form cues/.test(cuesTab.active || "") && cuesTab.cards === 4 && /✓/.test(cuesTab.check || ""));
await page.screenshot({ path: path.join(outDir, "kb-guide-cues.png") });
await page.evaluate(() => window.__kb.setGuideTab("easier"));
const easierTab = await page.evaluate(() => ({
  active: document.querySelector(".guide-tab.is-on") && document.querySelector(".guide-tab.is-on").textContent,
  card: document.querySelector(".guide-easier-card") && document.querySelector(".guide-easier-card").innerText,
  steps: document.querySelectorAll(".guide-easier-steps li").length,
  label: document.querySelector(".guide-demo-label") && document.querySelector(".guide-demo-label").textContent,
  easierClass: !!(document.querySelector(".guide-sheet") && document.querySelector(".guide-sheet").classList.contains("is-easier")),
}));
check("easier version pill", /Easier version/.test(easierTab.active || "") && /Easier:/.test(easierTab.card || "") && easierTab.steps === 4 && /Easier option/.test(easierTab.label || "") && easierTab.easierClass);
await page.screenshot({ path: path.join(outDir, "kb-guide-easier.png") });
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
await page.screenshot({ path: path.join(outDir, "kb-calib-looking.png") });
await page.evaluate(() => window.__kb.previewCalibration({ angle: "front", mode: "look", lookingMs: 8200 }));
const lost = await page.evaluate(() => document.querySelector(".calib-hint") && document.querySelector(".calib-hint").textContent);
check("calibration lost hint after 8s", /head-to-knees/.test(lost || "") && /light/.test(lost || "") && /hip height/.test(lost || ""));
await page.screenshot({ path: path.join(outDir, "kb-calib-lost-hint.png") });
await page.evaluate(() => window.__kb.previewCalibration({ angle: "front", mode: "hold" }));
await page.waitForFunction(() => document.body.classList.contains("is-calibrating"));
await new Promise((resolve) => setTimeout(resolve, 320));
const frontHold = await page.evaluate(() => ({
  heading: document.querySelector(".calib-heading") && document.querySelector(".calib-heading").textContent,
  setup: document.querySelector(".calib-setup") && document.querySelector(".calib-setup").textContent,
  rows: [...document.querySelectorAll(".calib-row-label")].map((node) => node.textContent),
  ghost: !!document.querySelector(".calib-ghost, .calib-ghost-svg"),
  canvas: !!document.querySelector(".cam-draw"),
  continueBtn: !!document.querySelector(".calib-continue, .calib-success button"),
}));
check("front calibration hold screen", frontHold.heading === "Hold still" && frontHold.setup === "Camera setup · Front view" && frontHold.rows.join("|") === "Head & shoulders|Hips & knees|Hold still|Movement test" && !frontHold.ghost && frontHold.canvas && !frontHold.continueBtn);
await page.screenshot({ path: path.join(outDir, "kb-calib-front-hold.png") });
await page.evaluate(() => window.__kb.previewCalibration({ angle: "side", mode: "hold" }));
await new Promise((resolve) => setTimeout(resolve, 320));
const sideHold = await page.evaluate(() => ({
  setup: document.querySelector(".calib-setup") && document.querySelector(".calib-setup").textContent,
  ghost: !!document.querySelector(".calib-ghost, .calib-ghost-svg"),
}));
check("side calibration hold screen", sideHold.setup === "Camera setup · Side view" && !sideHold.ghost);
await page.screenshot({ path: path.join(outDir, "kb-calib-side-hold.png") });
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
await page.screenshot({ path: path.join(outDir, "kb-calib-front-success.png") });
await new Promise((resolve) => setTimeout(resolve, 1800));
const stillReady = await page.evaluate(() => window.__kb.snapshot());
check("success screen stays up before 3s", stillReady.phase === "calibrate" && stillReady.calibReady === true);
await page.waitForFunction(() => window.__kb.snapshot().phase !== "calibrate", { timeout: 2500 });
check("success auto-continues around 3s", Date.now() - successAt >= 2500 && Date.now() - successAt < 4500);
await page.waitForSelector(".audio-toggle-pill");
await page.click(".audio-toggle-pill");
const audioAfter = await page.$eval(".audio-toggle-pill", (node) => node.innerText);
check("audio toggle cycles", audioAfter === "Beeps Only" || audioAfter === "Muted" || audioAfter === "Ara + Beeps");

await page.evaluate(() => {
  if (window.__kb.closeGuide) window.__kb.closeGuide();
  window.__kb.setRestLeft(20000);
});
await page.waitForSelector(".veil.is-rest", { timeout: 4000 }).catch(() => {});
const restState = await page.evaluate(() => ({
  text: document.body.innerText,
  restHidden: document.querySelector(".rest-up-next") && document.querySelector(".rest-up-next").classList.contains("is-hidden"),
  veilRest: !!document.querySelector(".veil.is-rest"),
  title: document.querySelector(".rest-up-title") && document.querySelector(".rest-up-title").textContent,
  poster: document.querySelector(".rest-up-video") && document.querySelector(".rest-up-video").getAttribute("poster"),
}));
check("rest up next preview", /Up Next/.test(restState.text) && /rest/i.test(restState.text) && restState.veilRest && restState.restHidden === false);
check("rest up next poster", /assets\/thumbs\/.+\.webp/.test(restState.poster || ""));
const restRoll = await page.evaluate(() => ({
  clock: document.querySelector(".rest-clock") && document.querySelector(".rest-clock").dataset.value,
  digits: document.querySelectorAll(".rest-clock .digit").length,
  flip: !!document.querySelector(".rest-flip-card"),
  hinges: document.querySelectorAll(".rest-flip-hinge").length,
}));
check("rest timer rolodex", /^\d:\d\d$/.test(restRoll.clock || "") && restRoll.digits >= 3 && restRoll.flip && restRoll.hinges === 2);
await page.screenshot({ path: path.join(outDir, "kb-rest-up-next.png") });

const rolodexCatchUp = await page.evaluate(async () => {
  const { createRolodex } = await import("/js/rolodex.js");
  const host = document.createElement("div");
  document.body.append(host);
  const roller = createRolodex(host, { value: "7" });
  roller.setValue("8");
  roller.setValue("9");
  const latest = roller.setValue("10") || roller.getValue();
  await new Promise((resolve) => setTimeout(resolve, 560));
  const value = host.dataset.value;
  const digits = host.querySelectorAll(".digit").length;
  roller.destroy();
  host.remove();
  return { latest, value, digits, liveDigits: document.querySelectorAll(".big-num .digit").length };
});
check("rep rolodex catch-up", rolodexCatchUp.latest === "10" && rolodexCatchUp.value === "10" && rolodexCatchUp.digits >= 2 && rolodexCatchUp.liveDigits >= 1);

await page.evaluate(() => window.__kb.finish());
await page.waitForSelector(".finish-recap", { timeout: 5000 });
await page.waitForFunction(() => document.querySelector(".finish-recap") && document.querySelector(".finish-recap").classList.contains("is-settled") && [...document.querySelectorAll(".recap-event")].every((node) => node.classList.contains("is-in")), { timeout: 4000 });
const recap = await page.evaluate(() => ({
  text: document.body.innerText,
  stats: [...document.querySelectorAll(".recap-stat")].map((node) => ({
    id: node.dataset.stat,
    value: (node.querySelector(".recap-digits") || {}).dataset.value || "",
    label: (node.querySelector(":scope > span") || {}).textContent || "",
  })),
  events: document.querySelectorAll(".recap-event").length,
  chips: document.querySelectorAll(".recap-event .chip").length,
}));
check("finish recap", recap.text.includes("Workout Complete") && recap.text.includes("Easy") && recap.text.includes("Just Right") && recap.text.includes("Hard") && /streak/.test(recap.text));
check("finish recap real totals", recap.stats.length === 4 && recap.stats.some((item) => item.label === "Total reps") && recap.stats.some((item) => item.label === "Minutes") && recap.stats.some((item) => item.label === "Pounds moved") && recap.stats.some((item) => item.label === "Sets completed") && recap.stats.every((item) => /^\d[\d,]*$/.test(item.value)));
check("finish recap timeline", recap.events >= 1 && recap.chips >= 2);
await page.screenshot({ path: path.join(outDir, "kb-finish-recap.png") });
await page.click(".choice");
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
await page.screenshot({ path: path.join(outDir, "kb-progress-drawer.png") });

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

const errors = await page.evaluate(() => window.__kb.errors());
check("no runtime errors", !errors.length);
if (errors.length) console.error(errors.join("\n"));

await browser.close();
if (failed) {
  console.error(`${failed} ui checks failed`);
  process.exit(1);
}
console.log("ok ui checks, version 1.18.0");
