import adapter from '@sveltejs/adapter-vercel';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	compilerOptions: {
		warningFilter: (warning) => {
			if (warning.code === 'a11y_invalid_attribute') return false;
			return true;
		},
	},
	kit: {
		// Most visits load one page, so its CSS (about 32 kB) ships in the HTML instead of blocking first paint on a request.
		inlineStyleThreshold: 64 * 1024,
		adapter: adapter({
			// Pin the serverless runtime so builds don't depend on the local Node version.
			runtime: 'nodejs22.x',
		}),
	},
};

export default config;
