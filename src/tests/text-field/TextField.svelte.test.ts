import type { ComponentProps } from 'svelte';
import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import { page, userEvent, type Locator } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { TextField, type TextFieldProps } from '#lib';
import { addToBody } from '../fixtures/add-to-body.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { focusByTab } from '../fixtures/focus.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import {
	addFormButtons,
	afterReset,
	clickReset,
	expectFieldMessages,
	expectInDocumentOrder,
	formEntries,
	formOnPage
} from '../fixtures/form.js';
import { rect, textRect } from '../fixtures/rect.js';
import { overrideToken } from '../fixtures/tokens.js';

async function setup(props: Partial<ComponentProps<typeof TextField>> = {}) {
	const onchange = vi.fn();
	const result = await render(TextField, { label: 'Email', onchange, ...props });
	const email = page.getByRole('textbox', { name: 'Email' });
	const root = () => email.element().closest('.text-field')!;
	return { ...result, email, onchange, root };
}

const inputOf = (field: Locator) => field.element() as HTMLInputElement;

describe('TextField', () => {
	it('is an empty native text input named by its label', async () => {
		const { email } = await setup();

		await expect.element(email).toHaveAccessibleName('Email');
		await expect.element(email).toHaveValue('');
		await expect.element(email).toHaveAttribute('type', 'text');
		await expect.element(email).not.toHaveAttribute('role');
		await expect.element(page.getByText('Email')).toBeVisible();
	});

	it('shows its value', async () => {
		const { email } = await setup({ value: 'ada@example.com' });

		await expect.element(email).toHaveValue('ada@example.com');
	});

	it('is in the tab order', async () => {
		const { email } = await setup();

		await focusByTab(email);
	});

	it('focuses the input when its label is clicked', async () => {
		const { email } = await setup();

		await userEvent.click(page.getByText('Email'));

		await expect.element(email).toHaveFocus();
	});

	it('takes typed text, reporting each change', async () => {
		const { email, onchange } = await setup();
		await focusByTab(email);

		await userEvent.keyboard('ad');

		await expect.element(email).toHaveValue('ad');
		expect(onchange.mock.calls).toEqual([['a'], ['ad']]);
	});

	it('reports deleted text', async () => {
		const { email, onchange } = await setup({ value: 'ada' });
		await focusByTab(email);

		await userEvent.keyboard('{End}{Backspace}');

		await expect.element(email).toHaveValue('ad');
		expect(onchange).toHaveBeenCalledExactlyOnceWith('ad');
	});

	it('does not report typing that leaves the value as it was', async () => {
		const { email, onchange } = await setup({ value: 'a' });
		await focusByTab(email);

		await userEvent.keyboard('{End}{Shift>}{Home}{/Shift}a');

		await expect.element(email).toHaveValue('a');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('writes the new value back through bind:value', async () => {
		let value: string | undefined = '';
		await render(TextField, {
			label: 'Email',
			get value() {
				return value;
			},
			set value(next) {
				value = next;
			}
		});

		await page.getByRole('textbox').fill('ada@example.com');

		expect(value).toBe('ada@example.com');
	});

	it('follows a new value from the parent without reporting it', async () => {
		const { email, rerender, onchange } = await setup();

		await rerender({ value: 'ada@example.com' });

		await expect.element(email).toHaveValue('ada@example.com');
		expect(onchange).not.toHaveBeenCalled();
	});

	it.each<[TextFieldProps['type'], 'textbox' | 'searchbox']>([
		['email', 'textbox'],
		['tel', 'textbox'],
		['url', 'textbox'],
		['search', 'searchbox']
	])('is a native %s input when given that type', async (type, role) => {
		// The types that hold text, and no others, such as checkbox or number.
		expectTypeOf<NonNullable<TextFieldProps['type']>>().toEqualTypeOf<
			'text' | 'email' | 'password' | 'search' | 'tel' | 'url'
		>();
		await render(TextField, { label: 'Contact', type });
		const field = page.getByRole(role, { name: 'Contact' });

		await expect.element(field).toHaveAttribute('type', type);
	});

	it('hides typed text as a password input', async () => {
		const onchange = vi.fn();
		await render(TextField, { label: 'Password', type: 'password', onchange });
		const password = page.getByLabelText('Password');

		await password.fill('secret');

		await expect.element(password).toHaveAttribute('type', 'password');
		await expect.element(password).toHaveValue('secret');
		expect(onchange).toHaveBeenCalledExactlyOnceWith('secret');
	});

	it('takes focus but no typing when read-only, and still submits', async () => {
		const { form } = formOnPage();
		const onchange = vi.fn();
		await render(TextField, {
			target: form,
			props: { label: 'Email', name: 'email', value: 'ada@example.com', readonly: true, onchange }
		});
		const email = page.getByRole('textbox', { name: 'Email' });
		await focusByTab(email);

		await userEvent.keyboard('{End}x');

		await expect.element(email).toHaveAttribute('readonly');
		await expect.element(email).toHaveValue('ada@example.com');
		expect(onchange).not.toHaveBeenCalled();
		expect(formEntries(form)).toEqual([['email', 'ada@example.com']]);
	});

	it('leaves Tab to the browser', async () => {
		const { email } = await setup();
		addToBody('<button type="button">After</button>');
		await focusByTab(email);

		await userEvent.tab();

		await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
	});

	it('puts the label above the input, both at the start', async () => {
		const { email, root } = await setup();
		const label = textRect(page.getByText('Email').element());

		expect(label.left).toBeCloseTo(rect(root()).left, 0);
		expect(rect(email.element()).left).toBeCloseTo(rect(root()).left, 0);
		expect(rect(email.element()).top).toBeGreaterThanOrEqual(label.bottom);
	});

	it('mirrors its layout in right-to-left text', async () => {
		rightToLeftPage();
		const { email, root } = await setup({ value: 'abc' });
		const label = textRect(page.getByText('Email').element());

		expect(label.right).toBeCloseTo(rect(root()).right, 0);
		expect(label.left).toBeGreaterThan(rect(root()).left);
		expect(getComputedStyle(email.element()).direction).toBe('rtl');
	});

	describe('disabled', () => {
		it('is out of the tab order and tells assistive technology', async () => {
			const { email } = await setup({ disabled: true });
			addToBody('<button type="button">After</button>');

			await focusByTab(page.getByRole('button', { name: 'After' }));

			await expect.element(email).toBeDisabled();
		});

		it('fades out', async () => {
			const { email } = await setup({ disabled: true });
			overrideToken('--ui-opacity-disabled', '0.3');

			expect(getComputedStyle(email.element()).opacity).toBe('0.3');
		});

		it('shows a not-allowed cursor', async () => {
			const { email } = await setup({ disabled: true });

			expect(getComputedStyle(email.element()).cursor).toBe('not-allowed');
		});
	});

	it('draws the input bordered in the border color on the background', async () => {
		const { email } = await setup();
		overrideToken('--ui-color-border', 'oklch(60% 0.1 30)');
		overrideToken('--ui-color-bg', 'oklch(98% 0.01 90)');
		overrideToken('--ui-radius-md', '9px');
		overrideToken('--ui-border-width', '3px');

		const style = getComputedStyle(email.element());
		expect(style.borderTopStyle).toBe('solid');
		expect(style.borderTopWidth).toBe('3px');
		expect(style.borderTopColor).toBe('oklch(0.6 0.1 30)');
		expect(style.backgroundColor).toBe('oklch(0.98 0.01 90)');
		expect(style.borderTopLeftRadius).toBe('9px');
	});

	it('shows a focus ring in the accent color when focused', async () => {
		const { email } = await setup();
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
		overrideToken('--ui-focus-ring-width', '4px');
		overrideToken('--ui-border-width', '3px');
		expect(getComputedStyle(email.element()).outlineStyle).toBe('none');

		await focusByTab(email);

		const style = getComputedStyle(email.element());
		expect(style.outlineStyle).toBe('solid');
		expect(style.outlineColor).toBe('oklch(0.5 0.2 140)');
		expect(style.outlineWidth).toBe('4px');
		expect(style.outlineOffset).toBe('3px');
	});

	it('takes the surrounding font, in the label and the input', async () => {
		const wrapper = fontWrapper();
		await render(TextField, { target: wrapper, props: { label: 'Email' } });

		expect(fontOf(page.getByText('Email').element())).toEqual(fontOf(wrapper));
		expect(fontOf(page.getByRole('textbox').element())).toEqual(fontOf(wrapper));
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const { email, root } = await setup();
		overrideToken('--ui-space-1', '7px');
		overrideToken('--ui-space-2', '13px');
		overrideToken('--ui-space-3', '20px');
		overrideToken('--ui-color-fg', 'oklch(40% 0.1 300)');

		const input = getComputedStyle(email.element());
		expect(input.paddingInlineStart).toBe('20px');
		expect(input.paddingInlineEnd).toBe('20px');
		expect(input.paddingBlockStart).toBe('13px');
		expect(input.paddingBlockEnd).toBe('13px');
		expect(getComputedStyle(root()).rowGap).toBe('7px');
		expect(getComputedStyle(page.getByText('Email').element()).color).toBe('oklch(0.4 0.1 300)');
		expect(input.color).toBe('oklch(0.4 0.1 300)');
	});

	it('is at least the field width', async () => {
		const { root } = await setup();
		overrideToken('--ui-field-min-inline-size', '30rem');

		expect(rect(root()).width).toBe(480);
	});
});

describe('TextField attributes', () => {
	it('puts class and style on the root, alongside its own class', async () => {
		const { email, root } = await setup({
			class: ['wide', { hidden: false }],
			style: 'width: 30rem'
		});

		expect(root()).toHaveClass('text-field', 'wide');
		expect(root()).not.toHaveClass('hidden');
		expect(getComputedStyle(root()).width).toBe('480px');
		await expect.element(email).not.toHaveClass('wide');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.block { display: block }</style>');
		const { root } = await setup({ class: 'block' });

		expect(getComputedStyle(root()).display).toBe('block');
	});

	it('passes other attributes to the input only', async () => {
		const { email, root } = await setup({
			name: 'email',
			placeholder: 'you@example.com',
			autocomplete: 'email',
			'data-testid': 'email'
		});

		await expect.element(email).toHaveAttribute('placeholder', 'you@example.com');
		await expect.element(email).toHaveAttribute('autocomplete', 'email');
		await expect.element(email).toHaveAttribute('data-testid', 'email');
		expect(root()).not.toHaveAttribute('data-testid');
		expect(root().querySelector('input[type="hidden"]')).not.toHaveAttribute('data-testid');
	});

	it('binds ref to the input', async () => {
		let ref: HTMLInputElement | null | undefined;
		await render(TextField, {
			label: 'Email',
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('textbox').element());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<TextFieldProps>[] = [
			// @ts-expect-error `role` is owned.
			{ role: 'combobox' },
			// @ts-expect-error `aria-invalid` is owned.
			{ 'aria-invalid': 'true' }
		];
		await setup(Object.assign({}, ...owned) as Partial<TextFieldProps>);
		const email = page.getByRole('textbox', { name: 'Email' });

		await expect.element(email).not.toHaveAttribute('role');
		await expect.element(email).not.toHaveAttribute('aria-invalid');
	});

	it('uses a consumer id for the input, keeping the label linked', async () => {
		const { email } = await setup({ id: 'contact' });

		await expect.element(email).toHaveAttribute('id', 'contact');
		await expect.element(email).toHaveAccessibleName('Email');
		await userEvent.click(page.getByText('Email'));
		await expect.element(email).toHaveFocus();
	});

	it('calls a consumer oninput before reporting the change', async () => {
		const oninput = vi.fn();
		const { email, onchange } = await setup({ oninput });
		await focusByTab(email);

		await userEvent.keyboard('a');

		expect(oninput).toHaveBeenCalledExactlyOnceWith(expect.any(Event));
		expect(onchange).toHaveBeenCalledExactlyOnceWith('a');
		expect(oninput.mock.invocationCallOrder[0]).toBeLessThan(onchange.mock.invocationCallOrder[0]);
	});

	it('passes through handlers it does not use', async () => {
		const onfocus = vi.fn();
		const { email } = await setup({ onfocus });

		await focusByTab(email);

		expect(onfocus).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
	});
});

describe('TextField in a form', () => {
	async function setupInForm(props: Partial<ComponentProps<typeof TextField>> = {}) {
		const { form, onsubmit } = formOnPage();
		const onchange = vi.fn();
		const { unmount, rerender } = await render(TextField, {
			target: form,
			props: { label: 'Email', name: 'email', onchange, ...props }
		});
		addFormButtons(form, 'reset', 'submit');
		const email = page.getByRole('textbox', { name: 'Email' });
		const entries = () => formEntries(form);
		return { form, email, onchange, onsubmit, entries, unmount, rerender };
	}

	it.each<[string, { description?: string; error?: string }, string, boolean]>([
		[
			'description and error',
			{ description: 'We never share it.', error: 'Enter an email address.' },
			'We never share it. Enter an email address.',
			true
		],
		['description only', { description: 'We never share it.' }, 'We never share it.', false],
		['error only', { error: 'Enter an email address.' }, 'Enter an email address.', true]
	])('links the %s to the field', async (_, props, description, invalid) => {
		const { email } = await setupInForm(props);

		await expectFieldMessages(email, props, description, invalid);
	});

	it('adds a consumer aria-describedby after the description and error', async () => {
		addToBody('<p id="privacy">Read our privacy policy.</p>');
		const { email } = await setupInForm({
			description: 'We never share it.',
			error: 'Enter an email address.',
			'aria-describedby': 'privacy'
		});

		await expect
			.element(email)
			.toHaveAccessibleDescription(
				'We never share it. Enter an email address. Read our privacy policy.'
			);
	});

	it('renders no description or error, and is neither described nor invalid, without them', async () => {
		const { email } = await setupInForm();

		await expect.element(email).not.toHaveAttribute('aria-describedby');
		await expect.element(email).not.toHaveAttribute('aria-invalid');
		await expect.element(page.getByRole('paragraph')).not.toBeInTheDocument();
	});

	it('renders the label, description, input and error in that order', async () => {
		const { email } = await setupInForm({
			description: 'We never share it.',
			error: 'Enter an email address.'
		});

		expectInDocumentOrder(
			page.getByText('Email', { exact: true }),
			page.getByText('We never share it.'),
			email,
			page.getByText('Enter an email address.')
		);
	});

	it('draws the description muted and the error and the invalid border in the danger color', async () => {
		const { email } = await setupInForm({
			description: 'We never share it.',
			error: 'Enter an email address.'
		});
		overrideToken('--ui-color-fg-muted', 'oklch(55% 0.05 250)');
		overrideToken('--ui-color-danger', 'oklch(50% 0.2 30)');

		expect(getComputedStyle(page.getByText('We never share it.').element()).color).toBe(
			'oklch(0.55 0.05 250)'
		);
		expect(getComputedStyle(page.getByText('Enter an email address.').element()).color).toBe(
			'oklch(0.5 0.2 30)'
		);
		expect(getComputedStyle(email.element()).borderTopColor).toBe('oklch(0.5 0.2 30)');
	});

	it('submits its value under its name', async () => {
		const { entries } = await setupInForm({ value: 'ada@example.com' });

		expect(entries()).toEqual([['email', 'ada@example.com']]);
	});

	it('submits an empty string while empty', async () => {
		const { entries } = await setupInForm();

		expect(entries()).toEqual([['email', '']]);
	});

	it('submits the typed text', async () => {
		const { email, entries } = await setupInForm();

		await email.fill('ada@example.com');

		expect(entries()).toEqual([['email', 'ada@example.com']]);
	});

	it('submits a typed password without writing it into any attribute', async () => {
		const { form } = formOnPage();
		await render(TextField, {
			target: form,
			props: { label: 'Password', name: 'password', type: 'password' }
		});
		const password = page.getByLabelText('Password');

		await password.fill('hunter22');

		expect(formEntries(form)).toEqual([['password', 'hunter22']]);
		const attributes = [...form.querySelectorAll('*')].flatMap((element) =>
			[...element.attributes].map((attribute) => attribute.value)
		);
		expect(attributes.filter((value) => value.includes('hunter22'))).toEqual([]);
	});

	it('keeps a password out of every attribute once shown as text', async () => {
		const { form } = formOnPage();
		const { rerender } = await render(TextField, {
			target: form,
			props: { label: 'Password', name: 'password', type: 'password' }
		});
		await page.getByLabelText('Password').fill('hunter22');

		await rerender({ type: 'text' });

		const shown = page.getByRole('textbox', { name: 'Password' });
		await expect.element(shown).toHaveValue('hunter22');
		expect(formEntries(form)).toEqual([['password', 'hunter22']]);
		const attributes = [...form.querySelectorAll('*')].flatMap((element) =>
			[...element.attributes].map((attribute) => attribute.value)
		);
		expect(attributes.filter((value) => value.includes('hunter22'))).toEqual([]);
	});

	it('restores a password on reset', async () => {
		const { form } = formOnPage();
		const onchange = vi.fn();
		await render(TextField, {
			target: form,
			props: { label: 'Password', name: 'password', type: 'password', onchange }
		});
		addFormButtons(form, 'reset');
		const password = page.getByLabelText('Password');
		await password.fill('hunter22');
		onchange.mockClear();

		await clickReset();

		await expect.element(password).toHaveValue('');
		await expect.poll(() => formEntries(form)).toEqual([['password', '']]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith('');
	});

	it('submits nothing when disabled', async () => {
		const { entries } = await setupInForm({ value: 'ada@example.com', disabled: true });

		expect(entries()).toEqual([]);
	});

	it('submits the form on Enter, as a native text input does', async () => {
		const { email, onsubmit } = await setupInForm();
		await focusByTab(email);

		await userEvent.keyboard('ada{Enter}');

		expect(onsubmit).toHaveBeenCalledExactlyOnceWith(expect.any(SubmitEvent));
	});

	it('blocks submission while required and empty, with the browser’s message on the input', async () => {
		const { form, email } = await setupInForm({ required: true });
		expect(form.checkValidity()).toBe(false);
		expect(inputOf(email).validity.valueMissing).toBe(true);

		await email.fill('ada@example.com');

		expect(form.checkValidity()).toBe(true);
	});

	it('checks constraints a consumer puts on the input', async () => {
		const { form, email } = await setupInForm({ type: 'email', pattern: '.+@example\\.com' });

		await email.fill('ada');
		expect(inputOf(email).validity.typeMismatch).toBe(true);
		expect(form.checkValidity()).toBe(false);

		await email.fill('ada@example.org');
		expect(inputOf(email).validity.patternMismatch).toBe(true);
		expect(form.checkValidity()).toBe(false);

		await email.fill('ada@example.com');
		expect(form.checkValidity()).toBe(true);
	});

	it('links and marks an error that arrives after mount, and unlinks it once cleared', async () => {
		const { email, rerender } = await setupInForm();
		await expect.element(email).not.toHaveAttribute('aria-invalid');

		await rerender({ error: 'Enter an email address.' });

		await expect.element(email).toHaveAccessibleDescription('Enter an email address.');
		await expect.element(email).toHaveAttribute('aria-invalid', 'true');

		await rerender({ error: undefined });

		await expect.element(email).not.toHaveAttribute('aria-describedby');
		await expect.element(email).not.toHaveAttribute('aria-invalid');
	});

	it('does not block submission because of an error', async () => {
		const { form } = await setupInForm({ error: 'Enter an email address.' });

		expect(form.checkValidity()).toBe(true);
	});

	it('restores the initial value on reset and reports the change', async () => {
		const { email, onchange, entries } = await setupInForm({ value: 'ada@example.com' });
		await email.fill('grace@example.com');
		onchange.mockClear();

		await clickReset();

		await expect.element(email).toHaveValue('ada@example.com');
		await expect.poll(entries).toEqual([['email', 'ada@example.com']]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith('ada@example.com');
	});

	it('restores an initially empty field on reset', async () => {
		const { email, onchange, entries } = await setupInForm();
		await email.fill('grace@example.com');
		onchange.mockClear();

		await clickReset();

		await expect.element(email).toHaveValue('');
		await expect.poll(entries).toEqual([['email', '']]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith('');
	});

	it('keeps a value set by the parent through a reset with nothing changed', async () => {
		const { email, onchange, entries } = await setupInForm({ value: 'ada@example.com' });

		await clickReset();
		await afterReset();

		await expect.element(email).toHaveValue('ada@example.com');
		expect(entries()).toEqual([['email', 'ada@example.com']]);
		expect(onchange).not.toHaveBeenCalled();
	});

	it('stops listening for resets once unmounted', async () => {
		const { form, email, onchange, unmount } = await setupInForm();
		await email.fill('grace@example.com');
		onchange.mockClear();
		const input = inputOf(email);
		await unmount();
		input.hidden = true;
		form.append(input);

		await clickReset();
		await afterReset();

		expect(onchange).not.toHaveBeenCalled();
	});

	it('ignores a reset that was cancelled', async () => {
		const { form, email, onchange } = await setupInForm();
		await email.fill('grace@example.com');
		onchange.mockClear();
		form.addEventListener('reset', (event) => {
			event.preventDefault();
		});

		await clickReset();
		await afterReset();

		await expect.element(email).toHaveValue('grace@example.com');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('submits to, and resets with, the form named by form, from outside it', async () => {
		const { form, entries } = await setupInForm({ value: 'ada@example.com' });
		form.id = 'signup';
		const outside = addToBody('<div></div>') as HTMLElement;
		const onchange = vi.fn();
		await render(TextField, {
			target: outside,
			props: { label: 'Name', name: 'name', form: 'signup', onchange }
		});
		const name = page.getByRole('textbox', { name: 'Name' });
		await name.fill('Ada');
		expect(entries()).toEqual([
			['email', 'ada@example.com'],
			['name', 'Ada']
		]);
		onchange.mockClear();

		await clickReset();
		await afterReset();

		await expect.element(name).toHaveValue('');
		expect(onchange).toHaveBeenCalledExactlyOnceWith('');
	});
});
