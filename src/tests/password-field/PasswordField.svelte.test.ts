import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { PasswordField, type PasswordFieldProps } from '#lib';
import {
	expectAccentFocusRing,
	expectAccentHoverTint,
	overrideAccent
} from '../fixtures/accent.js';
import { addToBody, shadowTarget } from '../fixtures/add-to-body.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { focusByTab } from '../fixtures/focus.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import {
	addFormButtons,
	afterReset,
	clickReset,
	expectFieldMessages,
	expectInDocumentOrder,
	expectNotInAttributes,
	formEntries,
	formOnPage,
	inputOf
} from '../fixtures/form.js';
import { isOnTopWithin } from '../fixtures/on-top.js';
import { expectMinimumTarget, rect, textRect } from '../fixtures/rect.js';
import { overrideToken } from '../fixtures/tokens.js';

// A password input has no ARIA role, so it's found by its label.
const passwordField = () => page.getByLabelText('Password', { exact: true });
const labelText = () => page.getByText('Password', { exact: true });

async function setup(props: Partial<ComponentProps<typeof PasswordField>> = {}) {
	const onchange = vi.fn();
	const result = await render(PasswordField, {
		label: 'Password',
		showLabel: 'Show password',
		onchange,
		...props
	});
	const password = passwordField();
	const toggle = page.getByRole('button', { name: 'Show password' });
	const root = () => password.element().closest('.password-field')!;
	const icon = () => toggle.element().querySelector('svg')!;
	return { ...result, password, toggle, onchange, root, icon };
}

describe('PasswordField', () => {
	it('is an empty password input named by its label', async () => {
		const { password } = await setup();

		await expect.element(password).toHaveAccessibleName('Password');
		await expect.element(password).toHaveAttribute('type', 'password');
		await expect.element(password).toHaveValue('');
		await expect.element(labelText()).toBeVisible();
	});

	it('masks its value', async () => {
		const { password } = await setup({ value: 'hunter22' });

		await expect.element(password).toHaveValue('hunter22');
		await expect.element(password).toHaveAttribute('type', 'password');
	});

	it('is in the tab order', async () => {
		const { password } = await setup();

		await focusByTab(password);
	});

	it('focuses the input when its label is clicked', async () => {
		const { password } = await setup();

		await userEvent.click(labelText());

		await expect.element(password).toHaveFocus();
	});

	it('takes typed text, reporting each change', async () => {
		const { password, onchange } = await setup();
		await focusByTab(password);

		await userEvent.keyboard('hu');

		await expect.element(password).toHaveValue('hu');
		expect(onchange.mock.calls).toEqual([['h'], ['hu']]);
	});

	it('takes a pasted password, as from a password manager, reporting it', async () => {
		const { password, onchange } = await setup();
		addToBody('<input aria-label="Source" value="hunter22">');
		await userEvent.click(page.getByRole('textbox', { name: 'Source' }));
		await userEvent.keyboard('{ControlOrMeta>}a{/ControlOrMeta}');
		await userEvent.copy();

		await userEvent.click(password);
		await userEvent.paste();

		await expect.element(password).toHaveValue('hunter22');
		expect(onchange).toHaveBeenCalledExactlyOnceWith('hunter22');
	});

	it('does not report typing that leaves the value as it was', async () => {
		const { password, onchange } = await setup({ value: 'a' });
		await focusByTab(password);

		await userEvent.keyboard('{End}{Shift>}{Home}{/Shift}a');

		await expect.element(password).toHaveValue('a');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('writes the new value back through bind:value', async () => {
		let value: string | undefined = '';
		await render(PasswordField, {
			label: 'Password',
			get value() {
				return value;
			},
			set value(next) {
				value = next;
			}
		});

		await passwordField().fill('hunter22');

		expect(value).toBe('hunter22');
	});

	it('follows a new value from the parent without reporting it', async () => {
		const { password, rerender, onchange } = await setup();

		await rerender({ value: 'hunter22' });

		await expect.element(password).toHaveValue('hunter22');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('tells password managers it holds the current password, unless told otherwise', async () => {
		const { password, rerender } = await setup();
		await expect.element(password).toHaveAttribute('autocomplete', 'current-password');

		await rerender({ autocomplete: 'new-password' });

		await expect.element(password).toHaveAttribute('autocomplete', 'new-password');
	});

	it('is never spell-checked, capitalized or corrected, hidden or shown', async () => {
		const { password, toggle } = await setup();

		for (const shown of [false, true]) {
			if (shown) await userEvent.click(toggle);
			expect(inputOf(password).spellcheck).toBe(false);
			await expect.element(password).toHaveAttribute('autocapitalize', 'none');
			await expect.element(password).toHaveAttribute('autocorrect', 'off');
		}
	});

	describe('show button', () => {
		it('is a toggle button, not pressed, that submits nothing and controls the input', async () => {
			const { password, toggle } = await setup();

			await expect.element(toggle).toHaveAttribute('type', 'button');
			await expect.element(toggle).toHaveAttribute('aria-pressed', 'false');
			await expect
				.element(toggle)
				.toHaveAttribute('aria-controls', password.element().getAttribute('id'));
		});

		it('shows the password as text, keeping its name, its value and focus', async () => {
			const { password, toggle, onchange } = await setup({ value: 'hunter22' });

			await userEvent.click(toggle);

			const shown = page.getByRole('textbox', { name: 'Password' });
			await expect.element(shown).toHaveValue('hunter22');
			await expect.element(shown).toHaveAttribute('type', 'text');
			await expect.element(toggle).toHaveAttribute('aria-pressed', 'true');
			await expect.element(toggle).toHaveAccessibleName('Show password');
			await expect.element(toggle).toHaveFocus();
			expect(shown.element()).toBe(password.element());
			expect(onchange).not.toHaveBeenCalled();
		});

		it('hides the password again when pressed a second time', async () => {
			const { password, toggle } = await setup({ value: 'hunter22' });

			await userEvent.click(toggle);
			await userEvent.click(toggle);

			await expect.element(password).toHaveAttribute('type', 'password');
			await expect.element(toggle).toHaveAttribute('aria-pressed', 'false');
		});

		it('follows the field in the tab order, and toggles with Space and Enter', async () => {
			const { password, toggle } = await setup();
			await focusByTab(password);

			await userEvent.tab();
			await expect.element(toggle).toHaveFocus();

			await userEvent.keyboard(' ');
			await expect.element(password).toHaveAttribute('type', 'text');

			await userEvent.keyboard('{Enter}');
			await expect.element(password).toHaveAttribute('type', 'password');
		});

		it('keeps the password out of every attribute while it shows', async () => {
			const { password, toggle, root } = await setup();
			await password.fill('hunter22');

			await userEvent.click(toggle);

			await expect.element(password).toHaveAttribute('type', 'text');
			expectNotInAttributes(root(), 'hunter22');
		});

		it('draws an eye, struck through while the password shows, hidden from assistive technology', async () => {
			const { toggle, icon } = await setup();
			/** How far the icon's strokes run in all, which a strike through the eye lengthens. */
			const strokeLength = () =>
				[...icon().querySelectorAll<SVGGeometryElement>('path, line, polyline')].reduce(
					(total, shape) => total + shape.getTotalLength(),
					0
				);
			const hidden = { markup: icon().innerHTML, length: strokeLength() };

			await userEvent.click(toggle);
			expect(icon().innerHTML).not.toBe(hidden.markup);
			expect(strokeLength()).toBeGreaterThan(hidden.length);

			await userEvent.click(toggle);
			expect(icon().innerHTML).toBe(hidden.markup);
			expect(icon()).toHaveAttribute('aria-hidden', 'true');
		});

		it('writes the visibility back through bind:visible', async () => {
			let visible: boolean | undefined = false;
			await render(PasswordField, {
				label: 'Password',
				showLabel: 'Show password',
				get visible() {
					return visible;
				},
				set visible(next) {
					visible = next;
				}
			});

			await userEvent.click(page.getByRole('button', { name: 'Show password' }));

			expect(visible).toBe(true);
		});

		it('follows a new visibility from the parent', async () => {
			const { password, toggle, rerender } = await setup();

			await rerender({ visible: true });

			await expect.element(password).toHaveAttribute('type', 'text');
			await expect.element(toggle).toHaveAttribute('aria-pressed', 'true');
		});

		it('is absent without a show label, leaving the field masked', async () => {
			const { password } = await setup({ value: 'hunter22', showLabel: undefined });

			await expect.element(password).toHaveAttribute('type', 'password');
			await expect.element(page.getByRole('button')).not.toBeInTheDocument();
		});

		it('still shows the password of a read-only field', async () => {
			const { password, toggle } = await setup({ value: 'hunter22', readonly: true });

			await userEvent.click(toggle);

			await expect.element(password).toHaveAttribute('type', 'text');
			await expect.element(password).toHaveAttribute('readonly');
		});

		it('sits inside the field at its end, on top and clear of the text', async () => {
			const { password, toggle } = await setup({ value: 'hunter22' });
			const field = rect(password.element());
			const button = rect(toggle.element());

			expect(isOnTopWithin(toggle.element())).toBe(true);
			expect(button.right).toBeLessThan(field.right);
			expect(button.left).toBeGreaterThan(field.left + field.width / 2);
			expect(button.top).toBeGreaterThan(field.top);
			expect(button.bottom).toBeLessThan(field.bottom);
			const paddingEnd = parseFloat(getComputedStyle(password.element()).paddingInlineEnd);
			expect(field.right - paddingEnd).toBeLessThanOrEqual(button.left);
		});

		it('is a target of at least 24 by 24 pixels, as WCAG 2.5.8 asks', async () => {
			const { toggle } = await setup();
			expectMinimumTarget(toggle.element());
		});

		it('tints with the accent on hover', async () => {
			overrideAccent();
			const { toggle } = await setup();

			await expectAccentHoverTint(toggle);
		});

		it('draws a focus ring in the accent color when focused', async () => {
			overrideAccent();
			const { password, toggle } = await setup();
			await focusByTab(password);

			await userEvent.tab();

			expectAccentFocusRing(toggle.element());
		});

		it('is drawn in the muted color at the icon size', async () => {
			const { toggle } = await setup();
			overrideToken('--ui-color-fg-muted', 'oklch(55% 0.05 250)');
			overrideToken('--ui-icon-size', '24px');

			expect(getComputedStyle(toggle.element()).color).toBe('oklch(0.55 0.05 250)');
			expect(rect(toggle.element().querySelector('svg')!).width).toBe(24);
		});
	});

	it('leaves the end of the field to the text without a show button', async () => {
		const { password } = await setup({ showLabel: undefined });
		overrideToken('--ui-space-3', '20px');

		expect(getComputedStyle(password.element()).paddingInlineEnd).toBe('20px');
	});

	it('puts the label above the input, both at the start', async () => {
		const { password, root } = await setup();
		const label = textRect(labelText().element());

		expect(label.left).toBeCloseTo(rect(root()).left, 0);
		expect(rect(password.element()).left).toBeCloseTo(rect(root()).left, 0);
		expect(rect(password.element()).top).toBeGreaterThanOrEqual(label.bottom);
	});

	it('mirrors its layout in right-to-left text', async () => {
		rightToLeftPage();
		const { password, toggle, root } = await setup({ value: 'abc' });
		const label = textRect(labelText().element());
		const field = rect(password.element());
		const style = getComputedStyle(password.element());

		expect(label.right).toBeCloseTo(rect(root()).right, 0);
		expect(label.left).toBeGreaterThan(rect(root()).left);
		expect(style.direction).toBe('rtl');
		expect(rect(toggle.element()).left).toBeGreaterThan(field.left);
		expect(rect(toggle.element()).right).toBeLessThan(field.left + field.width / 2);
		expect(parseFloat(style.paddingLeft)).toBeGreaterThan(parseFloat(style.paddingRight));
	});

	describe('disabled', () => {
		it('takes the field and its show button out of the tab order, and tells assistive technology', async () => {
			const { password, toggle } = await setup({ disabled: true });
			addToBody('<button type="button">After</button>');

			await focusByTab(page.getByRole('button', { name: 'After' }));

			await expect.element(password).toBeDisabled();
			await expect.element(toggle).toBeDisabled();
		});

		it('fades out, show button and all, with a not-allowed cursor', async () => {
			const { password, toggle } = await setup({ disabled: true });
			overrideToken('--ui-opacity-disabled', '0.3');
			const control = password.element().parentElement!;

			expect(getComputedStyle(control).opacity).toBe('0.3');
			expect(control.contains(toggle.element())).toBe(true);
			expect(getComputedStyle(password.element()).cursor).toBe('not-allowed');
			expect(getComputedStyle(toggle.element()).cursor).toBe('not-allowed');
		});
	});

	it('draws the input bordered in the border color on the background', async () => {
		const { password } = await setup();
		overrideToken('--ui-color-border', 'oklch(60% 0.1 30)');
		overrideToken('--ui-color-bg', 'oklch(98% 0.01 90)');
		overrideToken('--ui-radius-md', '9px');
		overrideToken('--ui-border-width', '3px');

		const style = getComputedStyle(password.element());
		expect(style.borderTopStyle).toBe('solid');
		expect(style.borderTopWidth).toBe('3px');
		expect(style.borderTopColor).toBe('oklch(0.6 0.1 30)');
		expect(style.backgroundColor).toBe('oklch(0.98 0.01 90)');
		expect(style.borderTopLeftRadius).toBe('9px');
	});

	it('shows a focus ring in the accent color when focused', async () => {
		const { password } = await setup();
		overrideAccent();
		overrideToken('--ui-focus-ring-width', '4px');
		overrideToken('--ui-border-width', '3px');
		expect(getComputedStyle(password.element()).outlineStyle).toBe('none');

		await focusByTab(password);

		expectAccentFocusRing(password.element());
		const style = getComputedStyle(password.element());
		expect(style.outlineWidth).toBe('4px');
		expect(style.outlineOffset).toBe('3px');
	});

	it('takes the surrounding font, in the label and the input', async () => {
		const wrapper = fontWrapper();
		await render(PasswordField, { target: wrapper, props: { label: 'Password' } });

		expect(fontOf(labelText().element())).toEqual(fontOf(wrapper));
		expect(fontOf(passwordField().element())).toEqual(fontOf(wrapper));
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const { password, root } = await setup();
		overrideToken('--ui-space-1', '7px');
		overrideToken('--ui-space-2', '13px');
		overrideToken('--ui-space-3', '20px');
		overrideToken('--ui-icon-size', '16px');
		overrideToken('--ui-color-fg', 'oklch(40% 0.1 300)');

		const input = getComputedStyle(password.element());
		expect(input.paddingInlineStart).toBe('20px');
		expect(input.paddingInlineEnd).toBe(`${7 * 3 + 16}px`);
		expect(input.paddingBlockStart).toBe('13px');
		expect(input.paddingBlockEnd).toBe('13px');
		expect(getComputedStyle(root()).rowGap).toBe('7px');
		expect(getComputedStyle(labelText().element()).color).toBe('oklch(0.4 0.1 300)');
		expect(input.color).toBe('oklch(0.4 0.1 300)');
	});

	it('is at least the field width', async () => {
		const { root } = await setup();
		overrideToken('--ui-field-min-inline-size', '30rem');

		expect(rect(root()).width).toBe(480);
	});
});

describe('PasswordField attributes', () => {
	it('puts class and style on the root, alongside its own class', async () => {
		const { password, root } = await setup({
			class: ['wide', { hidden: false }],
			style: 'width: 30rem'
		});

		expect(root()).toHaveClass('password-field', 'wide');
		expect(root()).not.toHaveClass('hidden');
		expect(getComputedStyle(root()).width).toBe('480px');
		await expect.element(password).not.toHaveClass('wide');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.block { display: block }</style>');
		const { root } = await setup({ class: 'block' });

		expect(getComputedStyle(root()).display).toBe('block');
	});

	it('passes other attributes to the input only', async () => {
		const { password, root } = await setup({
			placeholder: 'At least 12 characters',
			'data-testid': 'password'
		});

		await expect.element(password).toHaveAttribute('placeholder', 'At least 12 characters');
		await expect.element(password).toHaveAttribute('data-testid', 'password');
		expect(root().querySelectorAll('[data-testid]')).toHaveLength(1);
	});

	it('binds ref to the input', async () => {
		let ref: HTMLInputElement | null | undefined;
		await render(PasswordField, {
			label: 'Password',
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(passwordField().element());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<PasswordFieldProps>[] = [
			// @ts-expect-error `type` is owned.
			{ type: 'text' },
			// @ts-expect-error `role` is owned.
			{ role: 'textbox' },
			// @ts-expect-error `aria-invalid` is owned.
			{ 'aria-invalid': 'true' },
			// @ts-expect-error `spellcheck` is owned.
			{ spellcheck: true },
			// @ts-expect-error `autocapitalize` is owned.
			{ autocapitalize: 'on' },
			// @ts-expect-error `autocorrect` is owned.
			{ autocorrect: 'on' }
		];
		await setup(Object.assign({}, ...owned) as Partial<PasswordFieldProps>);
		const password = passwordField();

		await expect.element(password).toHaveAttribute('type', 'password');
		await expect.element(password).not.toHaveAttribute('role');
		await expect.element(password).not.toHaveAttribute('aria-invalid');
		expect(inputOf(password).spellcheck).toBe(false);
		await expect.element(password).toHaveAttribute('autocapitalize', 'none');
		await expect.element(password).toHaveAttribute('autocorrect', 'off');
	});

	it('uses a consumer id for the input, keeping the label and show button linked', async () => {
		const { password, toggle } = await setup({ id: 'account-password' });

		await expect.element(password).toHaveAttribute('id', 'account-password');
		await expect.element(password).toHaveAccessibleName('Password');
		await expect.element(toggle).toHaveAttribute('aria-controls', 'account-password');
		await userEvent.click(labelText());
		await expect.element(password).toHaveFocus();
	});

	it('calls a consumer oninput before reporting the change', async () => {
		const oninput = vi.fn();
		const { password, onchange } = await setup({ oninput });
		await focusByTab(password);

		await userEvent.keyboard('a');

		expect(oninput).toHaveBeenCalledExactlyOnceWith(expect.any(Event));
		expect(onchange).toHaveBeenCalledExactlyOnceWith('a');
		expect(oninput.mock.invocationCallOrder[0]).toBeLessThan(onchange.mock.invocationCallOrder[0]);
	});

	it('passes through handlers it does not use', async () => {
		const onfocus = vi.fn();
		const { password } = await setup({ onfocus });

		await focusByTab(password);

		expect(onfocus).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
	});
});

describe('PasswordField in a form', () => {
	async function setupInForm(props: Partial<ComponentProps<typeof PasswordField>> = {}) {
		const { form, onsubmit } = formOnPage();
		const onchange = vi.fn();
		const { unmount, rerender } = await render(PasswordField, {
			target: form,
			props: {
				label: 'Password',
				name: 'password',
				showLabel: 'Show password',
				onchange,
				...props
			}
		});
		addFormButtons(form, 'reset', 'submit');
		const password = passwordField();
		const toggle = page.getByRole('button', { name: 'Show password' });
		const entries = () => formEntries(form);
		return { form, password, toggle, onchange, onsubmit, entries, unmount, rerender };
	}

	it.each<[string, { description?: string; error?: string }, string, boolean]>([
		[
			'description and error',
			{ description: 'At least 12 characters.', error: 'That password is too short.' },
			'At least 12 characters. That password is too short.',
			true
		],
		[
			'description only',
			{ description: 'At least 12 characters.' },
			'At least 12 characters.',
			false
		],
		['error only', { error: 'That password is too short.' }, 'That password is too short.', true]
	])('links the %s to the field', async (_, props, description, invalid) => {
		const { password } = await setupInForm(props);

		await expectFieldMessages(password, props, description, invalid);
	});

	it('links and marks an error that arrives after mount, and unlinks it once cleared', async () => {
		const { password, rerender } = await setupInForm();
		await expect.element(password).not.toHaveAttribute('aria-invalid');

		await rerender({ error: 'That password is too short.' });

		await expect.element(password).toHaveAccessibleDescription('That password is too short.');
		await expect.element(password).toHaveAttribute('aria-invalid', 'true');

		await rerender({ error: undefined });

		await expect.element(password).not.toHaveAttribute('aria-describedby');
		await expect.element(password).not.toHaveAttribute('aria-invalid');
	});

	it('adds a consumer aria-describedby after the description and error', async () => {
		addToBody('<p id="tips">A passphrase of four words is easy to remember.</p>');
		const { password } = await setupInForm({
			description: 'At least 12 characters.',
			error: 'That password is too short.',
			'aria-describedby': 'tips'
		});

		await expect
			.element(password)
			.toHaveAccessibleDescription(
				'At least 12 characters. That password is too short. A passphrase of four words is easy to remember.'
			);
	});

	it('renders no description or error, and is neither described nor invalid, without them', async () => {
		const { password } = await setupInForm();

		await expect.element(password).not.toHaveAttribute('aria-describedby');
		await expect.element(password).not.toHaveAttribute('aria-invalid');
		await expect.element(page.getByRole('paragraph')).not.toBeInTheDocument();
	});

	it('renders the label, description, input and error in that order', async () => {
		const { password } = await setupInForm({
			description: 'At least 12 characters.',
			error: 'That password is too short.'
		});

		expectInDocumentOrder(
			labelText(),
			page.getByText('At least 12 characters.'),
			password,
			page.getByText('That password is too short.')
		);
	});

	it('draws the description muted and the error and the invalid border in the danger color', async () => {
		const { password } = await setupInForm({
			description: 'At least 12 characters.',
			error: 'That password is too short.'
		});
		overrideToken('--ui-color-fg-muted', 'oklch(55% 0.05 250)');
		overrideToken('--ui-color-danger', 'oklch(50% 0.2 30)');

		expect(getComputedStyle(page.getByText('At least 12 characters.').element()).color).toBe(
			'oklch(0.55 0.05 250)'
		);
		expect(getComputedStyle(page.getByText('That password is too short.').element()).color).toBe(
			'oklch(0.5 0.2 30)'
		);
		expect(getComputedStyle(password.element()).borderTopColor).toBe('oklch(0.5 0.2 30)');
	});

	it('submits its value under its name, from the input itself', async () => {
		const { form, entries } = await setupInForm({ value: 'hunter22' });

		expect(entries()).toEqual([['password', 'hunter22']]);
		expect(form.querySelectorAll('input[type="hidden"]')).toHaveLength(0);
	});

	it('submits an empty string while empty', async () => {
		const { entries } = await setupInForm();

		expect(entries()).toEqual([['password', '']]);
	});

	it('submits typed text without writing it into any attribute', async () => {
		const { form, password, entries } = await setupInForm();

		await password.fill('hunter22');

		expect(entries()).toEqual([['password', 'hunter22']]);
		expectNotInAttributes(form, 'hunter22');
	});

	it('submits the same value while the password shows', async () => {
		const { password, toggle, entries } = await setupInForm();
		await password.fill('hunter22');

		await userEvent.click(toggle);

		expect(entries()).toEqual([['password', 'hunter22']]);
	});

	it('submits nothing when disabled', async () => {
		const { entries } = await setupInForm({ value: 'hunter22', disabled: true });

		expect(entries()).toEqual([]);
	});

	it('submits the form on Enter, as a native input does', async () => {
		const { password, onsubmit } = await setupInForm();
		await focusByTab(password);

		await userEvent.keyboard('hunter22{Enter}');

		expect(onsubmit).toHaveBeenCalledExactlyOnceWith(expect.any(SubmitEvent));
	});

	it('does not submit the form from the show button', async () => {
		const { toggle, onsubmit } = await setupInForm();

		await userEvent.click(toggle);

		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('hides a shown password when the form submits, before the form’s own listeners run', async () => {
		const { form, password, toggle, onsubmit } = await setupInForm({ value: 'hunter22' });
		const typeAtSubmit = vi.fn();
		form.addEventListener('submit', () => {
			typeAtSubmit(inputOf(password).type);
		});
		await userEvent.click(toggle);
		await userEvent.click(password);

		await userEvent.keyboard('{Enter}');

		expect(onsubmit).toHaveBeenCalledExactlyOnceWith(expect.any(SubmitEvent));
		expect(typeAtSubmit).toHaveBeenCalledExactlyOnceWith('password');
		await expect.element(toggle).toHaveAttribute('aria-pressed', 'false');
	});

	it('writes the hidden state back through bind:visible when the form submits', async () => {
		const { form } = formOnPage();
		let visible: boolean | undefined = true;
		await render(PasswordField, {
			target: form,
			props: {
				label: 'Password',
				get visible() {
					return visible;
				},
				set visible(next) {
					visible = next;
				}
			}
		});
		addFormButtons(form, 'submit');

		await userEvent.click(page.getByRole('button', { name: 'Submit' }));

		expect(visible).toBe(false);
	});

	it('keeps the password shown when another form submits', async () => {
		const { password, toggle } = await setupInForm();
		const other = formOnPage();
		addFormButtons(other.form, 'submit');
		await userEvent.click(toggle);

		await userEvent.click(page.getByRole('button', { name: 'Submit' }).last());

		expect(other.onsubmit).toHaveBeenCalledExactlyOnceWith(expect.any(SubmitEvent));
		await expect.element(password).toHaveAttribute('type', 'text');
	});

	it('stops listening for submits once unmounted', async () => {
		const { form, onsubmit } = formOnPage();
		const setVisible = vi.fn();
		const { unmount } = await render(PasswordField, {
			target: form,
			props: {
				label: 'Password',
				get visible() {
					return true;
				},
				set visible(next) {
					setVisible(next);
				}
			}
		});
		addFormButtons(form, 'submit');
		const input = inputOf(passwordField());
		await unmount();
		input.hidden = true;
		form.append(input);

		await userEvent.click(page.getByRole('button', { name: 'Submit' }));

		expect(onsubmit).toHaveBeenCalledExactlyOnceWith(expect.any(SubmitEvent));
		expect(setVisible).not.toHaveBeenCalled();
	});

	it('hides a shown password when its form submits inside a shadow root', async () => {
		const { target } = shadowTarget();
		const form = target.appendChild(document.createElement('form'));
		const typeAtSubmit = vi.fn();
		form.addEventListener('submit', (event) => {
			event.preventDefault();
			typeAtSubmit(inputOf(passwordField()).type);
		});
		await render(PasswordField, {
			target: form,
			props: { label: 'Password', showLabel: 'Show password', visible: true }
		});
		addFormButtons(form, 'submit');

		await userEvent.click(page.getByRole('button', { name: 'Submit' }));

		expect(typeAtSubmit).toHaveBeenCalledExactlyOnceWith('password');
		await expect
			.element(page.getByRole('button', { name: 'Show password' }))
			.toHaveAttribute('aria-pressed', 'false');
	});

	it('blocks submission while required and empty, with the browser’s message on the input', async () => {
		const { form, password } = await setupInForm({ required: true });
		expect(form.checkValidity()).toBe(false);
		expect(inputOf(password).validity.valueMissing).toBe(true);

		await password.fill('hunter22');

		expect(form.checkValidity()).toBe(true);
	});

	it('checks constraints a consumer puts on the input', async () => {
		const { form, password } = await setupInForm({ minlength: 8 });

		await password.fill('hunter2');
		expect(inputOf(password).validity.tooShort).toBe(true);
		expect(form.checkValidity()).toBe(false);

		await password.fill('hunter22');
		expect(form.checkValidity()).toBe(true);
	});

	it('does not block submission because of an error', async () => {
		const { form } = await setupInForm({ error: 'That password is too short.' });

		expect(form.checkValidity()).toBe(true);
	});

	it('restores the initial value on reset and reports the change', async () => {
		const { password, onchange, entries } = await setupInForm({ value: 'hunter22' });
		await password.fill('swordfish');
		onchange.mockClear();

		await clickReset();

		await expect.element(password).toHaveValue('hunter22');
		await expect.poll(entries).toEqual([['password', 'hunter22']]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith('hunter22');
	});

	it('hides a shown password on reset', async () => {
		const { password, toggle } = await setupInForm();
		await password.fill('hunter22');
		await userEvent.click(toggle);
		await expect.element(password).toHaveAttribute('type', 'text');

		await clickReset();

		await expect.element(password).toHaveAttribute('type', 'password');
		await expect.element(toggle).toHaveAttribute('aria-pressed', 'false');
		await expect.element(password).toHaveValue('');
	});

	it('keeps a value set by the parent through a reset with nothing changed', async () => {
		const { password, onchange, entries } = await setupInForm({ value: 'hunter22' });

		await clickReset();
		await afterReset();

		await expect.element(password).toHaveValue('hunter22');
		expect(entries()).toEqual([['password', 'hunter22']]);
		expect(onchange).not.toHaveBeenCalled();
	});

	it('stops listening for resets once unmounted', async () => {
		const { form, password, onchange, unmount } = await setupInForm();
		await password.fill('hunter22');
		onchange.mockClear();
		const input = inputOf(password);
		await unmount();
		input.hidden = true;
		form.append(input);

		await clickReset();
		await afterReset();

		expect(onchange).not.toHaveBeenCalled();
	});

	it('ignores a reset that was cancelled', async () => {
		const { form, password, onchange } = await setupInForm();
		await password.fill('hunter22');
		onchange.mockClear();
		form.addEventListener('reset', (event) => {
			event.preventDefault();
		});

		await clickReset();
		await afterReset();

		await expect.element(password).toHaveValue('hunter22');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('submits to, resets with, and hides on submitting the form named by form, from outside it', async () => {
		const { form, entries, onsubmit } = await setupInForm({ value: 'hunter22' });
		form.id = 'account';
		const outside = addToBody('<div></div>') as HTMLElement;
		const onchange = vi.fn();
		await render(PasswordField, {
			target: outside,
			props: {
				label: 'Confirm',
				name: 'confirm',
				form: 'account',
				showLabel: 'Show confirmation',
				onchange
			}
		});
		const confirm = page.getByLabelText('Confirm', { exact: true });
		await confirm.fill('hunter22');
		expect(entries()).toEqual([
			['password', 'hunter22'],
			['confirm', 'hunter22']
		]);
		await userEvent.click(page.getByRole('button', { name: 'Show confirmation' }));
		await expect.element(confirm).toHaveAttribute('type', 'text');

		await userEvent.click(page.getByRole('button', { name: 'Submit' }));
		expect(onsubmit).toHaveBeenCalledExactlyOnceWith(expect.any(SubmitEvent));
		await expect.element(confirm).toHaveAttribute('type', 'password');
		onchange.mockClear();

		await clickReset();
		await afterReset();

		await expect.element(confirm).toHaveValue('');
		expect(onchange).toHaveBeenCalledExactlyOnceWith('');
	});
});
