/* KB Coach service worker. Cache name kb-coach-v2. App version v1.1.0. */
const CACHE = "kb-coach-v2";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/styles.css",
  "./js/main.js",
  "./js/engine.js",
  "./js/program.js",
  "./js/audio.js",
  "./js/pose.js",
  "./js/sync.js",
  "./js/storage.js",
  "./assets/audio/manifest.json",
  "./assets/data/motion-curves.json",
  "./assets/skeleton-swing.jpg",
  "./assets/skeleton-lockout.jpg",
  "./assets/favicon.svg",
  "./assets/icon-180.png",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/fonts/outfit-latin.woff2",
  "./assets/keep-awake.mp4",
];

self.addEventListener("install", (event) => {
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
      await self.skipWaiting();
    }),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response.ok && /\.(css|js|json|svg|png|jpe?g|woff2|html|ico|mp4|mp3)$/.test(url.pathname)) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return response;
      }).catch(() => caches.match("./index.html"));
    }),
  );
});
