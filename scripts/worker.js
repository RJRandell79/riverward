// Only serve a cached document alongside the JS and CSS it was built with.
// The two entry URLs share the same HTML, including offline gallery queries.
const entry = new URL("./index.html", self.registration.scope).href;
const shell = files.filter((path) => path.startsWith("assets/"));
const matchesBuild = (html) =>
  shell.every((path) => html.includes("./" + path));
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      const response = await fetch(new Request(entry, { cache: "reload" }));
      const html = await response.clone().text();
      if (!response.ok || !matchesBuild(html))
        throw Error("Riverward page and assets belong to different builds");
      await cache.addAll(
        files.map((path) => new Request(path, { cache: "reload" })),
      );
      await cache.put(entry, response);
    })(),
  );
});
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("riverward-") && key !== cacheName)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (
    request.method !== "GET" ||
    !request.url.startsWith(self.registration.scope)
  )
    return;
  const path = request.url.split("?")[0];
  const isEntry = path === self.registration.scope || path === entry;
  event.respondWith(
    (async () => {
      try {
        const cache = await caches.open(cacheName);
        const hit = await cache.match(isEntry ? entry : request, {
          ignoreSearch: true,
          // Vite varies by Origin. Only the hashed, same-origin JS and CSS
          // have invariant bytes across preload and module request headers.
          ignoreVary: shell.some((file) => new URL(file, entry).href === path),
        });
        if (hit) {
          if (!isEntry) return hit;
          const [keys, html] = await Promise.all([
            cache.keys(),
            hit.clone().text(),
          ]);
          if (
            matchesBuild(html) &&
            shell.every((file) =>
              keys.some((key) => key.url === new URL(file, entry).href),
            )
          )
            return hit;
        }
      } catch {
        // Safari can deny Cache Storage even when the network is available.
      }
      return isEntry ? fetch(request, { cache: "reload" }) : fetch(request);
    })(),
  );
});
