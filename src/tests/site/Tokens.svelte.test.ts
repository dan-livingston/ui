import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import groups from 'virtual:docs/tokens';
import '#lib/styles/tokens.css';
import Tokens from '../../site/Tokens.svelte';
import { resolvedColor } from '../fixtures/system-colors.js';

const accent = groups[0].tokens.find((token) => token.name === '--ui-color-accent')!;

describe('Tokens', () => {
	it('lists each color token with its light and dark values', async () => {
		await render(Tokens, { kind: 'color', label: 'Color tokens' });
		const cells = page.getByRole('row', { name: /--ui-color-accent/ }).getByRole('cell');
		expect(cells.elements().map((cell) => cell.textContent.trim())).toEqual([
			accent.light,
			accent.dark
		]);
	});

	it('gives each token’s row the id its links on component pages point at', async () => {
		await render(Tokens, { kind: 'color', label: 'Color tokens' });
		await expect
			.element(page.getByRole('row', { name: /--ui-color-accent/ }))
			.toHaveAttribute('id', 'ui-color-accent');
	});

	it('paints each swatch with the token under that column’s color scheme', async () => {
		await render(Tokens, { kind: 'color', label: 'Color tokens' });
		const row = page.getByRole('row', { name: /--ui-color-accent/ }).element();
		const [light, dark] = [...row.querySelectorAll('.swatch')].map(
			(swatch) => getComputedStyle(swatch).backgroundColor
		);
		expect(light).toBe(resolvedColor(accent.light!, 'light'));
		expect(dark).toBe(resolvedColor(accent.dark!, 'dark'));
		expect(light).not.toBe(dark);
	});

	it('lists other kinds with one value', async () => {
		await render(Tokens, { kind: 'space', label: 'Space tokens' });
		const cells = page.getByRole('row', { name: /--ui-space-1/ }).getByRole('cell');
		expect(cells.elements().map((cell) => cell.textContent.trim())).toEqual(['0.25rem']);
	});
});
