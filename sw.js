// Keeps a copy of the whole site, so it can be installed, and opens and works with no connection.
//
// Everything tries the network first, so a new release shows up as soon as you're online, but a slow connection
// only gets a few seconds before the saved copy is used instead. The font has its version in its name and never
// changes, so it comes straight from the saved copy.

const CACHE_NAME = "toki-pona-v1";
const PATIENCE_MS = 3000;
// A page's modules load one after another, so waiting PATIENCE_MS for each would add up. Once the network has been
// too slow, the saved copies are used straight away for this long (still fetching, to update them for next time).
const SLOW_FOR_MS = 60_000;
let slowUntil = 0;

// Everything the site loads from here, its pages by the addresses the links use. The tests check nothing is missing.
const APP_SHELL = [
  "./",
  "./cards",
  "./dictionary",
  "./learn",
  "./write",
  "./manifest.webmanifest",
  "./favicon.svg",
  "./icons/apple-touch-icon.png",
  "./icons/favicon-32.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/maskable-512.png",
  "./icons/toki-pona.svg",
  "./css/style.css",
  "./fonts/nasin-nanpa-4.0.2.woff2",
  "./js/data/course.js",
  "./js/pages/cards.js",
  "./js/pages/chapter.js",
  "./js/pages/dictionary.js",
  "./js/pages/home.js",
  "./js/pages/write.js",
  "./js/site.js",
  "./js/sitelen-pona.js",
];

const KLODS = "https://unpkg.com/klods-css@2/dist/klods.min.css";

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll([...APP_SHELL, KLODS])));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // Other sites on the same domain keep caches too: only this one's old ones go.
      const old = (await caches.keys()).filter((key) => key.startsWith("toki-pona-") && key !== CACHE_NAME);
      await Promise.all(old.map((key) => caches.delete(key)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  // The page asks for klods without CORS, which would hide whether it worked: ask by address instead.
  if (request.url === KLODS) event.respondWith(networkFirst(KLODS, KLODS));
  else if (request.url.startsWith(self.registration.scope)) {
    // learn?chapter=9 is the same page as learn: one copy does for every chapter.
    const url = new URL(request.url);
    const key = url.origin + url.pathname;
    event.respondWith(key.endsWith(".woff2") ? savedFirst(request, key) : networkFirst(request, key));
  }
});

/** Fetch it, and keep it under key. */
async function fetchAndKeep(request, key) {
  const response = await fetch(request);
  if (response.ok) {
    const copy = response.clone();
    const cache = await caches.open(CACHE_NAME);
    cache.put(key, copy).catch(() => {});
  }
  return response;
}

/** The saved copy if there is one, else fetch it and keep it. */
async function savedFirst(request, key) {
  const cache = await caches.open(CACHE_NAME);
  return (await cache.match(key)) ?? fetchAndKeep(request, key);
}

/**
 * Fetch it and keep it, but fall back to the saved copy when the network fails or takes longer than PATIENCE_MS
 * (the fetch carries on, to update the copy).
 */
async function networkFirst(request, key) {
  const started = Date.now();
  const fresh = fetchAndKeep(request, key).then((response) => {
    if (Date.now() - started < PATIENCE_MS) slowUntil = 0; // quick again
    return response;
  });
  const late = new Promise((resolve) => setTimeout(resolve, started < slowUntil ? 0 : PATIENCE_MS));
  const first = await Promise.race([fresh.catch(() => null), late]);
  if (first) return first;
  slowUntil = Date.now() + SLOW_FOR_MS;
  const cache = await caches.open(CACHE_NAME);
  return (await cache.match(key)) ?? fresh;
}
