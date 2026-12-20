import { defineConfig } from 'vitest/config';
import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';

export default defineConfig({
	plugins: [tailwindcss(), sveltekit()],
	build: {
		// Prevent Vite from inlining fonts as data:font/woff2 (blocked by strict CSP font-src 'self')
		assetsInlineLimit: 0
	},
	server: {
		proxy: {
			'/api': {
				target: process.env.BACKEND_URL || 'http://localhost:8080',
				changeOrigin: true
			},
			'/auth': {
				target: process.env.BACKEND_URL || 'http://localhost:8080',
				changeOrigin: true
			}
		}
	},
	test: {
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}']
				}
			}
		]
	}
});
