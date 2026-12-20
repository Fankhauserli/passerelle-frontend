/// <reference types="@sveltejs/kit" />
/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />

import { build, files, version } from '$service-worker';

const sw = self as unknown as ServiceWorkerGlobalScope;
const CACHE = `passerelle-static-v3-${version}`;
const MEDIA_CACHE = `passerelle-media-v3`;
const ASSETS = [...build, ...files];
const OFFLINE_SHELL_URLS = ['/', '/index.html'];

const OFFLINE_FALLBACK_HTML = `<!doctype html>
<html lang="de">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Passerelle 2027 — Offline</title>
<style>body{font-family:'Public Sans Variable','Public Sans',system-ui,sans-serif;background:#e5ece7;color:#0e2d2b;margin:0;display:grid;min-height:100vh;place-items:center;padding:24px}main{max-width:420px;border-top:4px solid #0e2d2b;background:#f1f0e4;border:1px solid #c9d2cc;border-top-width:4px;padding:28px}h1{font-family:'Newsreader Variable','Newsreader',Georgia,serif;font-weight:500;letter-spacing:-0.02em;margin:0 0 8px}p{color:#334b46;line-height:1.5;font-size:14px}a{color:#0e2d2b;font-weight:600}</style>
</head>
<body><main><h1>Gerade offline</h1><p>Keine Verbindung zu passerelle.voyagera.ch. Bereits gespeicherte Kapitel bleiben nach Wiederverbindung sofort verfügbar.</p><p><a href="/">Erneut versuchen</a></p></main></body>
</html>`;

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
			.then(async (cache) => {
				await cache.addAll(ASSETS);
				// Best-effort precache of app shell for offline cold start
				await Promise.allSettled(
					OFFLINE_SHELL_URLS.map(async (u) => {
						const res = await fetch(u, { cache: 'reload' });
						if (res.ok && res.headers.get('content-type')?.includes('text/html')) {
							await cache.put(u, res);
						}
					})
				);
			})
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

	// App shell navigation network-first with cached shell / themed offline fallback
	if (req.mode === 'navigate') {
		event.respondWith(
			fetch(req).catch(async () => {
				const cached = (await caches.match('/')) ?? (await caches.match('/index.html'));
				return (
					cached ??
					new Response(OFFLINE_FALLBACK_HTML, {
						status: 200,
						headers: { 'content-type': 'text/html; charset=utf-8' }
					})
				);
			})
		);
	}
});
