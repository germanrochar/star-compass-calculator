const CACHE = 'star-compass-v1';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
            .then(() => self.clients.claim()),
    );
});

async function networkFirst(request) {
    const cache = await caches.open(CACHE);

    try {
        const response = await fetch(request);

        if (response.ok) await cache.put(request, response.clone());

        return response;
    } catch (error) {
        const cached = await cache.match(request);

        if (cached) return cached;

        throw error;
    }
}

// Built assets and the catalog have content hashes in their names, so a cached copy never goes stale.
async function cacheFirst(request) {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request);

    if (cached) return cached;

    const response = await fetch(request);

    if (response.ok) await cache.put(request, response.clone());

    return response;
}

self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);

    if (request.method !== 'GET' || url.origin !== self.location.origin) return;

    if (request.mode === 'navigate') {
        event.respondWith(networkFirst(request));
    } else if (url.pathname.startsWith('/build/assets/') || /^\/catalog\/stars\.[0-9a-f]+\.json$/.test(url.pathname)) {
        event.respondWith(cacheFirst(request));
    }
});
