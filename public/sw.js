// Viva Leitura — Service Worker (modo leitura offline)
// Estratégia:
//  - Navegações HTML: NetworkFirst (com fallback para última página cacheada / offline.html)
//  - Assets estáticos (JS/CSS/fontes/imagens): StaleWhileRevalidate
//  - API da Bíblia (bible-api.com): CacheFirst (capítulos visitados ficam offline)
//  - Demais GETs same-origin: StaleWhileRevalidate
// Não cacheia: POST/PUT/PATCH/DELETE, requisições autenticadas do Supabase REST,
// rotas /api/, /auth/.

const VERSION = "v4";
const HTML_CACHE = `vl-html-${VERSION}`;
const ASSET_CACHE = `vl-assets-${VERSION}`;
const IMG_CACHE = `vl-img-${VERSION}`;
const BIBLE_CACHE = `vl-bible-${VERSION}`;
const RUNTIME_CACHE = `vl-runtime-${VERSION}`;

const ALLOWED_CACHES = new Set([
  HTML_CACHE,
  ASSET_CACHE,
  IMG_CACHE,
  BIBLE_CACHE,
  RUNTIME_CACHE,
]);

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names.filter((n) => !ALLOWED_CACHES.has(n)).map((n) => caches.delete(n))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

function isHtmlNavigation(req) {
  return req.mode === "navigate" || (req.method === "GET" && req.headers.get("accept")?.includes("text/html"));
}

function isImage(req) {
  return req.destination === "image";
}

function isAsset(req) {
  return ["style", "script", "font", "worker"].includes(req.destination);
}

async function networkFirst(req, cacheName, fallbackUrl) {
  const cache = await caches.open(cacheName);
  try {
    const fresh = await fetch(req);
    if (fresh && fresh.ok && req.method === "GET") cache.put(req, fresh.clone()).catch(() => {});
    return fresh;
  } catch (err) {
    const cached = await cache.match(req);
    if (cached) return cached;
    if (fallbackUrl) {
      const fb = await caches.match(fallbackUrl);
      if (fb) return fb;
    }
    throw err;
  }
}

async function staleWhileRevalidate(req, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(req);
  const network = fetch(req)
    .then((res) => {
      if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
      return res;
    })
    .catch(() => null);
  return cached || (await network) || Response.error();
}

async function cacheFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(req);
  if (cached) return cached;
  const fresh = await fetch(req);
  if (fresh && fresh.ok) cache.put(req, fresh.clone()).catch(() => {});
  return fresh;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Nunca interferir com auth, APIs internas, webhooks, hot-update, devtools
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/auth") ||
    url.pathname.startsWith("/lovable/") ||
    url.pathname.includes("__") ||
    url.protocol === "chrome-extension:"
  ) {
    return;
  }

  // Supabase REST/Realtime/Storage: deixar passar (auth + dados dinâmicos)
  if (url.hostname.endsWith(".supabase.co")) return;

  // Bíblia: cache permanente do capítulo
  if (url.hostname === "bible-api.com") {
    event.respondWith(cacheFirst(req, BIBLE_CACHE));
    return;
  }

  // Imagens (capas, ícones): SWR
  if (isImage(req)) {
    event.respondWith(staleWhileRevalidate(req, IMG_CACHE));
    return;
  }

  // Assets versionados: SWR
  if (isAsset(req)) {
    event.respondWith(staleWhileRevalidate(req, ASSET_CACHE));
    return;
  }

  // Navegações HTML same-origin: NetworkFirst com fallback offline
  if (url.origin === self.location.origin && isHtmlNavigation(req)) {
    event.respondWith(networkFirst(req, HTML_CACHE, "/offline.html"));
    return;
  }

  // Outros GETs same-origin
  if (url.origin === self.location.origin) {
    event.respondWith(staleWhileRevalidate(req, RUNTIME_CACHE));
  }
});

// ============= Web Push (VAPID) =============
self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { title: "Nova notificação", body: event.data ? event.data.text() : "" }; }
  const title = data.title || "Viva Leitura";
  const options = {
    body: data.body || "",
    icon: data.icon || "/icon-192.png",
    badge: "/icon-192.png",
    image: data.icon,
    data: { url: data.url || "/" },
    tag: data.tag,
    renotify: !!data.tag,
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) {
      try {
        const u = new URL(c.url);
        if (u.origin === self.location.origin) { await c.focus(); c.navigate(target); return; }
      } catch {}
    }
    await self.clients.openWindow(target);
  })());
});
