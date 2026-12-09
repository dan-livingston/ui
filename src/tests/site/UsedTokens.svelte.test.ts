import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import api from 'virtual:docs/api';
import UsedTokens from '../../site/UsedTokens.svelte';

describe('UsedTokens', () => {
	it('links each token the component reads to its row on the Tokens page', async () => {
		await render(UsedTokens, { module: 'button' });
		const links = page.getByRole('link').elements();
		expect(links.map((link) => link.textContent)).toEqual(api.button.components[0].tokens);
		await expect
			.element(page.getByRole('link', { name: '--ui-color-accent' }))
			.toHaveAttribute('href', '/tokens#ui-color-accent');
	});
});
