import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Button, type ButtonProps } from '#lib';
import { addToBody } from '../fixtures/add-to-body.js';
import { formOnPage } from '../fixtures/form.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { textSnippet } from '../fixtures/text-snippet.js';
import { overrideToken } from '../fixtures/tokens.js';

async function setup(props: Partial<ComponentProps<typeof Button>> = {}) {
	const onclick = vi.fn();
	const onpressedchange = vi.fn();
	const result = await render(Button, {
		children: textSnippet('Bold'),
		onclick,
		onpressedchange,
		...props
	});
	const button = page.getByRole('button', { name: 'Bold' });
	return { ...result, button, onclick, onpressedchange };
}

const activations = [
	['a click', () => page.getByRole('button').click()],
	['Enter', () => userEvent.keyboard('{Tab}{Enter}')],
	['Space', () => userEvent.keyboard('{Tab}[Space]')]
] as const;

describe('Button', () => {
	it('is a button named by its content', async () => {
		const { button } = await setup();

		await expect.element(button).toBeInTheDocument();
		await expect.element(button).not.toHaveAttribute('aria-pressed');
	});

	it('takes its name from aria-label when its content is only an icon', async () => {
		await render(Button, {
			children: textSnippet('<svg aria-hidden="true" width="16" height="16"></svg>'),
			'aria-label': 'Close'
		});

		await expect.element(page.getByRole('button', { name: 'Close' })).toBeInTheDocument();
	});

	it('takes its name and description from aria-labelledby and aria-describedby', async () => {
		addToBody('<p id="save-label">Save draft</p>');
		addToBody('<p id="save-hint">Keeps your changes without publishing them.</p>');
		await setup({ 'aria-labelledby': 'save-label', 'aria-describedby': 'save-hint' });

		const button = page.getByRole('button');
		await expect.element(button).toHaveAccessibleName('Save draft');
		await expect
			.element(button)
			.toHaveAccessibleDescription('Keeps your changes without publishing them.');
	});

	it('activates on a click', async () => {
		const { button, onclick } = await setup();

		await button.click();

		expect(onclick).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent));
	});

	it.each(activations)('stays a plain button, not a toggle, after %s', async (_, activate) => {
		const { button, onclick, onpressedchange } = await setup();

		await activate();

		expect(onclick).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent));
		await expect.element(button).not.toHaveAttribute('aria-pressed');
		expect(onpressedchange).not.toHaveBeenCalled();
	});

	it.each(['{Enter}', '[Space]'])('activates on %s, keeping focus', async (key) => {
		const { button, onclick } = await setup();

		await userEvent.keyboard(`{Tab}${key}`);

		expect(onclick).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent));
		await expect.element(button).toHaveFocus();
	});

	it('can be disabled, leaving the tab order and ignoring activation', async () => {
		const { button, onclick } = await setup({ disabled: true });

		await expect.element(button).toBeDisabled();
		await userEvent.tab();
		await expect.element(button).not.toHaveFocus();
		await button.click({ force: true });
		expect(onclick).not.toHaveBeenCalled();
	});

	it.each(activations)('toggles aria-pressed on %s and reports it', async (_, activate) => {
		const { button, onpressedchange } = await setup({ pressed: false });
		await expect.element(button).toHaveAttribute('aria-pressed', 'false');

		await activate();

		await expect.element(button).toHaveAttribute('aria-pressed', 'true');
		expect(onpressedchange).toHaveBeenCalledExactlyOnceWith(true);
		await expect.element(button).toHaveAccessibleName('Bold');
	});

	it('releases a pressed toggle button', async () => {
		const { button, onpressedchange } = await setup({ pressed: true });

		await button.click();

		await expect.element(button).toHaveAttribute('aria-pressed', 'false');
		expect(onpressedchange).toHaveBeenCalledExactlyOnceWith(false);
	});

	it('does not toggle while disabled', async () => {
		const { button, onpressedchange } = await setup({ pressed: false, disabled: true });

		await button.click({ force: true });

		await expect.element(button).toHaveAttribute('aria-pressed', 'false');
		expect(onpressedchange).not.toHaveBeenCalled();
	});

	it('writes the pressed state back through bind:pressed', async () => {
		let bound: boolean | undefined = false;
		await render(Button, {
			children: textSnippet('Bold'),
			get pressed() {
				return bound;
			},
			set pressed(next) {
				bound = next;
			}
		});

		await page.getByRole('button', { name: 'Bold' }).click();

		expect(bound).toBe(true);
	});

	it('shows a pressed state set by the parent', async () => {
		const { button, rerender, onpressedchange } = await setup({ pressed: false });

		await rerender({ pressed: true });

		await expect.element(button).toHaveAttribute('aria-pressed', 'true');
		expect(onpressedchange).not.toHaveBeenCalled();
	});

	it('marks the pressed state with an accent fill and background-colored text', async () => {
		const { button } = await setup({ pressed: true });
		const style = () => getComputedStyle(button.element());

		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
		overrideToken('--ui-color-bg', 'oklch(98% 0.02 90)');

		expect(style().backgroundColor).toBe('oklch(0.5 0.2 140)');
		expect(style().color).toBe('oklch(0.98 0.02 90)');
		expect(style().borderTopColor).toBe('oklch(0.5 0.2 140)');
	});

	it('keeps the accent fill of a pressed button under hover', async () => {
		const { button } = await setup({ pressed: true });
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');

		await userEvent.hover(button);

		expect(getComputedStyle(button.element()).backgroundColor).toBe('oklch(0.5 0.2 140)');
	});

	it('marks the pressed state with the system selection colors in forced colors mode', async () => {
		await forceColors();
		await setup({ pressed: true });
		await render(Button, { children: textSnippet('Italic'), pressed: false });

		const selected = systemColors('SelectedItem', 'SelectedItemText');
		const pressed = getComputedStyle(page.getByRole('button', { name: 'Bold' }).element());
		const unpressed = getComputedStyle(page.getByRole('button', { name: 'Italic' }).element());
		expect([pressed.backgroundColor, pressed.color]).toEqual(selected);
		expect(unpressed.backgroundColor).not.toBe(selected[0]);
	});

	it('draws a focus ring in the accent color for keyboard focus', async () => {
		const { button } = await setup();
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');

		await userEvent.tab();

		await expect.element(button).toHaveFocus();
		const style = getComputedStyle(button.element());
		expect(style.outlineStyle).toBe('solid');
		expect(style.outlineColor).toBe('oklch(0.5 0.2 140)');
	});

	it('draws no focus ring for a click', async () => {
		const { button } = await setup();

		await button.click();

		expect(getComputedStyle(button.element()).outlineStyle).toBe('none');
	});

	it('tints its background on hover, unless disabled', async () => {
		const { button } = await setup();
		await render(Button, { children: textSnippet('Italic'), disabled: true });
		const disabled = page.getByRole('button', { name: 'Italic' });
		const background = (element: Element) => getComputedStyle(element).backgroundColor;
		const [enabledBefore, disabledBefore] = [
			background(button.element()),
			background(disabled.element())
		];

		await userEvent.hover(button);
		expect(background(button.element())).not.toBe(enabledBefore);

		await userEvent.hover(disabled, { force: true });
		expect(background(disabled.element())).toBe(disabledBefore);
	});

	it('dims itself when disabled', async () => {
		const { button } = await setup({ disabled: true });

		const style = getComputedStyle(button.element());
		expect(style.opacity).toBe('0.5');
		expect(style.cursor).toBe('not-allowed');
	});

	it('takes the surrounding font and shows a pointer cursor', async () => {
		const wrapper = addToBody('<div style="font: italic 23px serif"></div>');
		await render(Button, {
			target: wrapper as HTMLElement,
			props: { children: textSnippet('Bold') }
		});

		const button = getComputedStyle(page.getByRole('button', { name: 'Bold' }).element());
		const surrounding = getComputedStyle(wrapper);
		expect([button.fontFamily, button.fontSize, button.fontStyle]).toEqual([
			surrounding.fontFamily,
			surrounding.fontSize,
			surrounding.fontStyle
		]);
		expect(button.cursor).toBe('pointer');
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const { button } = await setup();
		const radius = () => getComputedStyle(button.element()).borderTopLeftRadius;
		expect(radius()).toBe('6px');

		overrideToken('--ui-radius-md', '12px');

		expect(radius()).toBe('12px');
	});
});

describe('Button attributes', () => {
	it('merges a consumer class with its own and passes style through', async () => {
		const { button } = await setup({ class: ['wide', { hidden: false }], style: 'width: 30rem' });

		await expect.element(button).toHaveClass('button', 'wide');
		await expect.element(button).not.toHaveClass('hidden');
		expect(getComputedStyle(button.element()).width).toBe('480px');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.block { display: block }</style>');
		const { button } = await setup({ class: 'block' });

		expect(getComputedStyle(button.element()).display).toBe('block');
	});

	it('passes other attributes to the button', async () => {
		const { button } = await setup({ 'data-testid': 'bold', title: 'Make text bold' });

		await expect.element(button).toHaveAttribute('data-testid', 'bold');
		await expect.element(button).toHaveAttribute('title', 'Make text bold');
	});

	it('binds ref to the button', async () => {
		let ref: HTMLButtonElement | null | undefined;
		await render(Button, {
			children: textSnippet('Bold'),
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('button', { name: 'Bold' }).element());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<ButtonProps>[] = [
			// @ts-expect-error `aria-pressed` is owned.
			{ 'aria-pressed': 'true' },
			// @ts-expect-error `aria-disabled` is owned.
			{ 'aria-disabled': 'true' }
		];
		const { button } = await setup(Object.assign({}, ...owned) as Partial<ButtonProps>);

		await expect.element(button).not.toHaveAttribute('aria-pressed');
		await expect.element(button).not.toHaveAttribute('aria-disabled');
		await expect.element(button).toBeEnabled();
	});

	it('runs a consumer onclick alongside its own', async () => {
		const { button, onclick, onpressedchange } = await setup({ pressed: false });

		await button.click();

		expect(onclick).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent));
		expect(onclick.mock.invocationCallOrder[0]).toBeLessThan(
			onpressedchange.mock.invocationCallOrder[0]
		);
		await expect.element(button).toHaveAttribute('aria-pressed', 'true');
	});

	it('skips toggling when a consumer onclick prevents the default', async () => {
		const onclick = vi.fn((event: Event) => {
			event.preventDefault();
		});
		const { button, onpressedchange } = await setup({ pressed: false, onclick });

		await button.click();

		expect(onclick).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent));
		await expect.element(button).toHaveAttribute('aria-pressed', 'false');
		expect(onpressedchange).not.toHaveBeenCalled();
	});

	it('passes through handlers it does not use', async () => {
		const onfocus = vi.fn();
		await setup({ onfocus });

		await userEvent.tab();

		expect(onfocus).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
	});
});

describe('Button in a form', () => {
	async function setupInForm(props: Partial<ComponentProps<typeof Button>> = {}) {
		const { form, onsubmit } = formOnPage();
		form.innerHTML = '<input name="note" value="draft">';
		await render(Button, { target: form, props: { children: textSnippet('Go'), ...props } });
		const button = page.getByRole('button', { name: 'Go' });
		const note = page.getByRole('textbox');
		return { form, button, note, onsubmit };
	}

	it('does not submit its form by default', async () => {
		const { button, onsubmit } = await setupInForm();

		await button.click();

		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('submits its form, with its name and value, as type submit', async () => {
		const { form, button, onsubmit } = await setupInForm({
			type: 'submit',
			name: 'action',
			value: 'publish'
		});

		await button.click();

		expect(onsubmit).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({ submitter: button.element() })
		);
		expect([...new FormData(form, button.element() as HTMLButtonElement)]).toEqual([
			['note', 'draft'],
			['action', 'publish']
		]);
	});

	it('resets its form as type reset', async () => {
		const { button, note } = await setupInForm({ type: 'reset' });
		await note.fill('changed');

		await button.click();

		await expect.element(note).toHaveValue('draft');
	});

	it('does not submit when a toggle button is pressed', async () => {
		const { button, onsubmit } = await setupInForm({ pressed: false });

		await button.click();

		await expect.element(button).toHaveAttribute('aria-pressed', 'true');
		expect(onsubmit).not.toHaveBeenCalled();
	});
});
