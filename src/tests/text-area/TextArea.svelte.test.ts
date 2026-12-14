import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { TextArea, type TextAreaProps } from '#lib';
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
	formOnPage,
	inputOf
} from '../fixtures/form.js';
import { rect, textRect } from '../fixtures/rect.js';
import { overrideToken } from '../fixtures/tokens.js';

async function setup(props: Partial<ComponentProps<typeof TextArea>> = {}) {
	const onchange = vi.fn();
	const result = await render(TextArea, { label: 'Message', onchange, ...props });
	const message = page.getByRole('textbox', { name: 'Message' });
	const root = () => message.element().closest('.text-area')!;
	return { ...result, message, onchange, root };
}

describe('TextArea', () => {
	it('is an empty native textarea named by its label', async () => {
		const { message } = await setup();

		await expect.element(message).toHaveAccessibleName('Message');
		await expect.element(message).toHaveValue('');
		// A textarea is a multi-line textbox to assistive technology, which no role query tells apart.
		expect(message.element().tagName).toBe('TEXTAREA');
		await expect.element(message).not.toHaveAttribute('role');
		await expect.element(page.getByText('Message')).toBeVisible();
	});

	it('shows its value, across lines', async () => {
		const { message } = await setup({ value: 'Dear Ada,\nThanks!' });

		await expect.element(message).toHaveValue('Dear Ada,\nThanks!');
	});

	it('is in the tab order', async () => {
		const { message } = await setup();

		await focusByTab(message);
	});

	it('focuses the textarea when its label is clicked', async () => {
		const { message } = await setup();

		await userEvent.click(page.getByText('Message'));

		await expect.element(message).toHaveFocus();
	});

	it('takes typed text, reporting each change', async () => {
		const { message, onchange } = await setup();
		await focusByTab(message);

		await userEvent.keyboard('hi');

		await expect.element(message).toHaveValue('hi');
		expect(onchange.mock.calls).toEqual([['h'], ['hi']]);
	});

	it('starts a new line on Enter, reporting it', async () => {
		const { message, onchange } = await setup({ value: 'Hi' });
		await focusByTab(message);

		await userEvent.keyboard('{End}{Enter}Ada');

		await expect.element(message).toHaveValue('Hi\nAda');
		expect(onchange.mock.calls).toEqual([['Hi\n'], ['Hi\nA'], ['Hi\nAd'], ['Hi\nAda']]);
	});

	it('reports deleted text', async () => {
		const { message, onchange } = await setup({ value: 'hey' });
		await focusByTab(message);

		await userEvent.keyboard('{End}{Backspace}');

		await expect.element(message).toHaveValue('he');
		expect(onchange).toHaveBeenCalledExactlyOnceWith('he');
	});

	it('does not report typing that leaves the value as it was', async () => {
		const { message, onchange } = await setup({ value: 'a' });
		await focusByTab(message);

		await userEvent.keyboard('{End}{Shift>}{Home}{/Shift}a');

		await expect.element(message).toHaveValue('a');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('writes the new value back through bind:value', async () => {
		let value: string | undefined = '';
		await render(TextArea, {
			label: 'Message',
			get value() {
				return value;
			},
			set value(next) {
				value = next;
			}
		});

		await page.getByRole('textbox').fill('Dear Ada,\nThanks!');

		expect(value).toBe('Dear Ada,\nThanks!');
	});

	it('follows a new value from the parent without reporting it', async () => {
		const { message, rerender, onchange } = await setup();

		await rerender({ value: 'Dear Ada' });

		await expect.element(message).toHaveValue('Dear Ada');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('takes focus but no typing when read-only, and still submits', async () => {
		const { form } = formOnPage();
		const onchange = vi.fn();
		await render(TextArea, {
			target: form,
			props: { label: 'Message', name: 'message', value: 'Hi', readonly: true, onchange }
		});
		const message = page.getByRole('textbox', { name: 'Message' });
		await focusByTab(message);

		await userEvent.keyboard('{End}x');

		await expect.element(message).toHaveAttribute('readonly');
		await expect.element(message).toHaveValue('Hi');
		expect(onchange).not.toHaveBeenCalled();
		expect(formEntries(form)).toEqual([['message', 'Hi']]);
	});

	it('leaves Tab to the browser, rather than typing a tab', async () => {
		const { message, onchange } = await setup();
		addToBody('<button type="button">After</button>');
		await focusByTab(message);

		await userEvent.tab();

		await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
		await expect.element(message).toHaveValue('');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('grows taller with more rows', async () => {
		const { message, rerender } = await setup({ rows: 2 });
		const short = rect(message.element()).height;

		await rerender({ rows: 6 });

		await expect.element(message).toHaveAttribute('rows', '6');
		expect(rect(message.element()).height).toBeGreaterThan(short * 2);
	});

	it('lets the user resize it along the block axis only', async () => {
		const { message } = await setup();

		// Firefox computes the logical `block` to the axis it is in horizontal text, `vertical`.
		expect(getComputedStyle(message.element()).resize).toBe(
			server.browser === 'firefox' ? 'vertical' : 'block'
		);
	});

	it('puts the label above the textarea, both at the start', async () => {
		const { message, root } = await setup();
		const label = textRect(page.getByText('Message').element());

		expect(label.left).toBeCloseTo(rect(root()).left, 0);
		expect(rect(message.element()).left).toBeCloseTo(rect(root()).left, 0);
		expect(rect(message.element()).top).toBeGreaterThanOrEqual(label.bottom);
	});

	it('fills the width of the field', async () => {
		const { message, root } = await setup({ style: 'width: 30rem' });

		expect(rect(message.element()).width).toBe(rect(root()).width);
	});

	it('mirrors its layout in right-to-left text', async () => {
		rightToLeftPage();
		const { message, root } = await setup({ value: 'abc' });
		const label = textRect(page.getByText('Message').element());

		expect(label.right).toBeCloseTo(rect(root()).right, 0);
		expect(label.left).toBeGreaterThan(rect(root()).left);
		expect(getComputedStyle(message.element()).direction).toBe('rtl');
	});

	describe('disabled', () => {
		it('is out of the tab order and tells assistive technology', async () => {
			const { message } = await setup({ disabled: true });
			addToBody('<button type="button">After</button>');

			await focusByTab(page.getByRole('button', { name: 'After' }));

			await expect.element(message).toBeDisabled();
		});

		it('fades out', async () => {
			const { message } = await setup({ disabled: true });
			overrideToken('--ui-opacity-disabled', '0.3');

			expect(getComputedStyle(message.element()).opacity).toBe('0.3');
		});

		it('shows a not-allowed cursor and offers no resize handle', async () => {
			const { message } = await setup({ disabled: true });

			const style = getComputedStyle(message.element());
			expect(style.cursor).toBe('not-allowed');
			expect(style.resize).toBe('none');
		});
	});

	it('draws the textarea bordered in the border color on the background', async () => {
		const { message } = await setup();
		overrideToken('--ui-color-border', 'oklch(60% 0.1 30)');
		overrideToken('--ui-color-bg', 'oklch(98% 0.01 90)');
		overrideToken('--ui-radius-md', '9px');
		overrideToken('--ui-border-width', '3px');

		const style = getComputedStyle(message.element());
		expect(style.borderTopStyle).toBe('solid');
		expect(style.borderTopWidth).toBe('3px');
		expect(style.borderTopColor).toBe('oklch(0.6 0.1 30)');
		expect(style.backgroundColor).toBe('oklch(0.98 0.01 90)');
		expect(style.borderTopLeftRadius).toBe('9px');
	});

	it('shows a focus ring in the accent color when focused', async () => {
		const { message } = await setup();
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
		overrideToken('--ui-focus-ring-width', '4px');
		overrideToken('--ui-border-width', '3px');
		expect(getComputedStyle(message.element()).outlineStyle).toBe('none');

		await focusByTab(message);

		const style = getComputedStyle(message.element());
		expect(style.outlineStyle).toBe('solid');
		expect(style.outlineColor).toBe('oklch(0.5 0.2 140)');
		expect(style.outlineWidth).toBe('4px');
		expect(style.outlineOffset).toBe('3px');
	});

	it('takes the surrounding font, in the label and the textarea', async () => {
		const wrapper = fontWrapper();
		await render(TextArea, { target: wrapper, props: { label: 'Message' } });

		expect(fontOf(page.getByText('Message').element())).toEqual(fontOf(wrapper));
		expect(fontOf(page.getByRole('textbox').element())).toEqual(fontOf(wrapper));
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const { message, root } = await setup();
		overrideToken('--ui-space-1', '7px');
		overrideToken('--ui-space-2', '13px');
		overrideToken('--ui-space-3', '20px');
		overrideToken('--ui-color-fg', 'oklch(40% 0.1 300)');

		const textarea = getComputedStyle(message.element());
		expect(textarea.paddingInlineStart).toBe('20px');
		expect(textarea.paddingInlineEnd).toBe('20px');
		expect(textarea.paddingBlockStart).toBe('13px');
		expect(textarea.paddingBlockEnd).toBe('13px');
		expect(getComputedStyle(root()).rowGap).toBe('7px');
		expect(getComputedStyle(page.getByText('Message').element()).color).toBe('oklch(0.4 0.1 300)');
		expect(textarea.color).toBe('oklch(0.4 0.1 300)');
	});

	it('is at least the field width', async () => {
		const { root } = await setup();
		overrideToken('--ui-field-min-inline-size', '30rem');

		expect(rect(root()).width).toBe(480);
	});
});

describe('TextArea attributes', () => {
	it('puts class and style on the root, alongside its own class', async () => {
		const { message, root } = await setup({
			class: ['wide', { hidden: false }],
			style: 'width: 30rem'
		});

		expect(root()).toHaveClass('text-area', 'wide');
		expect(root()).not.toHaveClass('hidden');
		expect(getComputedStyle(root()).width).toBe('480px');
		await expect.element(message).not.toHaveClass('wide');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.block { display: block }</style>');
		const { root } = await setup({ class: 'block' });

		expect(getComputedStyle(root()).display).toBe('block');
	});

	it('lets a consumer style override the resize axis', async () => {
		addToBody('<style>.free textarea { resize: both }</style>');
		const { message } = await setup({ class: 'free' });

		expect(getComputedStyle(message.element()).resize).toBe('both');
	});

	it('passes other attributes to the textarea only', async () => {
		const { message, root } = await setup({
			name: 'message',
			placeholder: 'Say hello',
			rows: 5,
			maxlength: 200,
			'data-testid': 'message'
		});

		await expect.element(message).toHaveAttribute('placeholder', 'Say hello');
		await expect.element(message).toHaveAttribute('rows', '5');
		await expect.element(message).toHaveAttribute('maxlength', '200');
		await expect.element(message).toHaveAttribute('data-testid', 'message');
		expect(root()).not.toHaveAttribute('data-testid');
		expect(root().querySelectorAll('[data-testid]')).toHaveLength(1);
	});

	it('binds ref to the textarea', async () => {
		let ref: HTMLTextAreaElement | null | undefined;
		await render(TextArea, {
			label: 'Message',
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
		const owned: Partial<TextAreaProps>[] = [
			// @ts-expect-error `role` is owned.
			{ role: 'combobox' },
			// @ts-expect-error `aria-invalid` is owned.
			{ 'aria-invalid': 'true' }
		];
		await setup(Object.assign({}, ...owned) as Partial<TextAreaProps>);
		const message = page.getByRole('textbox', { name: 'Message' });

		await expect.element(message).not.toHaveAttribute('role');
		await expect.element(message).not.toHaveAttribute('aria-invalid');
	});

	it('uses a consumer id for the textarea, keeping the label linked', async () => {
		const { message } = await setup({ id: 'note' });

		await expect.element(message).toHaveAttribute('id', 'note');
		await expect.element(message).toHaveAccessibleName('Message');
		await userEvent.click(page.getByText('Message'));
		await expect.element(message).toHaveFocus();
	});

	it('calls a consumer oninput before reporting the change', async () => {
		const oninput = vi.fn();
		const { message, onchange } = await setup({ oninput });
		await focusByTab(message);

		await userEvent.keyboard('a');

		expect(oninput).toHaveBeenCalledExactlyOnceWith(expect.any(Event));
		expect(onchange).toHaveBeenCalledExactlyOnceWith('a');
		expect(oninput.mock.invocationCallOrder[0]).toBeLessThan(onchange.mock.invocationCallOrder[0]);
	});

	it('passes through handlers it does not use', async () => {
		const onfocus = vi.fn();
		const { message } = await setup({ onfocus });

		await focusByTab(message);

		expect(onfocus).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
	});
});

describe('TextArea in a form', () => {
	async function setupInForm(props: Partial<ComponentProps<typeof TextArea>> = {}) {
		const { form, onsubmit } = formOnPage();
		const onchange = vi.fn();
		const { unmount, rerender } = await render(TextArea, {
			target: form,
			props: { label: 'Message', name: 'message', onchange, ...props }
		});
		addFormButtons(form, 'reset', 'submit');
		const message = page.getByRole('textbox', { name: 'Message' });
		const entries = () => formEntries(form);
		return { form, message, onchange, onsubmit, entries, unmount, rerender };
	}

	it.each<[string, { description?: string; error?: string }, string, boolean]>([
		[
			'description and error',
			{ description: 'We reply within a day.', error: 'Write a message.' },
			'We reply within a day. Write a message.',
			true
		],
		[
			'description only',
			{ description: 'We reply within a day.' },
			'We reply within a day.',
			false
		],
		['error only', { error: 'Write a message.' }, 'Write a message.', true]
	])('links the %s to the field', async (_, props, description, invalid) => {
		const { message } = await setupInForm(props);

		await expectFieldMessages(message, props, description, invalid);
	});

	it('adds a consumer aria-describedby after the description and error', async () => {
		addToBody('<p id="tone">Be kind.</p>');
		const { message } = await setupInForm({
			description: 'We reply within a day.',
			error: 'Write a message.',
			'aria-describedby': 'tone'
		});

		await expect
			.element(message)
			.toHaveAccessibleDescription('We reply within a day. Write a message. Be kind.');
	});

	it('renders no description or error, and is neither described nor invalid, without them', async () => {
		const { message } = await setupInForm();

		await expect.element(message).not.toHaveAttribute('aria-describedby');
		await expect.element(message).not.toHaveAttribute('aria-invalid');
		await expect.element(page.getByRole('paragraph')).not.toBeInTheDocument();
	});

	it('renders the label, description, textarea and error in that order', async () => {
		const { message } = await setupInForm({
			description: 'We reply within a day.',
			error: 'Write a message.'
		});

		expectInDocumentOrder(
			page.getByText('Message', { exact: true }),
			page.getByText('We reply within a day.'),
			message,
			page.getByText('Write a message.')
		);
	});

	it('draws the description muted and the error and the invalid border in the danger color', async () => {
		const { message } = await setupInForm({
			description: 'We reply within a day.',
			error: 'Write a message.'
		});
		overrideToken('--ui-color-fg-muted', 'oklch(55% 0.05 250)');
		overrideToken('--ui-color-danger', 'oklch(50% 0.2 30)');

		expect(getComputedStyle(page.getByText('We reply within a day.').element()).color).toBe(
			'oklch(0.55 0.05 250)'
		);
		expect(getComputedStyle(page.getByText('Write a message.').element()).color).toBe(
			'oklch(0.5 0.2 30)'
		);
		expect(getComputedStyle(message.element()).borderTopColor).toBe('oklch(0.5 0.2 30)');
	});

	it('submits its value under its name, line breaks included', async () => {
		const { entries } = await setupInForm({ value: 'Dear Ada,\nThanks!' });

		expect(entries()).toEqual([['message', 'Dear Ada,\nThanks!']]);
	});

	it('submits an empty string while empty', async () => {
		const { entries } = await setupInForm();

		expect(entries()).toEqual([['message', '']]);
	});

	it('submits the typed text', async () => {
		const { message, entries } = await setupInForm();
		await focusByTab(message);

		await userEvent.keyboard('Hi{Enter}Ada');

		expect(entries()).toEqual([['message', 'Hi\nAda']]);
	});

	it('submits nothing when disabled', async () => {
		const { entries } = await setupInForm({ value: 'Hi', disabled: true });

		expect(entries()).toEqual([]);
	});

	it('does not submit the form on Enter, as a native textarea does not', async () => {
		const { message, onsubmit } = await setupInForm();
		await focusByTab(message);

		await userEvent.keyboard('Hi{Enter}');

		await expect.element(message).toHaveValue('Hi\n');
		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('blocks submission while required and empty, with the browser’s message on the textarea', async () => {
		const { form, message } = await setupInForm({ required: true });
		expect(form.checkValidity()).toBe(false);
		expect(inputOf<HTMLTextAreaElement>(message).validity.valueMissing).toBe(true);

		await message.fill('Hi');

		expect(form.checkValidity()).toBe(true);
	});

	it('checks constraints a consumer puts on the textarea', async () => {
		const { form, message } = await setupInForm({ minlength: 5 });
		await focusByTab(message);

		// A too-short value is only invalid once the user edited it, so type rather than fill.
		await userEvent.keyboard('Hi');
		expect(inputOf<HTMLTextAreaElement>(message).validity.tooShort).toBe(true);
		expect(form.checkValidity()).toBe(false);

		await userEvent.keyboard(' there');
		expect(form.checkValidity()).toBe(true);
	});

	it('links and marks an error that arrives after mount, and unlinks it once cleared', async () => {
		const { message, rerender } = await setupInForm();
		await expect.element(message).not.toHaveAttribute('aria-invalid');

		await rerender({ error: 'Write a message.' });

		await expect.element(message).toHaveAccessibleDescription('Write a message.');
		await expect.element(message).toHaveAttribute('aria-invalid', 'true');

		await rerender({ error: undefined });

		await expect.element(message).not.toHaveAttribute('aria-describedby');
		await expect.element(message).not.toHaveAttribute('aria-invalid');
	});

	it('does not block submission because of an error', async () => {
		const { form } = await setupInForm({ error: 'Write a message.' });

		expect(form.checkValidity()).toBe(true);
	});

	it('restores the initial value on reset and reports the change', async () => {
		const { message, onchange, entries } = await setupInForm({ value: 'Dear Ada,\nThanks!' });
		await message.fill('Something else');
		onchange.mockClear();

		await clickReset();

		await expect.element(message).toHaveValue('Dear Ada,\nThanks!');
		await expect.poll(entries).toEqual([['message', 'Dear Ada,\nThanks!']]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith('Dear Ada,\nThanks!');
	});

	it('restores an initially empty field on reset', async () => {
		const { message, onchange, entries } = await setupInForm();
		await message.fill('Something');
		onchange.mockClear();

		await clickReset();

		await expect.element(message).toHaveValue('');
		await expect.poll(entries).toEqual([['message', '']]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith('');
	});

	it('keeps a value set by the parent through a reset with nothing changed', async () => {
		const { message, onchange, entries } = await setupInForm({ value: 'Hi' });

		await clickReset();
		await afterReset();

		await expect.element(message).toHaveValue('Hi');
		expect(entries()).toEqual([['message', 'Hi']]);
		expect(onchange).not.toHaveBeenCalled();
	});

	it('stops listening for resets once unmounted', async () => {
		const { form, message, onchange, unmount } = await setupInForm();
		await message.fill('Something');
		onchange.mockClear();
		const textarea = inputOf<HTMLTextAreaElement>(message);
		await unmount();
		textarea.hidden = true;
		form.append(textarea);

		await clickReset();
		await afterReset();

		expect(onchange).not.toHaveBeenCalled();
	});

	it('ignores a reset that was cancelled', async () => {
		const { form, message, onchange } = await setupInForm();
		await message.fill('Something');
		onchange.mockClear();
		form.addEventListener('reset', (event) => {
			event.preventDefault();
		});

		await clickReset();
		await afterReset();

		await expect.element(message).toHaveValue('Something');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('submits to, and resets with, the form named by form, from outside it', async () => {
		const { form, entries } = await setupInForm({ value: 'Hi' });
		form.id = 'contact';
		const outside = addToBody('<div></div>') as HTMLElement;
		const onchange = vi.fn();
		await render(TextArea, {
			target: outside,
			props: { label: 'Notes', name: 'notes', form: 'contact', onchange }
		});
		const notes = page.getByRole('textbox', { name: 'Notes' });
		await notes.fill('Call first');
		expect(entries()).toEqual([
			['message', 'Hi'],
			['notes', 'Call first']
		]);
		onchange.mockClear();

		await clickReset();
		await afterReset();

		await expect.element(notes).toHaveValue('');
		expect(onchange).toHaveBeenCalledExactlyOnceWith('');
	});
});
