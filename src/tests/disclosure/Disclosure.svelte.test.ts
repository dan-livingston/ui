import type { ComponentProps } from 'svelte';
import { background } from '../fixtures/accent.js';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Disclosure, type DisclosureProps } from '#lib';
import { addToBody } from '../fixtures/add-to-body.js';
import { fontOf, fontWrapper, textSizedIconFonts } from '../fixtures/font.js';
import { formOnPage } from '../fixtures/form.js';
import { capRect, labelText } from '../fixtures/rect.js';
import { expectTextSizedIcon } from '../fixtures/svg.js';
import { resolvedColor } from '../fixtures/system-colors.js';
import { textSnippet } from '../fixtures/text-snippet.js';
import { controlledBy } from '../fixtures/aria.js';
import { overrideToken } from '../fixtures/tokens.js';

const content = 'Ships within two days.';

async function setup(props: Partial<ComponentProps<typeof Disclosure>> = {}, target?: HTMLElement) {
	const onopenchange = vi.fn();
	const result = await render(Disclosure, {
		target,
		props: {
			summary: textSnippet('Shipping'),
			children: textSnippet(content),
			onopenchange,
			...props
		}
	});
	const button = page.getByRole('button', { name: 'Shipping' });
	const region = () => controlledBy(button);
	return { ...result, button, region, onopenchange };
}

const activations = [
	['a click', () => page.getByRole('button').click()],
	['Enter', () => userEvent.keyboard('{Tab}{Enter}')],
	['Space', () => userEvent.keyboard('{Tab}[Space]')]
] as const;

const chevronOf = (button: Element) => button.querySelector('svg')!;
const summaryOf = (button: Element) => button.querySelector('.summary')!;
const rootOf = (button: Element) => button.closest('.disclosure')!;

describe('Disclosure', () => {
	it('is a collapsed button named by its summary, its content hidden', async () => {
		const { button } = await setup();

		await expect.element(button).toHaveAttribute('type', 'button');
		await expect.element(button).toHaveAttribute('aria-expanded', 'false');
		await expect.element(page.getByText(content)).not.toBeVisible();
	});

	it('points aria-controls at the content it shows and hides', async () => {
		const { button, region } = await setup({ open: true });

		expect(region()).not.toBeNull();
		expect(region()).toBe(page.getByText(content).element().parentElement);
		expect(button.element().contains(region())).toBe(false);
	});

	it.each(activations)('expands on %s and reports it, keeping focus', async (name, activate) => {
		const { button, onopenchange } = await setup();

		await activate();

		await expect.element(button).toHaveAttribute('aria-expanded', 'true');
		await expect.element(page.getByText(content)).toBeVisible();
		expect(onopenchange).toHaveBeenCalledExactlyOnceWith(true);
		if (name !== 'a click') await expect.element(button).toHaveFocus();
	});

	it.each(activations)('collapses on %s when open and reports it', async (_, activate) => {
		const { button, onopenchange } = await setup({ open: true });
		await expect.element(page.getByText(content)).toBeVisible();

		await activate();

		await expect.element(button).toHaveAttribute('aria-expanded', 'false');
		await expect.element(page.getByText(content)).not.toBeVisible();
		expect(onopenchange).toHaveBeenCalledExactlyOnceWith(false);
	});

	it('writes the open state back through bind:open', async () => {
		let bound = false;
		await render(Disclosure, {
			summary: textSnippet('Shipping'),
			children: textSnippet(content),
			get open() {
				return bound;
			},
			set open(next) {
				bound = next;
			}
		});

		await page.getByRole('button', { name: 'Shipping' }).click();

		expect(bound).toBe(true);
	});

	it('shows an open state set by the parent without reporting it', async () => {
		const { button, rerender, onopenchange } = await setup();

		await rerender({ open: true });

		await expect.element(button).toHaveAttribute('aria-expanded', 'true');
		await expect.element(page.getByText(content)).toBeVisible();
		expect(onopenchange).not.toHaveBeenCalled();
	});

	it('does not toggle while disabled', async () => {
		const { button, onopenchange } = await setup({ disabled: true });

		await expect.element(button).toBeDisabled();
		await button.click({ force: true });

		await expect.element(button).toHaveAttribute('aria-expanded', 'false');
		expect(onopenchange).not.toHaveBeenCalled();
	});

	it('turns its chevron over when expanded', async () => {
		const { button } = await setup();
		const rotate = () => getComputedStyle(chevronOf(button.element())).rotate;
		expect(rotate()).toBe('none');

		await button.click();

		await expect.poll(rotate).toBe('180deg');
	});

	it('hides the chevron from assistive technology', async () => {
		const { button } = await setup();

		expect(chevronOf(button.element()).getAttribute('aria-hidden')).toBe('true');
		await expect.element(button).toHaveAccessibleName('Shipping');
	});

	it.each(textSizedIconFonts)(
		"in %s, centres the chevron on the summary's cap height, as tall and stroked like the summary",
		async (_, wrapper) => {
			const { button } = await setup({}, wrapper?.());
			const cap = capRect(labelText(summaryOf(button.element()).firstElementChild!));

			expectTextSizedIcon(chevronOf(button.element()), cap);
		}
	);

	it.each([
		['ltr', (bar: DOMRect, chevron: DOMRect) => bar.right - chevron.right],
		['rtl', (bar: DOMRect, chevron: DOMRect) => chevron.left - bar.left]
	] as const)(
		"in %s, puts the chevron at the button's end, inside its padding",
		async (dir, endGap) => {
			const { container, button } = await setup();
			container.dir = dir;

			const bar = button.element().getBoundingClientRect();
			const chevron = chevronOf(button.element()).getBoundingClientRect();
			const summary = summaryOf(button.element()).getBoundingClientRect();

			expect(endGap(bar, chevron)).toBeCloseTo(12, 0);
			const summaryAtStart =
				dir === 'ltr' ? summary.right <= chevron.left : summary.left >= chevron.right;
			expect(summaryAtStart).toBe(true);
			expect(chevron.y + chevron.height / 2).toBeCloseTo(bar.y + bar.height / 2, 0);
		}
	);

	it('fills the width of its container', async () => {
		const { container, button } = await setup();
		container.style.inlineSize = '30rem';

		expect(button.element().getBoundingClientRect().width).toBe(480);
	});

	it('starts every line of a wrapping summary at the start, keeping the chevron its full size', async () => {
		const question = 'Where do you ship to, and how long does delivery take?';
		const { container } = await setup({ summary: textSnippet(question) });
		container.style.inlineSize = '12rem';

		const button = page.getByRole('button').element().getBoundingClientRect();
		const range = document.createRange();
		range.selectNodeContents(summaryOf(page.getByRole('button').element()));
		const lines = [...range.getClientRects()];
		expect(lines.length).toBeGreaterThan(1);
		lines.forEach((line) => expect(line.left - button.left).toBeCloseTo(12, 0));
		const summary = summaryOf(page.getByRole('button').element()).firstElementChild!;
		const chevron = chevronOf(page.getByRole('button').element()).getBoundingClientRect();
		expect(chevron.width).toBeCloseTo(capRect(labelText(summary)).height, 1);
	});

	it('insets its content from the start edge', async () => {
		const { button } = await setup({ open: true });

		const root = rootOf(button.element()).getBoundingClientRect();
		const text = page.getByText(content).element().getBoundingClientRect();
		expect(text.left - root.left).toBeCloseTo(12, 0);
	});

	it('draws a focus ring in the accent color for keyboard focus', async () => {
		const { button } = await setup();
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');

		await userEvent.tab();

		await expect.element(button).toHaveFocus();
		const style = getComputedStyle(button.element());
		expect(style.outlineStyle).toBe('solid');
		expect(style.outlineColor).toBe('oklch(0.5 0.2 140)');
		expect(style.outlineOffset).toBe('-2px');
	});

	it('draws no focus ring for a click', async () => {
		const { button } = await setup();

		await button.click();

		expect(getComputedStyle(button.element()).outlineStyle).toBe('none');
	});

	it('tints its background with the accent on hover, unless disabled', async () => {
		const { button } = await setup();
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
		await render(Disclosure, {
			summary: textSnippet('Returns'),
			children: textSnippet('Within 30 days.'),
			disabled: true
		});
		const disabled = page.getByRole('button', { name: 'Returns' });
		const [enabledBefore, disabledBefore] = [
			background(button.element()),
			background(disabled.element())
		];

		expect(enabledBefore).toBe('rgba(0, 0, 0, 0)');

		await userEvent.hover(button);
		expect(background(button.element())).not.toBe(enabledBefore);
		expect(background(button.element())).toBe(
			resolvedColor('color-mix(in oklch, oklch(50% 0.2 140) 10%, var(--ui-color-bg))')
		);

		await userEvent.hover(disabled, { force: true });
		expect(background(disabled.element())).toBe(disabledBefore);
	});

	it('dims its button when disabled', async () => {
		const { button } = await setup({ disabled: true });

		const style = getComputedStyle(button.element());
		expect(style.opacity).toBe('0.5');
		expect(style.cursor).toBe('not-allowed');
	});

	it('takes the surrounding font and shows a pointer cursor', async () => {
		const wrapper = fontWrapper();
		await render(Disclosure, {
			target: wrapper,
			props: { summary: textSnippet('Shipping'), children: textSnippet(content) }
		});

		const button = page.getByRole('button', { name: 'Shipping' }).element();
		expect(fontOf(button)).toEqual(fontOf(wrapper));
		expect(getComputedStyle(button).cursor).toBe('pointer');
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const { button } = await setup();
		const radius = () => getComputedStyle(button.element()).borderTopLeftRadius;
		expect(radius()).toBe('6px');

		overrideToken('--ui-radius-md', '12px');

		expect(radius()).toBe('12px');
	});

	it('colors its button and content with the foreground token, which consumers can override', async () => {
		await setup({ open: true });

		overrideToken('--ui-color-fg', 'oklch(30% 0.1 140)');

		expect(getComputedStyle(page.getByRole('button').element()).color).toBe('oklch(0.3 0.1 140)');
		expect(getComputedStyle(page.getByText(content).element()).color).toBe('oklch(0.3 0.1 140)');
	});
});

describe('Disclosure attributes', () => {
	it('merges a consumer class with its own on the root and passes style there', async () => {
		const { button } = await setup({ class: ['faq', { hidden: false }], style: 'width: 30rem' });
		const root = rootOf(button.element());

		expect([...root.classList]).toEqual(expect.arrayContaining(['disclosure', 'faq']));
		expect(root.classList).not.toContain('hidden');
		expect(getComputedStyle(root).width).toBe('480px');
		await expect.element(button).not.toHaveAttribute('style');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.faq { color: oklch(50% 0.2 140) }</style>');
		const { button } = await setup({ class: 'faq' });

		expect(getComputedStyle(button.element()).color).toBe('oklch(0.5 0.2 140)');
	});

	it('passes other attributes to the button', async () => {
		const { button } = await setup({ 'data-testid': 'shipping', title: 'Shipping details' });

		await expect.element(button).toHaveAttribute('data-testid', 'shipping');
		await expect.element(button).toHaveAttribute('title', 'Shipping details');
	});

	it('takes a consumer id on the button, keeping its link to the content', async () => {
		const { button, region } = await setup({ id: 'shipping', open: true });

		await expect.element(button).toHaveAttribute('id', 'shipping');
		expect(region()).toBe(page.getByText(content).element().parentElement);
	});

	it('binds ref to the button', async () => {
		let ref: HTMLButtonElement | null | undefined;
		await render(Disclosure, {
			summary: textSnippet('Shipping'),
			children: textSnippet(content),
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('button', { name: 'Shipping' }).element());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<DisclosureProps>[] = [
			// @ts-expect-error `type` is owned.
			{ type: 'submit' },
			// @ts-expect-error `aria-expanded` is owned.
			{ 'aria-expanded': 'true' },
			// @ts-expect-error `aria-controls` is owned.
			{ 'aria-controls': 'elsewhere' }
		];
		const { button, region } = await setup(Object.assign({}, ...owned) as Partial<DisclosureProps>);

		await expect.element(button).toHaveAttribute('type', 'button');
		await expect.element(button).toHaveAttribute('aria-expanded', 'false');
		expect(region()?.contains(page.getByText(content).element())).toBe(true);
	});

	it('runs a consumer onclick before its own', async () => {
		const onclick = vi.fn();
		const { button, onopenchange } = await setup({ onclick });

		await button.click();

		expect(onclick).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent));
		expect(onclick.mock.invocationCallOrder[0]).toBeLessThan(
			onopenchange.mock.invocationCallOrder[0]
		);
		await expect.element(button).toHaveAttribute('aria-expanded', 'true');
	});

	it('skips toggling when a consumer onclick prevents the default', async () => {
		const onclick = vi.fn((event: Event) => {
			event.preventDefault();
		});
		const { button, onopenchange } = await setup({ onclick });

		await button.click();

		expect(onclick).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent));
		await expect.element(button).toHaveAttribute('aria-expanded', 'false');
		expect(onopenchange).not.toHaveBeenCalled();
	});

	it('passes through handlers it does not use', async () => {
		const onfocus = vi.fn();
		await setup({ onfocus });

		await userEvent.tab();

		expect(onfocus).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
	});
});

describe('Disclosure in a form', () => {
	it('toggles without submitting its form', async () => {
		const { form, onsubmit } = formOnPage();
		await render(Disclosure, {
			target: form,
			props: { summary: textSnippet('Shipping'), children: textSnippet(content) }
		});
		const button = page.getByRole('button', { name: 'Shipping' });

		await button.click();

		await expect.element(button).toHaveAttribute('aria-expanded', 'true');
		expect(onsubmit).not.toHaveBeenCalled();
	});
});
