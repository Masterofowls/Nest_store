// SelMe service worker. Keeps the app shell and public catalogue data so
// pages a buyer has already opened still load without a connection.
// Account data (cart, orders, profile, addresses) is never cached.

const VERSION = "v1";
const STATIC_CACHE = `selme-static-${VERSION}`;
const PAGE_CACHE = `selme-pages-${VERSION}`;
const DATA_CACHE = `selme-data-${VERSION}`;
const IMAGE_CACHE = `selme-images-${VERSION}`;
const CACHES = [STATIC_CACHE, PAGE_CACHE, DATA_CACHE, IMAGE_CACHE];
const OFFLINE_URL = "/offline";
const PRECACHE_URLS = [
    OFFLINE_URL,
    "/icon.svg",
    "/icons/icon-192.png",
    "/icons/icon-512.png",
    "/manifest.webmanifest",
];
// Oldest entries are dropped past these counts.
const CACHE_LIMITS = {
    [PAGE_CACHE]: 40,
    [DATA_CACHE]: 150,
    [IMAGE_CACHE]: 250,
};

const PUBLIC_PAGE = /^\/(?:catalog|products\/[^/]+|sellers\/[^/]+)?\/?$/;
const PUBLIC_DATA =
    /^\/backend\/(?:products|categories|brands|banners|sellers)(?:\/|$)/;
const PRIVATE_DATA = /^\/backend\/sellers\/me(?:\/|$)/;

// Decides how a request is handled: "static", "image", "data", "page",
// "private-page", or null to leave it to the network untouched.
function classify(url, request) {
    if (request.method !== "GET") return null;
    if (url.origin !== self.location.origin) return null;
    if (request.headers.get("RSC") || url.searchParams.has("_rsc")) return null;
    if (url.pathname.startsWith("/_next/static/")) return "static";
    if (url.pathname.startsWith("/icons/")) return "static";
    if (url.pathname.startsWith("/_next/image")) return "image";
    if (url.pathname.startsWith("/backend/")) {
        if (PRIVATE_DATA.test(url.pathname)) return null;
        return PUBLIC_DATA.test(url.pathname) ? "data" : null;
    }
    if (request.mode === "navigate") {
        return PUBLIC_PAGE.test(url.pathname) ? "page" : "private-page";
    }
    return null;
}

function cacheable(response) {
    // Redirected responses can't answer a later navigation, so skip them.
    return (
        Boolean(response) &&
        response.ok &&
        response.type === "basic" &&
        !response.redirected
    );
}

async function trim(cacheName) {
    const limit = CACHE_LIMITS[cacheName];
    if (!limit) return;
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    await Promise.all(
        keys
            .slice(0, Math.max(0, keys.length - limit))
            .map((key) => cache.delete(key)),
    );
}

async function store(cacheName, request, response) {
    if (!cacheable(response)) return;
    const cache = await caches.open(cacheName);
    await cache.put(request, response);
    await trim(cacheName);
}

async function cacheFirst(event, cacheName) {
    const cached = await caches.match(event.request);
    if (cached) return cached;
    const response = await fetch(event.request);
    event.waitUntil(store(cacheName, event.request, response.clone()));
    return response;
}

async function staleWhileRevalidate(event, cacheName) {
    const cached = await caches.match(event.request);
    const network = fetch(event.request).then((response) => {
        event.waitUntil(store(cacheName, event.request, response.clone()));
        return response;
    });
    if (cached) {
        event.waitUntil(network.catch(() => undefined));
        return cached;
    }
    return network;
}

async function networkFirst(event, cacheName) {
    try {
        const response = await fetch(event.request);
        event.waitUntil(store(cacheName, event.request, response.clone()));
        return response;
    } catch (error) {
        const cached = await caches.match(event.request);
        if (cached) return cached;
        throw error;
    }
}

async function offlinePage() {
    const cached = await caches.match(OFFLINE_URL);
    return (
        cached ??
        new Response("You're offline. Reconnect and try again.", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
        })
    );
}

async function page(event, keep) {
    try {
        const preloaded = await event.preloadResponse;
        const response = preloaded ?? (await fetch(event.request));
        if (keep) {
            event.waitUntil(store(PAGE_CACHE, event.request, response.clone()));
        }
        return response;
    } catch {
        const cached = keep && (await caches.match(event.request));
        return cached || offlinePage();
    }
}

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_URLS)),
    );
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        (async () => {
            const names = await caches.keys();
            await Promise.all(
                names
                    .filter(
                        (name) =>
                            name.startsWith("selme-") && !CACHES.includes(name),
                    )
                    .map((name) => caches.delete(name)),
            );
            if (self.registration.navigationPreload) {
                await self.registration.navigationPreload.enable();
            }
            await self.clients.claim();
        })(),
    );
});

// The page asks a waiting worker to take over once the buyer agrees.
self.addEventListener("message", (event) => {
    if (event.data && event.data.type === "SKIP_WAITING") {
        self.skipWaiting();
    }
});

self.addEventListener("fetch", (event) => {
    const url = new URL(event.request.url);
    const kind = classify(url, event.request);
    if (kind === "static") {
        event.respondWith(cacheFirst(event, STATIC_CACHE));
    } else if (kind === "image") {
        event.respondWith(staleWhileRevalidate(event, IMAGE_CACHE));
    } else if (kind === "data") {
        event.respondWith(networkFirst(event, DATA_CACHE));
    } else if (kind === "page" || kind === "private-page") {
        event.respondWith(page(event, kind === "page"));
    }
});
