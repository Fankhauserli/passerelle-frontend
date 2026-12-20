import adapterStatic from '@sveltejs/adapter-static';
import adapterNode from '@sveltejs/adapter-node';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

const isNode = process.env.ADAPTER === 'node';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),
	kit: {
		adapter: isNode
			? adapterNode({ out: 'build' })
			: adapterStatic({
					pages: 'build',
					assets: 'build',
					fallback: 'index.html',
					precompress: false,
					strict: true
				}),
		serviceWorker: {
			register: false
		},
		csp: {
			mode: isNode ? 'auto' : 'hash',
			directives: {
				'default-src': ['self'],
				'script-src': ['self'],
				'style-src': ['self', 'unsafe-inline'],
				'font-src': ['self'],
				'img-src': isNode
					? ['self', 'data:', 'blob:']
					: ['self', 'data:', 'blob:', 'https://passerelle.voyagera.ch'],
				'media-src': isNode
					? ['self', 'blob:']
					: ['self', 'blob:', 'https://passerelle.voyagera.ch'],
				'connect-src': ['self', 'https://auth.voyagera.ch', 'https://passerelle.voyagera.ch'],
				'base-uri': ['self'],
				'form-action': ['self', 'https://auth.voyagera.ch'],
				'object-src': ['none'],
				...(isNode ? { 'frame-ancestors': ['none'] } : {})
			}
		}
	},
	compilerOptions: {
		runes: true
	}
};

export default config;
