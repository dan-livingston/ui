import { describe, expect, it, onTestFinished } from 'vitest';
import { page } from 'vitest/browser';
import '#lib/styles/tokens.css';
import '#lib/icon-button/icon-button.css';
import {
	expectAccentFocusRing,
	expectAccentHoverTint,
	overrideAccent
} from '../fixtures/accent.js';
import { addToBody } from '../fixtures/add-to-body.js';
import { focusByTab } from '../fixtures/focus.js';
import { resolvedLength } from '../fixtures/system-colors.js';

const icon = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>';

function iconButton(attributes = '') {
	addToBody(
		`<button type="button" data-ui-icon-button aria-label="Close" ${attributes}>${icon}</button>`
	);
	return page.getByRole('button', { name: 'Close' });
}

describe('icon-button.css', () => {
	it('draws a borderless button with a small padding and radius', () => {
		const style = getComputedStyle(iconButton().element());

		expect(style.borderStyle).toBe('none');
		expect(style.paddingBlockStart).toBe(`${resolvedLength('var(--ui-space-1)')}px`);
		expect(style.paddingInlineStart).toBe(`${resolvedLength('var(--ui-space-1)')}px`);
		expect(style.borderStartStartRadius).toBe('4px');
		expect(style.cursor).toBe('pointer');
	});

	it('sizes and strokes its icon', () => {
		const svg = iconButton().element().querySelector('svg')!;
		const style = getComputedStyle(svg);

		expect(svg.getBoundingClientRect().width).toBe(resolvedLength('var(--ui-icon-size)'));
		expect(svg.getBoundingClientRect().height).toBe(resolvedLength('var(--ui-icon-size)'));
		expect(style.fill).toBe('none');
		expect(style.strokeWidth).toBe('1.5px');
	});

	it('tints the button with the accent on hover', async () => {
		overrideAccent();

		await expectAccentHoverTint(iconButton());
	});

	it('draws a focus ring in the accent color for keyboard focus', async () => {
		overrideAccent();
		const button = iconButton();

		await focusByTab(button);

		expectAccentFocusRing(button.element());
	});

	it('gives way to a component’s own rules, which sit outside its layer', () => {
		const button = iconButton('style="padding: 0; display: inline-flex"').element();
		// First in the document, so only the layer, not source order, can let it win.
		const own = document.createElement('style');
		own.textContent = ':where([data-own-rule]) { border-radius: 0 }';
		document.head.prepend(own);
		onTestFinished(() => own.remove());
		button.setAttribute('data-own-rule', '');

		const style = getComputedStyle(button);
		expect(style.paddingInlineStart).toBe('0px');
		expect(style.display).toBe('inline-flex');
		expect(style.borderStartStartRadius).toBe('0px');
	});
});
