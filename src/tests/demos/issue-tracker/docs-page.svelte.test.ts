import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { repository } from '../../../site/pages.ts';
import DocsPage from '../../../routes/(docs)/demos/issue-tracker/+page.md';
import SitePage from '../../fixtures/SitePage.svelte';

vi.mock('$app/navigation', () => ({ afterNavigate: vi.fn() }));

// `*` stands for the `(docs)` group, which a glob reads as a pattern.
const componentPages = Object.keys(import.meta.glob('/src/routes/*/components/*/+page.md'));

describe('the issue tracker’s docs page', () => {
	it('opens the app with a page load, and links its source', async () => {
		await render(SitePage, { page: DocsPage });
		const open = page.getByRole('link', { name: 'Open the issue tracker' });
		await expect.element(open).toHaveAttribute('href', '/demos/issue-tracker/app');
		// The docs' styles and the app's don't apply to each other's pages.
		await expect.element(open).toHaveAttribute('data-sveltekit-reload');
		await expect
			.element(page.getByRole('link', { name: 'View its source on GitHub' }))
			.toHaveAttribute('href', `${repository}/tree/main/src/demos/issue-tracker`);
	});

	it('links each component it uses to that component’s page', async () => {
		await render(SitePage, { page: DocsPage });
		const links = page.getByRole('main').getByRole('table').getByRole('link').elements();
		expect(links.length).toBeGreaterThan(20);
		for (const link of links) {
			const folder = /^\/components\/([\w-]+)$/.exec(link.getAttribute('href') ?? '')?.[1];
			expect(componentPages).toContain(`/src/routes/(docs)/components/${folder}/+page.md`);
		}
	});
});
