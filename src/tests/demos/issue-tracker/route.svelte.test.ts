import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { visit } from '../../fixtures/app-state.svelte.js';
import { resizeViewport } from '../../fixtures/viewport.js';

const { goto } = vi.hoisted(() => ({
	goto: vi.fn<(url: string, options?: object) => Promise<void>>()
}));
vi.mock('$app/navigation', () => ({ goto }));
vi.mock('$app/state', () => import('../../fixtures/app-state.svelte.js'));

const { default: Route } =
	await import('../../../routes/(demos)/demos/issue-tracker/app/+page.svelte');

describe('the issue tracker’s route', () => {
	it('gives the app the URL’s query once mounted, follows it, and navigates with goto', async () => {
		goto.mockImplementation((url) => Promise.resolve(visit(url)));
		visit('/demos/issue-tracker/app?issue=TL-2');
		await resizeViewport(1280, 900);
		await render(Route);
		const tl2 = page.getByRole('heading', { level: 2, name: 'TL-2 CI takes eleven minutes' });
		await expect.element(tl2).toBeVisible();

		await page.getByRole('button', { name: 'Close' }).click();
		expect(goto).toHaveBeenCalledExactlyOnceWith('/demos/issue-tracker/app', {
			replace: false,
			reset: false
		});
		await expect.element(tl2).not.toBeInTheDocument();

		// As the back button would, with no call to goto.
		visit('/demos/issue-tracker/app?issue=CMP-5');
		await expect.element(page.getByRole('heading', { level: 2, name: /^CMP-5 / })).toBeVisible();
	});
});
