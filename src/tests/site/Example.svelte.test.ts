import type { Component } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import * as basic from '../../routes/(docs)/components/button/examples/Basic.svelte?example';
import '#lib/styles/tokens.css';
import '../../site/site.css';
import Example from '../../site/Example.svelte';
import { addToBody, roomyTarget } from '../fixtures/add-to-body.js';
import { contentWidth } from '../fixtures/rect.js';

const textInputForms = import.meta.glob<{
	component: Component;
	source: string;
	html: string;
}>(
	'../../routes/\\(docs\\)/components/{number-field,password-field,search-field,text-area,text-field,time-field}/examples/Form.svelte',
	{ query: '?example', eager: true }
);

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

	it('finds the text inputs’ Form examples', () => {
		expect(Object.keys(textInputForms)).toHaveLength(6);
	});

	// The preview is a flex row, which would size a form to its content.
	it.each(Object.entries(textInputForms))(
		'%s fills the preview’s width with its fields',
		async (path, form) => {
			await render(Example, {
				// Wider than a form sized to its content, so one that doesn't fill the row shows.
				target: addToBody('<div style="inline-size: 60rem"></div>') as HTMLElement,
				props: { example: form, label: 'Form example' }
			});
			const preview = page.getByRole('tabpanel', { name: 'Preview' }).element();
			const content = preview.querySelector('.example-preview')!;
			const width = contentWidth(content);
			const fields = [...content.querySelectorAll('[data-ui-field]')];
			expect(fields.length, path).toBeGreaterThan(0);
			for (const field of fields) {
				expect(field.getBoundingClientRect().width).toBeCloseTo(width, 0);
			}
		}
	);

	it('names its tablist', async () => {
		await setup();
		await expect.element(page.getByRole('tablist', { name: 'Basic example' })).toBeVisible();
	});
});
