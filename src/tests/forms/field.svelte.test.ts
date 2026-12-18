import { describe, expect, it, onTestFinished } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import '#lib/styles/tokens.css';
import '#lib/forms/field.css';
import { overrideAccent } from '../fixtures/accent.js';
import { addToBody } from '../fixtures/add-to-body.js';
import { expectFieldFocusRing, expectFieldFrame, expectFieldLayout } from '../fixtures/field.js';
import { overrideToken } from '../fixtures/tokens.js';

function field(input = '<input data-ui-field-input aria-label="Email" />') {
	// The control sits in a plain block, as in Combobox, where no grid stretches it to the column.
	const root = addToBody(`<div data-ui-field style="inline-size: 400px"><div>${input}</div></div>`);
	return { root, input: page.getByRole('textbox', { name: 'Email' }) };
}

describe('field.css', () => {
	it('stacks a field’s parts in a column that fills its container, down to below its minimum', () => {
		const container = addToBody(
			'<div><div data-ui-field><input data-ui-field-input aria-label="Email" /></div></div>'
		);
		expectFieldLayout(container.firstElementChild!);
	});

	it('frames the input with a border, corners and background from the tokens', () => {
		expectFieldFrame(field().input.element());
	});

	it('pads the input and fills the field’s column', () => {
		overrideToken('--ui-space-2', '7px');
		overrideToken('--ui-space-3', '13px');
		const input = field().input.element();
		const style = getComputedStyle(input);

		expect([style.paddingBlockStart, style.paddingBlockEnd]).toEqual(['7px', '7px']);
		expect([style.paddingInlineStart, style.paddingInlineEnd]).toEqual(['13px', '13px']);
		expect(style.marginInlineStart).toBe('0px');
		expect(input.getBoundingClientRect().width).toBe(400);
	});

	it('draws a focus ring in the accent color for keyboard focus, clear of the border', async () => {
		await expectFieldFocusRing(field().input);
	});

	it('draws no focus ring for a click on a control that shows it only for the keyboard', async () => {
		overrideAccent();
		field('<button type="button" data-ui-field-input>Fruit</button>');
		const button = page.getByRole('button', { name: 'Fruit' });

		await userEvent.click(button);

		await expect.element(button).toHaveFocus();
		expect(getComputedStyle(button.element()).outlineStyle).toBe('none');
	});

	it('clears the default margin of a framed element that has one', () => {
		field('<ul data-ui-field-input role="listbox" aria-label="Fruit"></ul>');
		const style = getComputedStyle(page.getByRole('listbox', { name: 'Fruit' }).element());

		expect([style.marginBlockStart, style.marginBlockEnd]).toEqual(['0px', '0px']);
	});

	it('fades a disabled control and refuses the pointer', () => {
		overrideToken('--ui-opacity-disabled', '0.3');
		const style = getComputedStyle(
			field('<input data-ui-field-input aria-label="Email" disabled />').input.element()
		);

		expect([style.opacity, style.cursor]).toEqual(['0.3', 'not-allowed']);
	});

	it('fades a framed element that isn’t a form control by aria-disabled', () => {
		overrideToken('--ui-opacity-disabled', '0.3');
		field('<ul data-ui-field-input role="listbox" aria-label="Fruit" aria-disabled="true"></ul>');
		const style = getComputedStyle(page.getByRole('listbox', { name: 'Fruit' }).element());

		expect([style.opacity, style.cursor]).toEqual(['0.3', 'not-allowed']);
	});

	it('draws an invalid control’s border in the danger color', () => {
		overrideToken('--ui-color-danger', 'oklch(50% 0.2 30)');
		const { input } = field('<input data-ui-field-input aria-label="Email" aria-invalid="true" />');

		expect(getComputedStyle(input.element()).borderTopColor).toBe('oklch(0.5 0.2 30)');
	});

	it('gives way to a component’s own rules, which sit outside its layer', () => {
		const { root, input } = field('<input data-ui-field-input data-own-rule aria-label="Email" />');
		root.setAttribute('data-own-rule', '');
		// First in the document, so only the layer, not source order, can let it win.
		const own = document.createElement('style');
		own.textContent = ':where([data-own-rule]) { padding: 0; border-radius: 0; display: grid }';
		document.head.prepend(own);
		onTestFinished(() => own.remove());

		expect(getComputedStyle(root).display).toBe('grid');
		const style = getComputedStyle(input.element());
		expect(style.paddingInlineStart).toBe('0px');
		expect(style.borderStartStartRadius).toBe('0px');
	});
});
