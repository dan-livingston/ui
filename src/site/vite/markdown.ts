import { anchors } from '@mdsvex/plugin-anchors';
import { callouts } from '@mdsvex/plugin-callouts';
import { code_blocks } from '@mdsvex/plugin-code-blocks';
import { external_links } from '@mdsvex/plugin-external-links';
import { figures } from '@mdsvex/plugin-figures';
import { link_check } from '@mdsvex/plugin-link-check';
import { page_data } from '@mdsvex/plugin-page-data';
import { toc } from '@mdsvex/plugin-toc';
import { repository } from '../pages.ts';

/** The directory whose `+page.md` files are the site's pages, relative to the project root. */
export const routes = 'src/routes';

/**
 * Turns a relative link to a page into its route, with the base path put in front where the page
 * renders, so authors never write `/ui`.
 */
export const markdownLinks = {
	routes,
	base: { import: 'resolve', from: '$app/paths' }
} as const;

/** The mdsvex plugins the docs site's pages compile with, for `vite build` or the dev server. */
export function markdownPlugins(command: 'build' | 'serve') {
	return [
		callouts(),
		// The templates replace its `pre` with the site's CodeBlock, styled in site.css.
		code_blocks({ css: false }),
		figures(),
		anchors(),
		toc(),
		external_links(),
		page_data({ edit_url: `${repository}/edit/main/` }),
		// Strict in a build, so a broken link fails `pnpm verify` and CI; the dev server warns.
		link_check({ routes, strict: command === 'build' })
	];
}
