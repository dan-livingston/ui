import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { SearchField, type SearchFieldProps } from '#lib';
import SearchFieldFixture from '../fixtures/SearchFieldFixture.svelte';
import {
	expectAccentFocusRing,
	expectAccentHoverTint,
	overrideAccent
} from '../fixtures/accent.js';
import { addToBody } from '../fixtures/add-to-body.js';
import { pressWhileComposing } from '../fixtures/composition.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { expectFieldFrame, expectFieldLayout } from '../fixtures/field.js';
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
import { isOnTopWithin } from '../fixtures/on-top.js';
import { expectMinimumTarget, rect, textRect } from '../fixtures/rect.js';
import { overrideToken } from '../fixtures/tokens.js';
import { expectVisuallyHidden } from '../fixtures/visually-hidden.js';

async function setup(props: Partial<ComponentProps<typeof SearchField>> = {}) {
	const onchange = vi.fn();
	const onsearch = vi.fn();
	const result = await render(SearchField, {
		label: 'Search',
		clearLabel: 'Clear search',
		onchange,
		onsearch,
		...props
	});
	const search = page.getByRole('searchbox', { name: 'Search' });
	const clearButton = page.getByRole('button', { name: 'Clear search' });
	const root = () => search.element().closest('.search-field')!;
	const icon = () => root().querySelector('svg.search-icon')!;
	return { ...result, search, clearButton, onchange, onsearch, root, icon };
}

describe('SearchField', () => {
	it('lays out and frames its control as every field does, whatever a consumer passes', async () => {
		// A consumer's attribute can't take the frame away.
		const { search, root } = await setup({ 'data-ui-field-input': null });

		expectFieldLayout(root());
		expectFieldFrame(search.element());
	});

	it('is an empty searchbox named by its label', async () => {
		const { search } = await setup();

		await expect.element(search).toHaveAccessibleName('Search');
		await expect.element(search).toHaveValue('');
		await expect.element(search).toHaveAttribute('role', 'searchbox');
		await expect.element(page.getByText('Search', { exact: true })).toBeVisible();
	});

	it('is a text input, so no browser draws a clear button of its own', async () => {
		const { search } = await setup({ value: 'tea' });

		await expect.element(search).toHaveAttribute('type', 'text');
	});

	it('shows its value', async () => {
		const { search } = await setup({ value: 'tea' });

		await expect.element(search).toHaveValue('tea');
	});

	it('is in the tab order', async () => {
		const { search } = await setup();

		await focusByTab(search);
	});

	it('focuses the input when its label is clicked', async () => {
		const { search } = await setup();

		await userEvent.click(page.getByText('Search', { exact: true }));

		await expect.element(search).toHaveFocus();
	});

	it('takes typed text, reporting each change', async () => {
		const { search, onchange } = await setup();
		await focusByTab(search);

		await userEvent.keyboard('te');

		await expect.element(search).toHaveValue('te');
		expect(onchange.mock.calls).toEqual([['t'], ['te']]);
	});

	it('does not report typing that leaves the value as it was', async () => {
		const { search, onchange } = await setup({ value: 'a' });
		await focusByTab(search);

		await userEvent.keyboard('{End}{Shift>}{Home}{/Shift}a');

		await expect.element(search).toHaveValue('a');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('writes the new value back through bind:value', async () => {
		let value: string | undefined = '';
		await render(SearchField, {
			label: 'Search',
			get value() {
				return value;
			},
			set value(next) {
				value = next;
			}
		});

		await page.getByRole('searchbox').fill('tea');

		expect(value).toBe('tea');
	});

	it('follows a new value from the parent without reporting it', async () => {
		const { search, rerender, onchange } = await setup();

		await rerender({ value: 'tea' });

		await expect.element(search).toHaveValue('tea');
		expect(onchange).not.toHaveBeenCalled();
	});

	describe('searching', () => {
		it('calls onsearch with the value on Enter', async () => {
			const { search, onsearch } = await setup();
			await focusByTab(search);

			await userEvent.keyboard('tea{Enter}');

			expect(onsearch).toHaveBeenCalledExactlyOnceWith('tea');
		});

		it('calls onsearch on Enter while empty', async () => {
			const { search, onsearch } = await setup();
			await focusByTab(search);

			await userEvent.keyboard('{Enter}');

			expect(onsearch).toHaveBeenCalledExactlyOnceWith('');
		});

		it('does not search while the user types', async () => {
			const { search, onsearch } = await setup();
			await focusByTab(search);

			await userEvent.keyboard('tea');

			expect(onsearch).not.toHaveBeenCalled();
		});

		it('does not search on the Enter that ends an input method’s composition', async () => {
			const { search, onsearch } = await setup({ value: 'お茶' });
			pressWhileComposing(search, 'Enter');

			expect(onsearch).not.toHaveBeenCalled();
		});
	});

	describe('clearing with Escape', () => {
		it('does not clear on the Escape that cancels an input method’s composition', async () => {
			const { search, onchange } = await setup({ value: 'お茶' });
			const escape = pressWhileComposing(search, 'Escape');

			await expect.element(search).toHaveValue('お茶');
			expect(onchange).not.toHaveBeenCalled();
			expect(escape.defaultPrevented).toBe(false);
		});

		it('empties the field and reports the change', async () => {
			const { search, onchange } = await setup({ value: 'tea' });
			await focusByTab(search);

			await userEvent.keyboard('{Escape}');

			await expect.element(search).toHaveValue('');
			await expect.element(search).toHaveFocus();
			expect(onchange).toHaveBeenCalledExactlyOnceWith('');
		});

		it('clears without a clear label', async () => {
			const { search, onchange } = await setup({ value: 'tea', clearLabel: undefined });
			await focusByTab(search);

			await userEvent.keyboard('{Escape}');

			await expect.element(search).toHaveValue('');
			expect(onchange).toHaveBeenCalledExactlyOnceWith('');
		});

		it('keeps a popup around it open while it clears, and lets the next Escape close it', async () => {
			await render(SearchFieldFixture, { inPopover: true, value: 'tea' });
			const filter = page.getByRole('button', { name: 'Filter' });
			await userEvent.click(filter);
			const search = page.getByRole('searchbox', { name: 'Search' });
			await userEvent.click(search);

			await userEvent.keyboard('{Escape}');

			await expect.element(search).toHaveValue('');
			await expect.element(filter).toHaveAttribute('aria-expanded', 'true');

			await userEvent.keyboard('{Escape}');

			await expect.element(filter).toHaveAttribute('aria-expanded', 'false');
			await expect.element(filter).toHaveFocus();
		});

		it('does not report anything while empty', async () => {
			const { search, onchange } = await setup();
			await focusByTab(search);

			await userEvent.keyboard('{Escape}');

			expect(onchange).not.toHaveBeenCalled();
		});

		it('leaves a read-only field as it is', async () => {
			const { search, onchange } = await setup({ value: 'tea', readonly: true });
			await focusByTab(search);

			await userEvent.keyboard('{Escape}');

			await expect.element(search).toHaveValue('tea');
			expect(onchange).not.toHaveBeenCalled();
		});

		it('lets the Escape a read-only field ignores close a popup around it', async () => {
			await render(SearchFieldFixture, { inPopover: true, value: 'tea', readonly: true });
			const filter = page.getByRole('button', { name: 'Filter' });
			await userEvent.click(filter);
			await userEvent.click(page.getByRole('searchbox', { name: 'Search' }));

			await userEvent.keyboard('{Escape}');

			await expect.element(filter).toHaveAttribute('aria-expanded', 'false');
		});
	});

	describe('clear button', () => {
		it('shows only while the field holds text', async () => {
			const { search, clearButton } = await setup();
			await expect.element(clearButton).not.toBeInTheDocument();

			await search.fill('tea');
			await expect.element(clearButton).toBeVisible();

			await search.fill('');
			await expect.element(clearButton).not.toBeInTheDocument();
		});

		it('is a button that submits nothing', async () => {
			const { clearButton } = await setup({ value: 'tea' });

			await expect.element(clearButton).toHaveAttribute('type', 'button');
		});

		it('empties the field, reports it and puts focus back in the field', async () => {
			const { search, clearButton, onchange, onsearch } = await setup({ value: 'tea' });

			await userEvent.click(clearButton);

			await expect.element(search).toHaveValue('');
			await expect.element(search).toHaveFocus();
			await expect.element(clearButton).not.toBeInTheDocument();
			expect(onchange).toHaveBeenCalledExactlyOnceWith('');
			expect(onsearch).not.toHaveBeenCalled();
		});

		it('stays out of the tab order, which Escape stands in for', async () => {
			const { search } = await setup({ value: 'tea' });
			addToBody('<button type="button">After</button>');
			await focusByTab(search);

			await userEvent.tab();

			await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
		});

		it('is absent without a clear label', async () => {
			const { search } = await setup({ value: 'tea', clearLabel: undefined });

			await expect.element(search).toHaveValue('tea');
			await expect.element(page.getByRole('button')).not.toBeInTheDocument();
		});

		it('is absent while disabled or read-only', async () => {
			const { clearButton, rerender } = await setup({ value: 'tea', disabled: true });
			await expect.element(clearButton).not.toBeInTheDocument();

			await rerender({ disabled: false, readonly: true });
			await expect.element(clearButton).not.toBeInTheDocument();
		});

		it('sits inside the field at its end, on top and clear of the text', async () => {
			const { search, clearButton } = await setup({ value: 'tea' });
			const field = rect(search.element());
			const button = rect(clearButton.element());

			expect(isOnTopWithin(clearButton.element())).toBe(true);
			expect(button.right).toBeLessThan(field.right);
			expect(button.left).toBeGreaterThan(field.left + field.width / 2);
			expect(button.top).toBeGreaterThan(field.top);
			expect(button.bottom).toBeLessThan(field.bottom);
			const paddingEnd = parseFloat(getComputedStyle(search.element()).paddingInlineEnd);
			expect(field.right - paddingEnd).toBeLessThanOrEqual(button.left);
		});

		it('is a target of at least 24 by 24 pixels, as WCAG 2.5.8 asks', async () => {
			const { clearButton } = await setup({ value: 'tea' });
			expectMinimumTarget(clearButton.element());
		});

		it('tints with the accent on hover', async () => {
			overrideAccent();
			const { clearButton } = await setup({ value: 'tea' });

			await expectAccentHoverTint(clearButton);
		});

		it('draws a focus ring in the accent color when focused', async () => {
			overrideAccent();
			const { clearButton } = await setup({ value: 'tea' });

			// The button is out of the tab order; a screen reader's virtual cursor can still focus it.
			(clearButton.element() as HTMLButtonElement).focus({ focusVisible: true });

			expectAccentFocusRing(clearButton.element());
		});
	});

	it('shows a search icon at the start of the field, hidden from assistive technology', async () => {
		const { search, icon } = await setup({ value: 'tea' });
		const field = rect(search.element());
		const glyph = rect(icon());
		const paddingStart = parseFloat(getComputedStyle(search.element()).paddingInlineStart);

		expect(icon()).toHaveAttribute('aria-hidden', 'true');
		expect(glyph.left).toBeGreaterThan(field.left);
		expect(glyph.right).toBeLessThanOrEqual(field.left + paddingStart);
		expect(glyph.top).toBeGreaterThan(field.top);
		expect(glyph.bottom).toBeLessThan(field.bottom);
	});

	it('lets a click on the search icon reach the field', async () => {
		const { search, icon } = await setup();
		const { left, top, width, height } = rect(icon());

		expect(document.elementFromPoint(left + width / 2, top + height / 2)).toBe(search.element());
	});

	it('puts the label above the input, both at the start', async () => {
		const { search, root } = await setup();
		const label = textRect(page.getByText('Search', { exact: true }).element());

		expect(label.left).toBeCloseTo(rect(root()).left, 0);
		expect(rect(search.element()).left).toBeCloseTo(rect(root()).left, 0);
		expect(rect(search.element()).top).toBeGreaterThanOrEqual(label.bottom);
	});

	describe('with its label hidden', () => {
		it('is still named by its label, which is out of sight', async () => {
			const { search, root } = await setup({ labelHidden: true });

			await expect.element(search).toHaveAccessibleName('Search');
			expectVisuallyHidden(page.getByText('Search', { exact: true }).element(), root());
		});

		it('puts the input at the top of the field, with no room kept for the label', async () => {
			const { search, root } = await setup({ labelHidden: true });

			expect(rect(search.element()).top).toBeCloseTo(rect(root()).top, 0);
			expect(rect(root()).height).toBeCloseTo(rect(search.element()).height, 0);
		});

		it('still shows the description and error, around the input', async () => {
			const { search } = await setup({
				labelHidden: true,
				description: 'Searches every shop.',
				error: 'Enter at least two letters.'
			});

			await expect.element(page.getByText('Searches every shop.')).toBeVisible();
			await expect.element(page.getByText('Enter at least two letters.')).toBeVisible();
			expect(rect(page.getByText('Searches every shop.').element()).bottom).toBeLessThanOrEqual(
				rect(search.element()).top
			);
			expect(
				rect(page.getByText('Enter at least two letters.').element()).top
			).toBeGreaterThanOrEqual(rect(search.element()).bottom);
		});

		it('keeps its label with the input inside a scroller, adding nothing to the page', async () => {
			const scroller = addToBody(
				'<div style="block-size: 6rem; overflow: auto"><div style="block-size: 200vh"></div></div>'
			) as HTMLElement;
			await render(SearchField, {
				target: scroller,
				props: { label: 'Search', labelHidden: true }
			});
			const label = page.getByText('Search', { exact: true }).element();
			const search = page.getByRole('searchbox', { name: 'Search' }).element();

			// scrollIntoView, not the wheel: engines size wheel deltas differently.
			search.scrollIntoView();

			expect(rect(label).top).toBeCloseTo(rect(search).top, -1);
			expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(window.innerHeight);
		});
	});

	it('mirrors its layout in right-to-left text', async () => {
		rightToLeftPage();
		const { search, clearButton, root, icon } = await setup({ value: 'abc' });
		const label = textRect(page.getByText('Search', { exact: true }).element());
		const field = rect(search.element());
		const style = getComputedStyle(search.element());

		expect(label.right).toBeCloseTo(rect(root()).right, 0);
		expect(label.left).toBeGreaterThan(rect(root()).left);
		expect(style.direction).toBe('rtl');
		expect(rect(icon()).right).toBeLessThan(field.right);
		expect(rect(icon()).left).toBeGreaterThan(field.left + field.width / 2);
		expect(rect(icon()).left).toBeGreaterThanOrEqual(field.right - parseFloat(style.paddingRight));
		expect(rect(clearButton.element()).left).toBeGreaterThan(field.left);
		expect(rect(clearButton.element()).right).toBeLessThan(field.left + field.width / 2);
	});

	describe('disabled', () => {
		it('is out of the tab order and tells assistive technology', async () => {
			const { search } = await setup({ disabled: true });
			addToBody('<button type="button">After</button>');

			await focusByTab(page.getByRole('button', { name: 'After' }));

			await expect.element(search).toBeDisabled();
		});

		it('fades out, icon and all, with a not-allowed cursor', async () => {
			const { search, icon } = await setup({ disabled: true });
			overrideToken('--ui-opacity-disabled', '0.3');
			const control = search.element().parentElement!;

			expect(getComputedStyle(control).opacity).toBe('0.3');
			expect(getComputedStyle(search.element()).opacity).toBe('1');
			expect(control.contains(icon())).toBe(true);
			expect(getComputedStyle(search.element()).cursor).toBe('not-allowed');
		});
	});

	it('draws the search icon and clear button in the muted color', async () => {
		const { clearButton, icon } = await setup({ value: 'tea' });
		overrideToken('--ui-color-fg-muted', 'oklch(55% 0.05 250)');

		expect(getComputedStyle(icon()).stroke).toBe('oklch(0.55 0.05 250)');
		expect(getComputedStyle(clearButton.element()).color).toBe('oklch(0.55 0.05 250)');
	});

	it('sizes both icons with the icon size token', async () => {
		const { clearButton, icon } = await setup({ value: 'tea' });
		overrideToken('--ui-icon-size', '24px');

		expect(rect(icon()).width).toBe(24);
		expect(rect(clearButton.element().querySelector('svg')!).width).toBe(24);
	});

	it('shows a focus ring in the accent color when focused', async () => {
		const { search } = await setup();
		overrideAccent();
		overrideToken('--ui-focus-ring-width', '4px');
		overrideToken('--ui-border-width', '3px');
		expect(getComputedStyle(search.element()).outlineStyle).toBe('none');

		await focusByTab(search);

		expectAccentFocusRing(search.element());
		const style = getComputedStyle(search.element());
		expect(style.outlineWidth).toBe('4px');
		expect(style.outlineOffset).toBe('3px');
	});

	it('takes the surrounding font, in the label and the input', async () => {
		const wrapper = fontWrapper();
		await render(SearchField, { target: wrapper, props: { label: 'Search' } });

		expect(fontOf(page.getByText('Search', { exact: true }).element())).toEqual(fontOf(wrapper));
		expect(fontOf(page.getByRole('searchbox').element())).toEqual(fontOf(wrapper));
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const { search, root } = await setup();
		overrideToken('--ui-space-1', '7px');
		overrideToken('--ui-space-2', '13px');
		overrideToken('--ui-space-3', '20px');
		overrideToken('--ui-icon-size', '16px');
		overrideToken('--ui-color-fg', 'oklch(40% 0.1 300)');

		const input = getComputedStyle(search.element());
		expect(input.paddingInlineStart).toBe(`${20 + 16 + 13}px`);
		expect(input.paddingInlineEnd).toBe(`${7 * 3 + 16}px`);
		expect(input.paddingBlockStart).toBe('13px');
		expect(input.paddingBlockEnd).toBe('13px');
		expect(getComputedStyle(root()).rowGap).toBe('7px');
		expect(getComputedStyle(page.getByText('Search', { exact: true }).element()).color).toBe(
			'oklch(0.4 0.1 300)'
		);
		expect(input.color).toBe('oklch(0.4 0.1 300)');
	});
});

describe('SearchField attributes', () => {
	it('puts class and style on the root, alongside its own class', async () => {
		const { search, root } = await setup({
			class: ['wide', { hidden: false }],
			style: 'width: 30rem'
		});

		expect(root()).toHaveClass('search-field', 'wide');
		expect(root()).not.toHaveClass('hidden');
		expect(getComputedStyle(root()).width).toBe('480px');
		await expect.element(search).not.toHaveClass('wide');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.block { display: block }</style>');
		const { root } = await setup({ class: 'block' });

		expect(getComputedStyle(root()).display).toBe('block');
	});

	it('passes other attributes to the input only', async () => {
		const { search, root } = await setup({
			name: 'q',
			placeholder: 'Teas, cups, pots',
			'data-testid': 'search'
		});

		await expect.element(search).toHaveAttribute('placeholder', 'Teas, cups, pots');
		await expect.element(search).toHaveAttribute('data-testid', 'search');
		expect(root()).not.toHaveAttribute('data-testid');
		expect(root().querySelectorAll('[data-testid]')).toHaveLength(1);
	});

	it('labels a phone keyboard’s Enter key Search, unless told otherwise', async () => {
		const { search, rerender } = await setup();
		await expect.element(search).toHaveAttribute('enterkeyhint', 'search');

		await rerender({ enterkeyhint: 'go' });

		await expect.element(search).toHaveAttribute('enterkeyhint', 'go');
	});

	it('binds ref to the input', async () => {
		let ref: HTMLInputElement | null | undefined;
		await render(SearchField, {
			label: 'Search',
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('searchbox').element());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<SearchFieldProps>[] = [
			// @ts-expect-error `role` is owned.
			{ role: 'combobox' },
			// @ts-expect-error `type` is owned.
			{ type: 'search' },
			// @ts-expect-error `aria-invalid` is owned.
			{ 'aria-invalid': 'true' }
		];
		await setup(Object.assign({}, ...owned) as Partial<SearchFieldProps>);
		const search = page.getByRole('searchbox', { name: 'Search' });

		await expect.element(search).toHaveAttribute('role', 'searchbox');
		await expect.element(search).toHaveAttribute('type', 'text');
		await expect.element(search).not.toHaveAttribute('aria-invalid');
	});

	it('uses a consumer id for the input, keeping the label linked', async () => {
		const { search } = await setup({ id: 'site-search' });

		await expect.element(search).toHaveAttribute('id', 'site-search');
		await expect.element(search).toHaveAccessibleName('Search');
		await userEvent.click(page.getByText('Search', { exact: true }));
		await expect.element(search).toHaveFocus();
	});

	it('calls a consumer oninput before reporting the change', async () => {
		const oninput = vi.fn();
		const { search, onchange } = await setup({ oninput });
		await focusByTab(search);

		await userEvent.keyboard('a');

		expect(oninput).toHaveBeenCalledExactlyOnceWith(expect.any(Event));
		expect(onchange).toHaveBeenCalledExactlyOnceWith('a');
		expect(oninput.mock.invocationCallOrder[0]).toBeLessThan(onchange.mock.invocationCallOrder[0]);
	});

	it('calls a consumer onkeydown before its own', async () => {
		const onkeydown = vi.fn();
		const { search, onsearch } = await setup({ onkeydown });
		await focusByTab(search);

		await userEvent.keyboard('{Enter}');

		expect(onkeydown).toHaveBeenCalledExactlyOnceWith(expect.any(KeyboardEvent));
		expect(onsearch).toHaveBeenCalledExactlyOnceWith('');
		expect(onkeydown.mock.invocationCallOrder[0]).toBeLessThan(
			onsearch.mock.invocationCallOrder[0]
		);
	});

	it('skips its own keys when a consumer onkeydown prevents the default', async () => {
		const { search, onchange, onsearch } = await setup({
			value: 'tea',
			onkeydown: (event: KeyboardEvent) => {
				event.preventDefault();
			}
		});
		await focusByTab(search);

		await userEvent.keyboard('{Escape}{Enter}');

		await expect.element(search).toHaveValue('tea');
		expect(onchange).not.toHaveBeenCalled();
		expect(onsearch).not.toHaveBeenCalled();
	});

	it('passes through handlers it does not use', async () => {
		const onfocus = vi.fn();
		const { search } = await setup({ onfocus });

		await focusByTab(search);

		expect(onfocus).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
	});
});

describe('SearchField in a form', () => {
	async function setupInForm(props: Partial<ComponentProps<typeof SearchField>> = {}) {
		const { form, onsubmit } = formOnPage();
		const onchange = vi.fn();
		const onsearch = vi.fn();
		const { unmount, rerender } = await render(SearchField, {
			target: form,
			props: {
				label: 'Search',
				name: 'q',
				clearLabel: 'Clear search',
				onchange,
				onsearch,
				...props
			}
		});
		addFormButtons(form, 'reset', 'submit');
		const search = page.getByRole('searchbox', { name: 'Search' });
		const entries = () => formEntries(form);
		return { form, search, onchange, onsearch, onsubmit, entries, unmount, rerender };
	}

	it.each<[string, { description?: string; error?: string }, string, boolean]>([
		[
			'description and error',
			{ description: 'Searches every shop.', error: 'Enter at least two letters.' },
			'Searches every shop. Enter at least two letters.',
			true
		],
		['description only', { description: 'Searches every shop.' }, 'Searches every shop.', false],
		['error only', { error: 'Enter at least two letters.' }, 'Enter at least two letters.', true]
	])('links the %s to the field', async (_, props, description, invalid) => {
		const { search } = await setupInForm(props);

		await expectFieldMessages(search, props, description, invalid);
	});

	it('adds a consumer aria-describedby after the description and error', async () => {
		addToBody('<p id="tips">Use quotes for an exact phrase.</p>');
		const { search } = await setupInForm({
			description: 'Searches every shop.',
			error: 'Enter at least two letters.',
			'aria-describedby': 'tips'
		});

		await expect
			.element(search)
			.toHaveAccessibleDescription(
				'Searches every shop. Enter at least two letters. Use quotes for an exact phrase.'
			);
	});

	it('renders no description or error, and is neither described nor invalid, without them', async () => {
		const { search } = await setupInForm();

		await expect.element(search).not.toHaveAttribute('aria-describedby');
		await expect.element(search).not.toHaveAttribute('aria-invalid');
		await expect.element(page.getByRole('paragraph')).not.toBeInTheDocument();
	});

	it('renders the label, description, input and error in that order', async () => {
		const { search } = await setupInForm({
			description: 'Searches every shop.',
			error: 'Enter at least two letters.'
		});

		expectInDocumentOrder(
			page.getByText('Search', { exact: true }),
			page.getByText('Searches every shop.'),
			search,
			page.getByText('Enter at least two letters.')
		);
	});

	it('draws the description muted and the error and the invalid border in the danger color', async () => {
		const { search } = await setupInForm({
			description: 'Searches every shop.',
			error: 'Enter at least two letters.'
		});
		overrideToken('--ui-color-fg-muted', 'oklch(55% 0.05 250)');
		overrideToken('--ui-color-danger', 'oklch(50% 0.2 30)');

		expect(getComputedStyle(page.getByText('Searches every shop.').element()).color).toBe(
			'oklch(0.55 0.05 250)'
		);
		expect(getComputedStyle(page.getByText('Enter at least two letters.').element()).color).toBe(
			'oklch(0.5 0.2 30)'
		);
		expect(getComputedStyle(search.element()).borderTopColor).toBe('oklch(0.5 0.2 30)');
	});

	it('submits its value under its name, from the input itself', async () => {
		const { form, entries } = await setupInForm({ value: 'tea' });

		expect(entries()).toEqual([['q', 'tea']]);
		expect(form.querySelectorAll('input[type="hidden"]')).toHaveLength(0);
	});

	it('submits an empty string while empty', async () => {
		const { entries } = await setupInForm();

		expect(entries()).toEqual([['q', '']]);
	});

	it('submits the typed text', async () => {
		const { search, entries } = await setupInForm();

		await search.fill('tea');

		expect(entries()).toEqual([['q', 'tea']]);
	});

	it('submits an empty string once cleared', async () => {
		const { entries } = await setupInForm({ value: 'tea' });

		await page.getByRole('button', { name: 'Clear search' }).click();

		expect(entries()).toEqual([['q', '']]);
	});

	it('submits nothing when disabled', async () => {
		const { entries } = await setupInForm({ value: 'tea', disabled: true });

		expect(entries()).toEqual([]);
	});

	it('searches and submits the form on Enter, searching first', async () => {
		const { search, onsearch, onsubmit } = await setupInForm();
		await focusByTab(search);

		await userEvent.keyboard('tea{Enter}');

		expect(onsearch).toHaveBeenCalledExactlyOnceWith('tea');
		expect(onsubmit).toHaveBeenCalledExactlyOnceWith(expect.any(SubmitEvent));
		expect(onsearch.mock.invocationCallOrder[0]).toBeLessThan(onsubmit.mock.invocationCallOrder[0]);
	});

	it('does not submit the form from the clear button', async () => {
		const { onsubmit } = await setupInForm({ value: 'tea' });

		await page.getByRole('button', { name: 'Clear search' }).click();

		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('blocks submission while required and empty, with the browser’s message on the input', async () => {
		const { form, search } = await setupInForm({ required: true });
		expect(form.checkValidity()).toBe(false);
		expect(inputOf(search).validity.valueMissing).toBe(true);

		await search.fill('tea');

		expect(form.checkValidity()).toBe(true);
	});

	it('checks constraints a consumer puts on the input', async () => {
		const { form, search } = await setupInForm({ minlength: 2 });

		await search.fill('t');
		expect(inputOf(search).validity.tooShort).toBe(true);
		expect(form.checkValidity()).toBe(false);

		await search.fill('te');
		expect(form.checkValidity()).toBe(true);
	});

	it('does not block submission because of an error', async () => {
		const { form } = await setupInForm({ error: 'Enter at least two letters.' });

		expect(form.checkValidity()).toBe(true);
	});

	it('restores the initial value on reset and reports the change', async () => {
		const { search, onchange, entries } = await setupInForm({ value: 'tea' });
		await search.fill('coffee');
		onchange.mockClear();

		await clickReset();

		await expect.element(search).toHaveValue('tea');
		await expect.poll(entries).toEqual([['q', 'tea']]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith('tea');
	});

	it('restores an initial value it was cleared of on reset', async () => {
		const { search, onchange, entries } = await setupInForm({ value: 'tea' });
		await page.getByRole('button', { name: 'Clear search' }).click();
		onchange.mockClear();

		await clickReset();

		await expect.element(search).toHaveValue('tea');
		await expect.poll(entries).toEqual([['q', 'tea']]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith('tea');
	});

	it('keeps a value set by the parent through a reset with nothing changed', async () => {
		const { search, onchange, entries } = await setupInForm({ value: 'tea' });

		await clickReset();
		await afterReset();

		await expect.element(search).toHaveValue('tea');
		expect(entries()).toEqual([['q', 'tea']]);
		expect(onchange).not.toHaveBeenCalled();
	});

	it('stops listening for resets once unmounted', async () => {
		const { form, search, onchange, unmount } = await setupInForm();
		await search.fill('tea');
		onchange.mockClear();
		const input = inputOf(search);
		await unmount();
		input.hidden = true;
		form.append(input);

		await clickReset();
		await afterReset();

		expect(onchange).not.toHaveBeenCalled();
	});

	it('ignores a reset that was cancelled', async () => {
		const { form, search, onchange } = await setupInForm();
		await search.fill('tea');
		onchange.mockClear();
		form.addEventListener('reset', (event) => {
			event.preventDefault();
		});

		await clickReset();
		await afterReset();

		await expect.element(search).toHaveValue('tea');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('submits to, and resets with, the form named by form, from outside it', async () => {
		const { form, entries } = await setupInForm({ value: 'tea' });
		form.id = 'shop';
		const outside = addToBody('<div></div>') as HTMLElement;
		const onchange = vi.fn();
		await render(SearchField, {
			target: outside,
			props: { label: 'Shop', name: 'shop', form: 'shop', onchange }
		});
		const shop = page.getByRole('searchbox', { name: 'Shop' });
		await shop.fill('Leeds');
		expect(entries()).toEqual([
			['q', 'tea'],
			['shop', 'Leeds']
		]);
		onchange.mockClear();

		await clickReset();
		await afterReset();

		await expect.element(shop).toHaveValue('');
		expect(onchange).toHaveBeenCalledExactlyOnceWith('');
	});
});
