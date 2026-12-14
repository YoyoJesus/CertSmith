/// <reference types="vitest/config" />
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import wasm from 'vite-plugin-wasm';
import { resolveAppVersion } from './src/lib/app-version';

// Vercel exposes these system variables at build time; locally they are unset, so the label is `Dev`.
const appVersion = resolveAppVersion({
	vercelEnv: process.env.VERCEL_ENV,
	commitMessage: process.env.VERCEL_GIT_COMMIT_MESSAGE,
	commitSha: process.env.VERCEL_GIT_COMMIT_SHA,
	buildDate: new Date(),
});

export default defineConfig({
	plugins: [wasm(), sveltekit()],
	// typst.ts uses top-level await, which every browser that runs the WASM compiler supports natively.
	build: {
		target: 'esnext',
	},
	define: {
		__APP_VERSION__: JSON.stringify(appVersion),
	},
	optimizeDeps: {
		exclude: ['@myriaddreamin/typst.ts'],
	},
	test: {
		environment: 'node',
		include: ['src/**/*.test.ts'],
	},
});
