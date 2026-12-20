/// <reference types="@sveltejs/kit" />
/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />

import { build, files, version } from '$service-worker';

const sw = self as unknown as ServiceWorkerGlobalScope;
const CACHE = `passerelle-static-v2-${version}`;
const MEDIA_CACHE = `passerelle-media-v2`;
const ASSETS = [...build, ...files];

/**
 * Security rule: NEVER cache user-scoped API endpoints or auth flows in SW CacheStorage.
 * Personal endpoints (`/api/me`, `/api/dashboard`, `/api/study/*`, attempts, progress)
 * must always hit the network so logout/account switching never leaks another user's data.
 */
function isCacheablePublicDiagram(pathname: string): boolean {
	return pathname.startsWith('/api/media/diagrams/');
}

sw.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(CACHE)
			.then((cache) => cache.addAll(ASSETS))
			.then(() => sw.skipWaiting())
	);
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(
					keys
						.filter((key) => key !== CACHE && key !== MEDIA_CACHE)
						.map((key) => caches.delete(key))
				)
			)
			.then(() => sw.clients.claim())
	);
});

sw.addEventListener('fetch', (event) => {
	const req = event.request;
	if (req.method !== 'GET') return;

	const url = new URL(req.url);
	if (url.origin !== sw.location.origin) return;

	// Never intercept auth endpoints or HTTP Range streaming requests
	if (url.pathname.startsWith('/auth') || req.headers.has('range')) return;

	// Cache non-personal study diagrams privately (cleared on logout)
	if (isCacheablePublicDiagram(url.pathname)) {
		event.respondWith(
			caches.open(MEDIA_CACHE).then(async (cache) => {
				const cached = await cache.match(req);
				if (cached) return cached;
				const res = await fetch(req);
				if (res.ok) void cache.put(req, res.clone());
				return res;
			})
		);
		return;
	}

	// Never cache any other /api/* response (especially /api/me, /api/dashboard, /api/study/*)
	if (url.pathname.startsWith('/api/')) return;

	// Static assets cache-first
	if (ASSETS.includes(url.pathname)) {
		event.respondWith(caches.match(req).then((cached) => cached ?? fetch(req)));
		return;
	}

	// App shell navigation network-first with index fallback
	if (req.mode === 'navigate') {
		event.respondWith(
			fetch(req).catch(async () => {
				const cached = (await caches.match('/')) ?? (await caches.match('/index.html'));
				return cached ?? new Response('Offline', { status: 503 });
			})
		);
	}
});
