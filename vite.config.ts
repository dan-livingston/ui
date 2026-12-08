import { link_check } from '@mdsvex/plugin-link-check';
import { page_data } from '@mdsvex/plugin-page-data';
import { external_links } from '@mdsvex/plugin-external-links';
import { toc } from '@mdsvex/plugin-toc';
import { anchors } from '@mdsvex/plugin-anchors';
import { figures } from '@mdsvex/plugin-figures';
import { code_blocks } from '@mdsvex/plugin-code-blocks';
import { callouts } from '@mdsvex/plugin-callouts';
import { mdsvex } from 'mdsvex';
import path from 'node:path';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { emulateForcedColors } from './src/tests/fixtures/forced-colors.ts';
import { movePointer } from './src/tests/fixtures/pointer.ts';
import { renderOnServer } from './src/tests/fixtures/server-render.ts';

export default defineConfig({
	plugins: [
		mdsvex({
			heading_ids: true,
			unwrap_images: true,
			plugins: [
				callouts(),
				code_blocks(),
				figures(),
				anchors(),
				toc(),
				external_links(),
				page_data(),
				link_check()
			]
		}),

		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter()
		})
	],
	test: {
		expect: { requireAssertions: true },
		// Also the budget of headless pages shared by every browser instance. The default, one per
		// core but one, pinned the CPU, and tests timed out waiting on clicks and server renders.
		maxWorkers: '50%',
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
						commands: { emulateForcedColors, movePointer, renderOnServer },
						// Every engine in the browser target, since anchor positioning differs most between them.
						instances: [
							{ browser: 'chromium', headless: true },
							{ browser: 'firefox', headless: true },
							{ browser: 'webkit', headless: true }
						]
					},
					include: ['src/**/*.svelte.test.{js,ts}'],
					exclude: ['src/lib/server/**']
				}
			},

			// Stories run twice, in a light and a dark OS color scheme, so axe checks contrast in both.
			...(['light', 'dark'] as const).map((colorScheme) => ({
				extends: './vite.config.ts',
				plugins: [storybookTest({ configDir: path.join(import.meta.dirname, '.storybook') })],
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
});
