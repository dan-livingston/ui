import { mdsvex } from 'mdsvex';
import path from 'node:path';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { typeSlowly } from './src/tests/fixtures/keyboard.ts';
import { dragPointer, movePointer } from './src/tests/fixtures/pointer.ts';
import { renderOnServer } from './src/tests/fixtures/server-render.ts';
import { emulateMedia } from './src/tests/fixtures/media.ts';
import { docsApi } from './src/site/vite/api.ts';
import { docsExamples } from './src/site/vite/examples.ts';
import { markdownLinks, markdownPlugins } from './src/site/vite/markdown.ts';
import { docsTokens } from './src/site/vite/tokens.ts';
import { componentOfPage } from './src/site/pages.ts';
import { basePath, packageAliases } from './src/site/vite/site.ts';
import packageJson from './package.json' with { type: 'json' };

/**
 * `VITEST_MAX_WORKERS` from an untracked `.env`, so a slow machine can run fewer workers without
 * setting the variable for every project on it. Vitest reads only `process.env`, not `.env` files.
 */
function maxWorkers(mode: string): number | string {
	const { VITEST_MAX_WORKERS } = loadEnv(mode, import.meta.dirname, 'VITEST_');
	return VITEST_MAX_WORKERS ? Number(VITEST_MAX_WORKERS) : '50%';
}

export default defineConfig(({ command, mode }) => ({
	resolve: {
		// The docs site imports the library by its published name, as an app would. tsconfig.json
		// maps the same names for TypeScript.
		alias: packageAliases(packageJson.name, packageJson.exports, import.meta.dirname)
	},
	plugins: [
		mdsvex({
			extensions: ['.md'],
			heading_ids: true,
			unwrap_images: true,
			links: markdownLinks,
			templates: {
				default: new URL('./src/site/templates/Page.svelte', import.meta.url),
				component: new URL('./src/site/templates/ComponentPage.svelte', import.meta.url)
			},
			select_template: (id) => (componentOfPage(id) ? 'component' : undefined),
			plugins: markdownPlugins(command)
		}),
		docsExamples(),
		docsApi(),
		docsTokens(),

		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			// `/ui` in the GitHub Pages build, empty everywhere else so `pnpm dev` serves from `/`.
			paths: { base: basePath(process.env.BASE_PATH) },
			adapter: adapter({ fallback: '404.html' })
		})
	],
	server: {
		hmr: {
			// Vite's error overlay covers a test's page, and its stack-trace file links open the editor
			// when clicked, so a test run that hit a transform error clicked open dozens of editor
			// windows. Tests report the error themselves; `pnpm dev` keeps the overlay.
			overlay: !process.env.VITEST
		}
	},
	test: {
		expect: { requireAssertions: true },
		// Also the budget of headless pages shared by every browser instance. The default, one per
		// core but one, pinned the CPU, and tests timed out waiting on clicks and server renders.
		maxWorkers: maxWorkers(mode),
		projects: [
			{
				extends: './vite.config.ts',
				// Over `localhost`, Firefox intermittently failed to reach the test server (NS_ERROR_CONNECTION_REFUSED).
				server: { host: '127.0.0.1' },
				test: {
					name: 'client',
					browser: {
						enabled: true,
						provider: playwright(),
						commands: {
							dragPointer,
							emulateMedia,
							movePointer,
							renderOnServer,
							typeSlowly
						},
						// Every engine in the browser target, since anchor positioning differs most between them.
						// Playwright's Windows WebKit acts like Safari on macOS (a click doesn't focus a button,
						// Tab skips links), unlike the Linux WebKit CI runs, so on Windows `pnpm run test:webkit`
						// runs WebKit in Linux through Docker instead.
						instances: [
							{ browser: 'chromium', headless: true },
							{ browser: 'firefox', headless: true },
							...(process.platform === 'win32'
								? []
								: [{ browser: 'webkit' as const, headless: true }])
						]
					},
					include: ['src/**/*.svelte.test.{js,ts}'],
					exclude: ['src/lib/server/**']
				}
			},

			// Every story runs in a light OS color scheme. Only stories tagged `dark` run again in a dark one:
			// axe checks each component's dark look through its forced-dark story in the light pass, and
			// `src/tests/tooling/contrast.test.ts` checks the token pairs its other states paint.
			...(['light', 'dark'] as const).map((colorScheme) => ({
				extends: './vite.config.ts',
				plugins: [
					storybookTest({
						configDir: path.join(import.meta.dirname, '.storybook'),
						...(colorScheme === 'dark' && { tags: { include: ['dark'] } })
					})
				],
				test: {
					name: colorScheme === 'light' ? 'storybook' : 'storybook-dark',
					setupFiles: colorScheme === 'dark' ? ['src/tests/fixtures/dark-stories.setup.ts'] : [],
					browser: {
						enabled: true,
						provider: playwright({ contextOptions: { colorScheme } }),
						instances: [{ browser: 'chromium' as const, headless: true }]
					}
				}
			})),

			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.test.{js,ts}'],
					exclude: ['src/**/*.svelte.test.{js,ts}']
				}
			}
		]
	}
}));
