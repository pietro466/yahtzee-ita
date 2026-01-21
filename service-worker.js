const CACHE_NAME = "yahtzee-ita-v1";
const ASSETS = ["./","./index.html","./styles.css","./main.js","./Game.js","./Player.js","./Dice.js","./ScoreCalculator.js","./AIPlayer.js","./manifest.json"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.map(key => (key !== CACHE_NAME ? caches.delete(key) : null)))));
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(resp => {
        const respClone = resp.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, respClone));
        return resp;
      }).catch(() => cached);
    })
  );
});