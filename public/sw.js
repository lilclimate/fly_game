// Cache only the local production app. Flight geometry is generated on device.
const cacheName = "skyward-1";
self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      const page = await fetch("./");
      const text = await page.clone().text();
      const assets = [
        ...text.matchAll(/(?:href|src)="(\.\/assets\/[^"]+)"/g),
      ].map((m) => m[1]);
      await cache.addAll(["./sky.png", "./map.png", ...assets]);
      await cache.put("./", page);
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || !req.url.startsWith(self.registration.scope))
    return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      try {
        const res = await fetch(req);
        if (res.ok)
          await cache.put(req.mode === "navigate" ? "./" : req, res.clone());
        return res;
      } catch {
        return (
          (await cache.match(req.mode === "navigate" ? "./" : req, {
            ignoreVary: true,
          })) || Response.error()
        );
      }
    })(),
  );
});
