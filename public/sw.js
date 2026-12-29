const CACHE_NAME = "eplus-pwa-v2";
const MAX_ENTRIES = 450;

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("eplus-") && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

async function trimCache(cache) {
  const keys = await cache.keys();
  if (keys.length > MAX_ENTRIES) {
    const excess = keys.slice(0, keys.length - MAX_ENTRIES);
    await Promise.all(excess.map((req) => cache.delete(req)));
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isCacheableAsset =
    url.pathname.startsWith("/api/product-image/") ||
    url.pathname === "/logo.jpg" ||
    url.pathname === "/icon-192.jpg" ||
    url.pathname === "/icon-512.jpg" ||
    url.pathname.startsWith("/images/");

  if (!isCacheableAsset) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(req);
      if (cached) return cached;

      const response = await fetch(req);
      if (response.ok) {
        cache.put(req, response.clone()).then(() => trimCache(cache));
      }
      return response;
    })
  );
});
