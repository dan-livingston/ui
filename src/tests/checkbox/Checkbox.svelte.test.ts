import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent, type Locator } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Checkbox, type CheckboxProps } from '#lib';
import CheckboxGroupFixture from '../fixtures/CheckboxGroupFixture.svelte';
import { addToBody } from '../fixtures/add-to-body.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { focusByTab } from '../fixtures/focus.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import { keyDefaultAllowed } from '../fixtures/key-default.js';
import {
	addFormButtons,
	afterReset,
	clickReset,
	formEntries,
	formOnPage,
	expectFieldMessages,
	expectInDocumentOrder
} from '../fixtures/form.js';
import { isOnTop } from '../fixtures/on-top.js';
import { rect } from '../fixtures/rect.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { overrideToken } from '../fixtures/tokens.js';

async function setup(props: Partial<ComponentProps<typeof Checkbox>> = {}) {
	const onchange = vi.fn();
	const result = await render(Checkbox, { label: 'Subscribe', onchange, ...props });
	const subscribe = page.getByRole('checkbox', { name: 'Subscribe' });
	return { ...result, subscribe, onchange, ...parts(subscribe) };
}

/** The checkbox's unlabelled parts, reached from its input. */
function parts(input: Locator) {
	const box = () => input.element().nextElementSibling!;
	const check = () => box().querySelector('.check')!;
	const dash = () => box().querySelector('.dash')!;
	const root = () => input.element().closest('.checkbox')!;
	return { box, check, dash, root };
}

/** Which mark the box draws: a check, a dash, or none. */
function markOf(input: Locator) {
	const { check, dash } = parts(input);
	const shown = (mark: Element) => getComputedStyle(mark).display !== 'none';
	if (shown(check()) && shown(dash())) return 'both';
	if (shown(check())) return 'check';
	if (shown(dash())) return 'dash';
	return 'none';
}

describe('Checkbox', () => {
	it('is an unchecked native checkbox named by its label', async () => {
		const { subscribe } = await setup();

		await expect.element(subscribe).toHaveAccessibleName('Subscribe');
		await expect.element(subscribe).not.toBeChecked();
		await expect.element(subscribe).not.toBePartiallyChecked();
		await expect.element(subscribe).toHaveAttribute('type', 'checkbox');
		await expect.element(subscribe).not.toHaveAttribute('role');
		await expect.element(page.getByText('Subscribe')).toBeVisible();
		expect(markOf(subscribe)).toBe('none');
	});

	it('is checked, drawing a check mark, when checked', async () => {
		const { subscribe } = await setup({ checked: true });

		await expect.element(subscribe).toBeChecked();
		expect(markOf(subscribe)).toBe('check');
	});

	it('is mixed, drawing a dash, when indeterminate', async () => {
		const { subscribe } = await setup({ indeterminate: true });

		await expect.element(subscribe).toBePartiallyChecked();
		expect(markOf(subscribe)).toBe('dash');
	});

	it('stays mixed, drawing a dash, when indeterminate and checked', async () => {
		const { subscribe } = await setup({ indeterminate: true, checked: true });

		await expect.element(subscribe).toBePartiallyChecked();
		expect(markOf(subscribe)).toBe('dash');
	});

	it('is in the tab order', async () => {
		const { subscribe } = await setup();

		await focusByTab(subscribe);
	});

	it('toggles with Space, reporting each change', async () => {
		const { subscribe, onchange } = await setup();
		await focusByTab(subscribe);

		await userEvent.keyboard(' ');
		await expect.element(subscribe).toBeChecked();
		expect(markOf(subscribe)).toBe('check');
		expect(onchange).toHaveBeenCalledExactlyOnceWith(true);
		onchange.mockClear();

		await userEvent.keyboard(' ');
		await expect.element(subscribe).not.toBeChecked();
		expect(markOf(subscribe)).toBe('none');
		expect(onchange).toHaveBeenCalledExactlyOnceWith(false);
	});

	it('leaves Enter to the browser, as a native checkbox does', async () => {
		const { subscribe, onchange } = await setup();
		await focusByTab(subscribe);
		const allowed = keyDefaultAllowed();

		await userEvent.keyboard('{Enter}');

		expect(allowed()).toBe(true);
		await expect.element(subscribe).not.toBeChecked();
		expect(onchange).not.toHaveBeenCalled();
	});

	it('toggles when clicked', async () => {
		const { subscribe, onchange } = await setup();

		await userEvent.click(subscribe);

		await expect.element(subscribe).toBeChecked();
		expect(onchange).toHaveBeenCalledExactlyOnceWith(true);
	});

	it('toggles when its label is clicked', async () => {
		const { subscribe, onchange } = await setup();

		await userEvent.click(page.getByText('Subscribe'));

		await expect.element(subscribe).toBeChecked();
		expect(onchange).toHaveBeenCalledExactlyOnceWith(true);
	});

	it('checks a mixed checkbox with Space, clearing the mixed state', async () => {
		const { subscribe, onchange } = await setup({ indeterminate: true });
		await focusByTab(subscribe);

		await userEvent.keyboard(' ');

		await expect.element(subscribe).toBeChecked();
		await expect.element(subscribe).not.toBePartiallyChecked();
		expect(markOf(subscribe)).toBe('check');
		expect(onchange).toHaveBeenCalledExactlyOnceWith(true);
	});

	it('unchecks a mixed checkbox that was checked underneath, as a native one does', async () => {
		const { subscribe, onchange } = await setup({ indeterminate: true, checked: true });

		await userEvent.click(subscribe);

		await expect.element(subscribe).not.toBeChecked();
		await expect.element(subscribe).not.toBePartiallyChecked();
		expect(markOf(subscribe)).toBe('none');
		expect(onchange).toHaveBeenCalledExactlyOnceWith(false);
	});

	it('takes a press anywhere on the box', async () => {
		const { subscribe, box } = await setup();

		expect(isOnTop(subscribe.element())).toBe(true);
		expect(rect(subscribe.element())).toEqual(rect(box()));
	});

	it('draws only its own box, hiding the native one over it', async () => {
		const { subscribe } = await setup();

		expect(getComputedStyle(subscribe.element()).opacity).toBe('0');
	});

	it('shows a pointer cursor over the checkbox', async () => {
		const { subscribe } = await setup();

		expect(getComputedStyle(subscribe.element()).cursor).toBe('pointer');
	});

	it('takes its name from a consumer aria-labelledby after its own label', async () => {
		addToBody('<p id="list">to the newsletter</p>');
		await setup({ 'aria-labelledby': 'list' });

		await expect
			.element(page.getByRole('checkbox'))
			.toHaveAccessibleName('Subscribe to the newsletter');
	});

	it('leaves Tab to the browser', async () => {
		const { subscribe } = await setup();
		addToBody('<button type="button">After</button>');
		await focusByTab(subscribe);

		await userEvent.tab();

		await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
	});

	it('writes the new state back through bind:checked', async () => {
		let checked: boolean | undefined = false;
		await render(Checkbox, {
			label: 'Subscribe',
			get checked() {
				return checked;
			},
			set checked(next) {
				checked = next;
			}
		});

		await userEvent.click(page.getByRole('checkbox'));

		expect(checked).toBe(true);
	});

	it('clears the mixed state through bind:indeterminate once toggled', async () => {
		let indeterminate: boolean | undefined = true;
		await render(Checkbox, {
			label: 'Subscribe',
			get indeterminate() {
				return indeterminate;
			},
			set indeterminate(next) {
				indeterminate = next;
			}
		});

		await userEvent.click(page.getByRole('checkbox'));

		expect(indeterminate).toBe(false);
	});

	it('follows a new state from the parent', async () => {
		const { subscribe, rerender, onchange } = await setup();

		await rerender({ checked: true });
		await expect.element(subscribe).toBeChecked();

		await rerender({ indeterminate: true });
		await expect.element(subscribe).toBePartiallyChecked();
		expect(markOf(subscribe)).toBe('dash');

		await rerender({ indeterminate: false });
		await expect.element(subscribe).not.toBePartiallyChecked();
		expect(markOf(subscribe)).toBe('check');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('puts the checkbox at the start and the label after it', async () => {
		const { subscribe, root } = await setup();
		const label = rect(page.getByText('Subscribe').element());

		expect(rect(subscribe.element()).left).toBe(rect(root()).left);
		expect(label.left).toBeGreaterThan(rect(subscribe.element()).right);
	});

	it('centres the box on the first line of a label that wraps', async () => {
		await setup({
			label: 'Send me the newsletter, product news and the occasional survey',
			style: 'inline-size: 10rem; line-height: 1.5'
		});
		const label = page.getByText(/newsletter/).element();
		const lineHeight = parseFloat(getComputedStyle(label).lineHeight);
		const box = rect(page.getByRole('checkbox').element());

		expect(rect(label).height).toBeGreaterThan(lineHeight * 1.5);
		expect(box.top + box.height / 2).toBeCloseTo(rect(label).top + lineHeight / 2, 0);
	});

	describe('with its label hidden', () => {
		it('is still named by its label, which is out of sight', async () => {
			const { subscribe } = await setup({ labelHidden: true });
			const label = page.getByText('Subscribe').element();

			await expect.element(subscribe).toBeInTheDocument();
			expect(rect(label).width).toBeLessThanOrEqual(1);
			expect(rect(label).height).toBeLessThanOrEqual(1);
			expect(getComputedStyle(label).clipPath).toBe('inset(50%)');
		});

		it('shrinks to its box', async () => {
			const { root, box } = await setup({ labelHidden: true });

			expect(rect(root()).width).toBeCloseTo(rect(box()).width);
			expect(rect(root()).height).toBeCloseTo(rect(box()).height);
			expect(rect(root()).top).toBeCloseTo(rect(box()).top);
		});

		it('keeps its label with the box inside a scroller, adding nothing to the page', async () => {
			const scroller = addToBody(
				'<div style="block-size: 6rem; overflow: auto"><div style="block-size: 200vh"></div></div>'
			) as HTMLElement;
			await render(Checkbox, {
				target: scroller,
				props: { label: 'Subscribe', labelHidden: true }
			});
			const label = page.getByText('Subscribe').element();
			const box = page.getByRole('checkbox', { name: 'Subscribe' }).element();

			// scrollIntoView, not the wheel: engines size wheel deltas differently.
			box.scrollIntoView();

			expect(rect(label).top).toBeCloseTo(rect(box).top, -1);
			expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(window.innerHeight);
		});

		it('toggles when its box is clicked', async () => {
			const { subscribe, onchange } = await setup({ labelHidden: true });

			await userEvent.click(subscribe);

			await expect.element(subscribe).toBeChecked();
			expect(onchange).toHaveBeenCalledExactlyOnceWith(true);
		});

		it('shows the description and error beside the box', async () => {
			const { box } = await setup({
				labelHidden: true,
				description: 'Sent once a month.',
				error: 'Check this to continue.'
			});

			for (const text of ['Sent once a month.', 'Check this to continue.']) {
				expect(rect(page.getByText(text).element()).left).toBeGreaterThan(rect(box()).right);
			}
		});

		it('mirrors the description and error beside the box in right-to-left text', async () => {
			rightToLeftPage();
			const { box, root } = await setup({
				labelHidden: true,
				description: 'Sent once a month.',
				error: 'Check this to continue.'
			});

			expect(rect(box()).right).toBeCloseTo(rect(root()).right);
			for (const text of ['Sent once a month.', 'Check this to continue.']) {
				expect(rect(page.getByText(text).element()).right).toBeLessThan(rect(box()).left);
			}
		});

		it.each([
			['description', { description: 'Sent once a month.' }, 'Sent once a month.'],
			['error', { error: 'Check this to continue.' }, 'Check this to continue.']
		])('centres the box on the first line of a %s beside it', async (_, props, text) => {
			const { box } = await setup({ labelHidden: true, style: 'line-height: 1.5', ...props });
			const message = page.getByText(text).element();
			const lineHeight = parseFloat(getComputedStyle(message).lineHeight);
			const boxRect = rect(box());

			expect(boxRect.top + boxRect.height / 2).toBeCloseTo(rect(message).top + lineHeight / 2, 0);
		});
	});

	it('mirrors its layout in right-to-left text', async () => {
		rightToLeftPage();
		const { subscribe, root } = await setup();

		expect(rect(subscribe.element()).right).toBeCloseTo(rect(root()).right);
		expect(rect(page.getByText('Subscribe').element()).right).toBeLessThan(
			rect(subscribe.element()).left
		);
	});

	describe('disabled', () => {
		it('is out of the tab order and tells assistive technology', async () => {
			const { subscribe } = await setup({ disabled: true });
			addToBody('<button type="button">After</button>');

			await focusByTab(page.getByRole('button', { name: 'After' }));

			await expect.element(subscribe).toBeDisabled();
		});

		it('ignores clicks on it and its label', async () => {
			const { subscribe, onchange } = await setup({ disabled: true });

			// Playwright waits for a disabled control, and a label of one, to be enabled before clicking.
			await userEvent.click(subscribe, { force: true });
			await userEvent.click(page.getByText('Subscribe'), { force: true });

			await expect.element(subscribe).not.toBeChecked();
			expect(onchange).not.toHaveBeenCalled();
		});

		it('fades out', async () => {
			const { box } = await setup({ disabled: true });
			overrideToken('--ui-opacity-disabled', '0.3');

			expect(getComputedStyle(box()).opacity).toBe('0.3');
		});

		it('shows a not-allowed cursor', async () => {
			const { subscribe } = await setup({ disabled: true });

			expect(getComputedStyle(subscribe.element()).cursor).toBe('not-allowed');
		});
	});

	it('draws an unchecked box in the border color on the background', async () => {
		const { box } = await setup();
		overrideToken('--ui-color-border', 'oklch(60% 0.1 30)');
		overrideToken('--ui-color-bg', 'oklch(98% 0.01 90)');

		const style = getComputedStyle(box());
		expect(style.borderTopStyle).toBe('solid');
		expect(style.borderTopColor).toBe('oklch(0.6 0.1 30)');
		expect(style.backgroundColor).toBe('oklch(0.98 0.01 90)');
	});

	it.each<[string, Partial<CheckboxProps>, 'check' | 'dash']>([
		['checked', { checked: true }, 'check'],
		['mixed', { indeterminate: true }, 'dash']
	])(
		'fills a %s box with the accent color, marked in the background color',
		async (_, props, mark) => {
			const result = await setup(props);
			overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
			overrideToken('--ui-color-bg', 'oklch(98% 0.01 90)');

			expect(getComputedStyle(result.box()).backgroundColor).toBe('oklch(0.5 0.2 140)');
			expect(getComputedStyle(result.box()).borderTopColor).toBe('oklch(0.5 0.2 140)');
			expect(getComputedStyle(result[mark]()).stroke).toBe('oklch(0.98 0.01 90)');
		}
	);

	it('shows a focus ring in the accent color around the box when focused from the keyboard', async () => {
		const { subscribe, box } = await setup();
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
		expect(getComputedStyle(box()).outlineStyle).toBe('none');

		await focusByTab(subscribe);

		const style = getComputedStyle(box());
		expect(style.outlineStyle).toBe('solid');
		expect(style.outlineColor).toBe('oklch(0.5 0.2 140)');
	});

	it('draws no focus ring for a click', async () => {
		const { subscribe, box } = await setup();

		await userEvent.click(subscribe);

		expect(getComputedStyle(box()).outlineStyle).toBe('none');
	});

	it.each<[string, Partial<CheckboxProps>, 'check' | 'dash']>([
		['checked', { checked: true }, 'check'],
		['mixed', { indeterminate: true }, 'dash']
	])('draws a %s box in the selected item colors in forced colors mode', async (_, props, mark) => {
		await forceColors();
		const result = await setup(props);
		const [selected, selectedText] = systemColors('SelectedItem', 'SelectedItemText');

		expect(getComputedStyle(result.box()).backgroundColor).toBe(selected);
		expect(getComputedStyle(result.box()).borderTopColor).toBe(selected);
		expect(getComputedStyle(result[mark]()).stroke).toBe(selectedText);
	});

	it('takes the surrounding font', async () => {
		const wrapper = fontWrapper();
		await render(Checkbox, { target: wrapper, props: { label: 'Subscribe' } });

		expect(fontOf(page.getByText('Subscribe').element())).toEqual(fontOf(wrapper));
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const { box } = await setup();
		expect(rect(box()).width).toBe(16);

		overrideToken('--ui-icon-size', '24px');

		expect(rect(box()).width).toBe(24);
	});
});

describe('Checkbox over a group of options', () => {
	async function setupGroup() {
		await render(CheckboxGroupFixture);
		const all = page.getByRole('checkbox', { name: 'All condiments' });
		const option = (name: string) => page.getByRole('checkbox', { name, exact: true });
		return { all, option };
	}

	it('is mixed while only some options are checked, and checks them all', async () => {
		const { all, option } = await setupGroup();
		await expect.element(all).toBePartiallyChecked();

		await userEvent.click(all);

		await expect.element(all).toBeChecked();
		await expect.element(all).not.toBePartiallyChecked();
		for (const name of ['Lettuce', 'Tomato', 'Mustard']) {
			await expect.element(option(name)).toBeChecked();
		}
	});

	it('follows the options back to mixed and unchecked once toggled', async () => {
		const { all, option } = await setupGroup();
		await userEvent.click(all);

		await userEvent.click(option('Tomato'));
		await expect.element(all).toBePartiallyChecked();
		expect(markOf(all)).toBe('dash');

		await userEvent.click(option('Lettuce'));
		await userEvent.click(option('Mustard'));
		await expect.element(all).not.toBeChecked();
		await expect.element(all).not.toBePartiallyChecked();
		expect(markOf(all)).toBe('none');

		await userEvent.click(option('Mustard'));
		await expect.element(all).toBePartiallyChecked();
	});
});

describe('Checkbox attributes', () => {
	it('puts class and style on the root, alongside its own class', async () => {
		const { subscribe, root } = await setup({
			class: ['wide', { hidden: false }],
			style: 'width: 30rem'
		});

		expect(root()).toHaveClass('checkbox', 'wide');
		expect(root()).not.toHaveClass('hidden');
		expect(getComputedStyle(root()).width).toBe('480px');
		await expect.element(subscribe).not.toHaveClass('wide');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.block { display: block }</style>');
		const { root } = await setup({ class: 'block' });

		expect(getComputedStyle(root()).display).toBe('block');
	});

	it('passes other attributes to the input only', async () => {
		const { subscribe, root } = await setup({
			name: 'news',
			'data-testid': 'news',
			title: 'Newsletter'
		});

		await expect.element(subscribe).toHaveAttribute('data-testid', 'news');
		await expect.element(subscribe).toHaveAttribute('title', 'Newsletter');
		expect(root()).not.toHaveAttribute('data-testid');
		expect(root().querySelector('input[type="hidden"]')).not.toHaveAttribute('data-testid');
	});

	it('binds ref to the input', async () => {
		let ref: HTMLInputElement | null | undefined;
		await render(Checkbox, {
			label: 'Subscribe',
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('checkbox').element());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<CheckboxProps>[] = [
			// @ts-expect-error `type` is owned.
			{ type: 'text' },
			// @ts-expect-error `role` is owned.
			{ role: 'switch' },
			// @ts-expect-error `aria-checked` is owned.
			{ 'aria-checked': 'mixed' },
			// @ts-expect-error `aria-invalid` is owned.
			{ 'aria-invalid': 'true' }
		];
		await setup(Object.assign({}, ...owned) as Partial<CheckboxProps>);
		const subscribe = page.getByRole('checkbox', { name: 'Subscribe' });

		await expect.element(subscribe).toHaveAttribute('type', 'checkbox');
		await expect.element(subscribe).not.toHaveAttribute('role');
		await expect.element(subscribe).not.toBePartiallyChecked();
		await expect.element(subscribe).not.toHaveAttribute('aria-checked');
		await expect.element(subscribe).not.toHaveAttribute('aria-invalid');
	});

	it('uses a consumer id for the input, keeping the label linked', async () => {
		const { subscribe, onchange } = await setup({ id: 'newsletter' });

		await expect.element(subscribe).toHaveAttribute('id', 'newsletter');
		await expect.element(subscribe).toHaveAccessibleName('Subscribe');
		await userEvent.click(page.getByText('Subscribe'));
		expect(onchange).toHaveBeenCalledExactlyOnceWith(true);
	});

	it('stays unchecked when a consumer onclick prevents the default', async () => {
		const onclick = vi.fn((event: MouseEvent) => {
			event.preventDefault();
		});
		const { subscribe, onchange } = await setup({ onclick });

		await userEvent.click(subscribe);

		expect(onclick).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent));
		await expect.element(subscribe).not.toBeChecked();
		expect(onchange).not.toHaveBeenCalled();
	});

	it('stays mixed when a consumer onclick prevents the default', async () => {
		const onclick = vi.fn((event: MouseEvent) => {
			event.preventDefault();
		});
		const { subscribe } = await setup({ indeterminate: true, onclick });

		await userEvent.click(subscribe);

		await expect.element(subscribe).toBePartiallyChecked();
		expect(markOf(subscribe)).toBe('dash');
	});

	it('passes through handlers it does not use', async () => {
		const onfocus = vi.fn();
		const { subscribe } = await setup({ onfocus });

		await focusByTab(subscribe);

		expect(onfocus).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
	});
});

describe('Checkbox in a form', () => {
	async function setupInForm(props: Partial<ComponentProps<typeof Checkbox>> = {}) {
		const { form, onsubmit } = formOnPage();
		const onchange = vi.fn();
		const { unmount } = await render(Checkbox, {
			target: form,
			props: { label: 'Subscribe', name: 'news', onchange, ...props }
		});
		addFormButtons(form, 'reset', 'submit');
		const subscribe = page.getByRole('checkbox', { name: 'Subscribe' });
		const entries = () => formEntries(form);
		return { form, subscribe, onchange, onsubmit, entries, unmount };
	}

	it.each<[string, { description?: string; error?: string }, string, boolean]>([
		[
			'description and error',
			{ description: 'Sent once a month.', error: 'Check this to continue.' },
			'Sent once a month. Check this to continue.',
			true
		],
		['description only', { description: 'Sent once a month.' }, 'Sent once a month.', false],
		['error only', { error: 'Check this to continue.' }, 'Check this to continue.', true]
	])('links the %s to the checkbox', async (_, props, description, invalid) => {
		const { subscribe } = await setupInForm(props);

		await expectFieldMessages(subscribe, props, description, invalid);
	});

	it('adds a consumer aria-describedby after the description and error', async () => {
		addToBody('<p id="privacy">We never share your address.</p>');
		const { subscribe } = await setupInForm({
			description: 'Sent once a month.',
			error: 'Check this to continue.',
			'aria-describedby': 'privacy'
		});

		await expect
			.element(subscribe)
			.toHaveAccessibleDescription(
				'Sent once a month. Check this to continue. We never share your address.'
			);
	});

	it('renders no description or error, and is neither described nor invalid, without them', async () => {
		const { subscribe } = await setupInForm();

		await expect.element(subscribe).not.toHaveAttribute('aria-describedby');
		await expect.element(subscribe).not.toHaveAttribute('aria-invalid');
		await expect.element(page.getByRole('paragraph')).not.toBeInTheDocument();
	});

	it('renders the label, description, checkbox and error in that order', async () => {
		const { subscribe } = await setupInForm({
			description: 'Sent once a month.',
			error: 'Check this to continue.'
		});
		expectInDocumentOrder(
			page.getByText('Subscribe', { exact: true }),
			page.getByText('Sent once a month.'),
			subscribe,
			page.getByText('Check this to continue.')
		);
	});

	it('shows the description and error under the label', async () => {
		await setupInForm({ description: 'Sent once a month.', error: 'Check this to continue.' });
		const label = rect(page.getByText('Subscribe', { exact: true }).element());
		const description = rect(page.getByText('Sent once a month.').element());
		const error = rect(page.getByText('Check this to continue.').element());

		expect(description.left).toBe(label.left);
		expect(description.top).toBeGreaterThanOrEqual(label.bottom);
		expect(error.left).toBe(label.left);
		expect(error.top).toBeGreaterThanOrEqual(description.bottom);
	});

	it('draws the box border with --ui-color-danger given an error, checked or not', async () => {
		const { subscribe } = await setupInForm({ error: 'Check this to continue.' });
		overrideToken('--ui-color-danger', 'oklch(50% 0.2 30)');
		const border = () => getComputedStyle(parts(subscribe).box()).borderTopColor;
		expect(border()).toBe('oklch(0.5 0.2 30)');

		await userEvent.click(subscribe);

		expect(border()).toBe('oklch(0.5 0.2 30)');
	});

	it('submits "on" under its name while checked, as a native checkbox does', async () => {
		const { entries } = await setupInForm({ checked: true });

		expect(entries()).toEqual([['news', 'on']]);
	});

	it('submits nothing while unchecked', async () => {
		const { entries } = await setupInForm();

		expect(entries()).toEqual([]);
	});

	it('submits its value while checked', async () => {
		const { entries } = await setupInForm({ checked: true, value: 'monthly' });

		expect(entries()).toEqual([['news', 'monthly']]);
	});

	it.each<[string, boolean, [string, string][]]>([
		['nothing while mixed over unchecked', false, []],
		['its value while mixed over checked', true, [['news', 'on']]]
	])('submits %s, as a native checkbox does', async (_, checked, expected) => {
		const { entries } = await setupInForm({ indeterminate: true, checked });

		expect(entries()).toEqual(expected);
	});

	it('submits the new state once toggled', async () => {
		const { subscribe, entries } = await setupInForm();

		await userEvent.click(subscribe);
		expect(entries()).toEqual([['news', 'on']]);

		await userEvent.click(subscribe);
		expect(entries()).toEqual([]);
	});

	it('submits nothing when disabled', async () => {
		const { entries } = await setupInForm({ checked: true, disabled: true });

		expect(entries()).toEqual([]);
	});

	it('blocks submission while required and unchecked', async () => {
		const { form, subscribe } = await setupInForm({ required: true });
		expect(form.checkValidity()).toBe(false);
		expect((subscribe.element() as HTMLInputElement).validity.valueMissing).toBe(true);

		await userEvent.click(subscribe);

		expect(form.checkValidity()).toBe(true);
	});

	it('does not block submission because of an error', async () => {
		const { form } = await setupInForm({ error: 'Check this to continue.' });

		expect(form.checkValidity()).toBe(true);
	});

	it('restores the initial state on reset and reports the change', async () => {
		const { subscribe, onchange, entries } = await setupInForm({ checked: true });
		await userEvent.click(subscribe);
		onchange.mockClear();

		await clickReset();

		await expect.element(subscribe).toBeChecked();
		await expect.poll(entries).toEqual([['news', 'on']]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith(true);
	});

	it('restores an initially unchecked checkbox on reset', async () => {
		const { subscribe, onchange, entries } = await setupInForm();
		await userEvent.click(subscribe);
		onchange.mockClear();

		await clickReset();

		await expect.element(subscribe).not.toBeChecked();
		await expect.poll(entries).toEqual([]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith(false);
	});

	it('restores an initially mixed checkbox on reset', async () => {
		const { subscribe, onchange } = await setupInForm({ indeterminate: true });
		await userEvent.click(subscribe);
		onchange.mockClear();

		await clickReset();

		await expect.element(subscribe).toBePartiallyChecked();
		expect(markOf(subscribe)).toBe('dash');
		expect(onchange).toHaveBeenCalledExactlyOnceWith(false);
	});

	it('keeps a state set by the parent through a reset with nothing changed', async () => {
		const { subscribe, onchange, entries } = await setupInForm({ checked: true });

		await clickReset();
		await afterReset();

		await expect.element(subscribe).toBeChecked();
		expect(entries()).toEqual([['news', 'on']]);
		expect(onchange).not.toHaveBeenCalled();
	});

	it('stops listening for resets once unmounted', async () => {
		const { form, subscribe, onchange, unmount } = await setupInForm();
		await userEvent.click(subscribe);
		onchange.mockClear();
		const input = subscribe.element() as HTMLInputElement;
		await unmount();
		// Its styles would stretch it over the page, in the way of the Reset button.
		input.hidden = true;
		form.append(input);

		await clickReset();
		await afterReset();

		expect(onchange).not.toHaveBeenCalled();
	});

	it('ignores a reset that was cancelled', async () => {
		const { form, subscribe, onchange } = await setupInForm({ indeterminate: true });
		await userEvent.click(subscribe);
		onchange.mockClear();
		form.addEventListener('reset', (event) => {
			event.preventDefault();
		});

		await clickReset();
		await afterReset();

		await expect.element(subscribe).toBeChecked();
		await expect.element(subscribe).not.toBePartiallyChecked();
		expect(onchange).not.toHaveBeenCalled();
	});

	it('submits to, and resets with, the form named by form, from outside it', async () => {
		const { form, entries } = await setupInForm({ checked: true });
		form.id = 'signup';
		const outside = addToBody('<div></div>') as HTMLElement;
		const onchange = vi.fn();
		await render(Checkbox, {
			target: outside,
			props: { label: 'Offers', name: 'offers', form: 'signup', onchange }
		});
		const offers = page.getByRole('checkbox', { name: 'Offers' });
		await userEvent.click(offers);
		expect(entries()).toEqual([
			['news', 'on'],
			['offers', 'on']
		]);
		onchange.mockClear();

		await clickReset();
		await afterReset();

		await expect.element(offers).not.toBeChecked();
		expect(onchange).toHaveBeenCalledExactlyOnceWith(false);
	});
});
