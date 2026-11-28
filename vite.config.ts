import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	environments: {
		ssr: {
			optimizeDeps: {
				// Pre-bundling kit would create a second copy of its classes (redirect(), fail(), …),
				// breaking SvelteKit's instanceof checks in dev.
				exclude: ['@sveltejs/kit'],
				include: ['drizzle-orm', 'drizzle-orm/d1', 'drizzle-orm/sqlite-core', 'stripe']
			}
		}
	},
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter({
				platformProxy:
					process.env.CHARITY_CABIN_NATIVE_DEV === '1'
						? {
								persist: { path: '.wrangler/native-demo/v3' },
								envFiles: ['.env.example'],
								remoteBindings: false
							}
						: undefined
			})
		})
	]
});
