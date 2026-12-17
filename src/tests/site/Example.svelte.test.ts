import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import * as basic from '../../routes/(docs)/components/button/examples/Basic.svelte?example';
import '#lib/styles/tokens.css';
import '../../site/site.css';
import Example from '../../site/Example.svelte';
import { roomyTarget } from '../fixtures/add-to-body.js';

function setup() {
	return render(Example, {
		target: roomyTarget(),
		props: { example: basic, label: 'Basic example' }
	});
}

describe('Example', () => {
	it('shows the live example first', async () => {
		await setup();
		await expect
			.element(page.getByRole('tab', { name: 'Preview' }))
			.toHaveAttribute('aria-selected', 'true');
		await expect
			.element(
				page.getByRole('tabpanel', { name: 'Preview' }).getByRole('button', { name: 'Save' })
			)
			.toBeVisible();
	});

	it('shows the highlighted source in the Code tab, and copies it', async () => {
		const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
		await setup();
		await userEvent.click(page.getByRole('tab', { name: 'Code' }));
		const code = page.getByRole('tabpanel', { name: 'Code' }).element().querySelector('pre');
		expect(code?.textContent).toBe(basic.source);
		// Highlighted: the `import` keyword is colored apart from the text around it.
		const colors = new Set(
			[...code!.querySelectorAll('span')].map((span) => getComputedStyle(span).color)
		);
		expect(colors.size).toBeGreaterThan(1);
		await userEvent.click(page.getByRole('button', { name: 'Copy code' }));
		expect(writeText).toHaveBeenCalledExactlyOnceWith(basic.source);
	});

	it('names its tablist', async () => {
		await setup();
		await expect.element(page.getByRole('tablist', { name: 'Basic example' })).toBeVisible();
	});
});
