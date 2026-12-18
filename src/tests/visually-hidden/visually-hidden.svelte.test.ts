import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import '#lib/visually-hidden/visually-hidden.css';
import { addToBody } from '../fixtures/add-to-body.js';
import { expectVisuallyHidden } from '../fixtures/visually-hidden.js';

describe('visually-hidden.css', () => {
	it('hides text from sight but leaves it in the accessible name', async () => {
		const button = addToBody(
			'<button type="button" style="position: relative">Delete <span data-ui-visually-hidden>the selected issues</span></button>'
		);

		await expect
			.element(page.getByRole('button'))
			.toHaveAccessibleName('Delete the selected issues');
		expectVisuallyHidden(page.getByText('the selected issues').element(), button);
	});

	it('keeps hidden text on one line, so it doesn’t make its 1px box taller', () => {
		const text = addToBody(
			'<span data-ui-visually-hidden>a long run of words that would wrap</span>'
		);

		expect(getComputedStyle(text).whiteSpace).toBe('nowrap');
		expect(getComputedStyle(text).overflow).toBe('hidden');
	});

	it('lets a consumer’s rule win', () => {
		// A bare type selector, which only the stylesheet's zero specificity lets win.
		addToBody('<style>span { position: static }</style>');
		const text = addToBody('<span data-ui-visually-hidden>Shown</span>');

		expect(getComputedStyle(text).position).toBe('static');
	});
});
