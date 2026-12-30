/* KB Coach service worker. Cache name kb-coach-v46. App version v1.18.0. Demo MP4s load at runtime so install stays fast. */
const CACHE = "kb-coach-v46";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/styles.css",
  "./js/main.js",
  "./js/engine.js",
  "./js/demo-anatomy.js",
  "./js/demo-stage.js",
  "./js/program.js",
  "./js/audio.js",
  "./js/pose.js",
  "./js/skeleton.js",
  "./js/overlay.js",
  "./js/sync.js",
  "./js/storage.js",
  "./js/workout-progress.js",
  "./js/rolodex.js",
  "./vendor/three.module.js",
  "./vendor/three.core.js",
  "./vendor/addons/loaders/GLTFLoader.js",
  "./vendor/addons/utils/BufferGeometryUtils.js",
  "./vendor/addons/utils/SkeletonUtils.js",
  "./assets/models/ivory-skeleton.glb",
  "./assets/audio/manifest.json",
  "./assets/audio/silent.wav",
  "./assets/data/motion-curves.json",
  "./assets/skeleton-lockout.jpg",
  "./assets/thumbs/deadlift.webp",
  "./assets/thumbs/squat.webp",
  "./assets/thumbs/row.webp",
  "./assets/thumbs/overheadPress.webp",
  "./assets/thumbs/march.webp",
  "./assets/thumbs/halo.webp",
  "./assets/thumbs/plank.webp",
  "./assets/thumbs/twoHandRow.webp",
  "./assets/thumbs/pushup.webp",
  "./assets/thumbs/hornCurl.webp",
  "./assets/thumbs/thruster.webp",
  "./assets/thumbs/trident.webp",
  "./assets/thumbs/russianTwist.webp",
  "./assets/thumbs/woodchop.webp",
  "./assets/thumbs/handToHandCurl.webp",
  "./assets/thumbs/kickback.webp",
  "./assets/thumbs/curlPullover.webp",
  "./assets/thumbs/gobletReverseLunge.webp",
  "./assets/thumbs/floorPress.webp",
  "./assets/thumbs/cleanAndPress.webp",
  "./assets/thumbs/turkishGetUp.webp",
  "./assets/demos/deadlift-1.webp",
  "./assets/demos/deadlift-a.webp",
  "./assets/demos/deadlift-mid.webp",
  "./assets/demos/deadlift-b.webp",
  "./assets/demos/deadlift-2.webp",
  "./assets/demos/squat-1.webp",
  "./assets/demos/squat-mid.webp",
  "./assets/demos/squat-b.webp",
  "./assets/demos/squat-2.webp",
  "./assets/demos/row-1.webp",
  "./assets/demos/row-mid.webp",
  "./assets/demos/row-b.webp",
  "./assets/demos/row-2.webp",
  "./assets/demos/march-1.webp",
  "./assets/demos/march-a.webp",
  "./assets/demos/march-2.webp",
  "./assets/demos/march-b.webp",
  "./assets/demos/march-mid.webp",
  "./assets/demos/halo-1.webp",
  "./assets/demos/halo-mid.webp",
  "./assets/demos/halo-2.webp",
  "./assets/demos/halo-b.webp",
  "./assets/demos/plank-1.webp",
  "./assets/demos/plank-a.webp",
  "./assets/demos/plank-mid.webp",
  "./assets/demos/plank-2.webp",
  "./assets/demos/warmup-1.webp",
  "./assets/demos/warmup-2.webp",
  "./assets/demos/warmup-3.webp",
  "./assets/demos/warmup-4.webp",
  "./favicon.ico",
  "./assets/favicon.ico",
  "./assets/favicon-32.png",
  "./assets/favicon-64.png",
  "./assets/apple-touch-icon.png",
  "./assets/icon-180.png",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/icon-192-maskable.png",
  "./assets/icon-512-maskable.png",
  "./assets/fonts/outfit-latin.woff2",
  "./assets/keep-awake.mp4",
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      const manifestResponse = await fetch("./assets/audio/manifest.json");
      if (!manifestResponse.ok) throw new Error("Missing audio manifest");
      const manifest = await manifestResponse.clone().json();
      const clips = [];
      for (const items of Object.values(manifest.categories || {})) {
        for (const item of items || []) {
          if (item && item.file) clips.push(`./assets/audio/${item.file}`);
        }
      }
      await cache.put("./assets/audio/manifest.json", manifestResponse);
      await Promise.all([...ASSETS.filter((url) => url !== "./assets/audio/manifest.json"), ...clips].map(async (url) => {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`Missing ${url}`);
        await cache.put(url, response);
      }));
    }),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()),
  );
});

function isNavigation(request, url) {
  return request.mode === "navigate" || url.pathname.endsWith("/") || url.pathname.endsWith("/index.html") || url.pathname.endsWith("index.html");
}

function isNetworkFirst(url) {
  return url.pathname.endsWith(".html")
    || url.pathname.includes("/js/")
    || url.pathname.includes("/css/")
    || url.pathname.endsWith(".js")
    || url.pathname.endsWith(".css")
    || url.pathname.endsWith("manifest.json");
}

function isAudio(url) {
  return url.pathname.endsWith(".mp3");
}

function isVideo(request, url) {
  return request.destination === "video" || url.pathname.endsWith(".mp4");
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (request.mode === "navigate") {
      const fallback = await cache.match("./index.html");
      if (fallback) return fallback;
    }
    throw new Error("offline");
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request) || await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;
  const response = await fetch(request);
  // Cache full 200 bodies only. A 206 slice would poison later Range requests.
  if (response && response.status === 200) cache.put(request, response.clone());
  return response;
}

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  // Leave MediaPipe WASM, the pose model, and other CDNs on the network path.
  // Intercepting those cross-origin requests can stall iOS Safari camera startup.
  if (url.origin !== self.location.origin || event.request.method !== "GET") return;
  if (url.hostname === "cdn.jsdelivr.net" || url.hostname === "storage.googleapis.com") return;
  if (isAudio(url)) {
    event.respondWith(cacheFirst(event.request));
    return;
  }
  // iOS Safari needs the origin server's Range replies (206 + Content-Range).
  // cacheFirst would answer a Range request with a cached full 200 body, and
  // Safari then leaves the how-to <video> on its poster still.
  if (isVideo(event.request, url)) return;
  if (isNavigation(event.request, url) || isNetworkFirst(url)) {
    event.respondWith(networkFirst(event.request));
    return;
  }
  event.respondWith(cacheFirst(event.request));
});
