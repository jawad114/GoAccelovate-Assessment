/*
 * Service worker for the public directory.
 *
 * - The offline page and icons are cached when the worker installs.
 * - Static build assets, icons, images and uploaded pictures are cache-first: their URLs
 *   change whenever their content does, so a cached copy is never stale.
 * - Public pages are network-first; if the network fails the offline page is shown.
 * - Admin pages, API routes and anything that is not a GET pass straight through and are
 *   never cached, so signed-in admin data never ends up in the cache.
 */
const version = "v1";
const shellCache = `shell-${version}`;
const assetCache = `assets-${version}`;
const offlineUrl = "/offline";
const shellUrls = [
  offlineUrl,
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/manifest.webmanifest",
];
const maxAssetEntries = 200;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(shellCache).then((cache) => cache.addAll(shellUrls)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== shellCache && key !== assetCache)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

const isPrivate = (url) =>
  url.pathname.startsWith("/admin") ||
  (url.pathname.startsWith("/api/") && !url.pathname.startsWith("/api/uploads/"));

const isStaticAsset = (url) =>
  url.pathname.startsWith("/_next/static/") ||
  url.pathname.startsWith("/icons/") ||
  url.pathname.startsWith("/images/") ||
  url.pathname.startsWith("/api/uploads/");

const trimCache = async (name) => {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  await Promise.all(
    keys.slice(0, Math.max(0, keys.length - maxAssetEntries)).map((key) => cache.delete(key)),
  );
};

const cacheFirst = async (request) => {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok && response.type === "basic") {
    const cache = await caches.open(assetCache);
    await cache.put(request, response.clone());
    void trimCache(assetCache);
  }
  return response;
};

const networkFirstPage = async (request) => {
  try {
    return await fetch(request);
  } catch {
    return (await caches.match(offlineUrl)) || Response.error();
  }
};

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || isPrivate(url)) return;

  if (isStaticAsset(url)) {
    event.respondWith(cacheFirst(request));
  } else if (request.mode === "navigate") {
    event.respondWith(networkFirstPage(request));
  }
});
