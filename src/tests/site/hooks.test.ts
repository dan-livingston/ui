import { readFileSync } from 'node:fs';
import type { RequestEvent } from '@sveltejs/kit';
import type { ResolveOptions } from '@sveltejs/kit/hooks';
import { describe, expect, it } from 'vitest';
import { colorSchemeScript } from '#lib';
import { handle } from '../../hooks.server.ts';

/** The page `handle` serves for `app.html`, through its `transformPageChunk`. */
async function servedPage() {
	const appHtml = readFileSync('src/app.html', 'utf8');
	let page = '';
	await handle({
		event: {} as RequestEvent,
		resolve: async (_, options?: ResolveOptions) => {
			page = (await options?.transformPageChunk?.({ html: appHtml, done: true })) ?? appHtml;
			return new Response(page);
		}
	});
	return page;
}

describe('handle', () => {
	it('puts the color scheme script in the head, ahead of the page’s own head', async () => {
		const page = await servedPage();
		const head = page.slice(page.indexOf('<head>'), page.indexOf('%sveltekit.head%'));
		expect(head).toContain(`<script>${colorSchemeScript}</script>`);
		expect(page).not.toContain('%color-scheme-script%');
	});
});
