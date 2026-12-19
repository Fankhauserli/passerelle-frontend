/// <reference types="@sveltejs/kit" />
/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />

import { build, files, version } from '$service-worker';

const sw = self as unknown as ServiceWorkerGlobalScope;
const CACHE = `passerelle-static-${version}`;
const API_CACHE = `passerelle-api-v1`;
const ASSETS = [...build, ...files];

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
					keys.filter((key) => key !== CACHE && key !== API_CACHE).map((key) => caches.delete(key))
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

	// Never cache auth endpoints or streaming audio byte-ranges blindly
	if (url.pathname.startsWith('/auth') || req.headers.has('range')) return;

	// Cache diagrams privately with cache-first
	if (url.pathname.startsWith('/api/media/diagrams/')) {
		event.respondWith(
			caches.open(API_CACHE).then(async (cache) => {
				const cached = await cache.match(req);
				if (cached) return cached;
				const res = await fetch(req);
				if (res.ok) void cache.put(req, res.clone());
				return res;
			})
		);
		return;
	}

	// Network-first for API JSON read endpoints so offline browsing still works
	if (url.pathname.startsWith('/api/')) {
		event.respondWith(
			fetch(req)
				.then((res) => {
					if (res.ok) {
						const copy = res.clone();
						void caches.open(API_CACHE).then((cache) => cache.put(req, copy));
					}
					return res;
				})
				.catch(async () => {
					const cached = await caches.match(req);
					return (
						cached ??
						new Response(JSON.stringify({ error: { code: 'OFFLINE', message: 'Offline' } }), {
							status: 503,
							headers: { 'Content-Type': 'application/json' }
						})
					);
				})
		);
		return;
	}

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
