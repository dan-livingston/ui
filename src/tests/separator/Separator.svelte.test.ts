import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Separator, type SeparatorProps } from '#lib';
import { addToBody, betweenButtons } from '../fixtures/add-to-body.js';
import { rect } from '../fixtures/rect.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { overrideToken } from '../fixtures/tokens.js';

async function setup(props: Partial<ComponentProps<typeof Separator>> = {}, target?: HTMLElement) {
	const result = await render(Separator, { target, props });
	return { ...result, separator: page.getByRole('separator') };
}

/** A flex row 40px tall that centers its items, with a button beside where the separator renders. */
const row = () =>
	addToBody(
		'<div style="display: flex; align-items: center; gap: 8px; block-size: 40px"><button type="button">Bold</button></div>'
	) as HTMLElement;

/** The element rendered after the button in `row()`, for a decorative separator, which has no role. */
const lineAfterButton = () =>
	page.getByRole('button', { name: 'Bold' }).element().nextElementSibling!;

describe('Separator', () => {
	it('is a horizontal separator', async () => {
		const { separator } = await setup();

		await expect.element(separator).toBeInTheDocument();
		await expect.element(separator).toHaveAttribute('aria-orientation', 'horizontal');
	});

	it('is a vertical separator', async () => {
		const { separator } = await setup({ orientation: 'vertical' });

		await expect.element(separator).toHaveAttribute('aria-orientation', 'vertical');
	});

	it('follows a new orientation from the parent', async () => {
		const { separator, rerender } = await setup();

		await rerender({ orientation: 'vertical' });

		await expect.element(separator).toHaveAttribute('aria-orientation', 'vertical');
	});

	it('is hidden from assistive technology when decorative', async () => {
		await setup({ decorative: true }, row());
		const line = lineAfterButton();

		expect(line).not.toHaveAttribute('role');
		expect(line).not.toHaveAttribute('aria-orientation');
		expect(page.getByRole('separator').all()).toHaveLength(0);
	});

	it('takes a name from aria-label', async () => {
		const { separator } = await setup({ 'aria-label': 'Account actions' });

		await expect.element(separator).toHaveAccessibleName('Account actions');
	});

	it('is passed over by Tab', async () => {
		await setup({}, betweenButtons());

		await userEvent.click(page.getByRole('button', { name: 'Before' }));
		await userEvent.tab();

		await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
	});

	it('draws a horizontal line as wide as its container, one border wide', async () => {
		const target = addToBody('<div style="inline-size: 300px"></div>') as HTMLElement;
		const { separator } = await setup({}, target);
		const line = rect(separator.element());

		expect(line.width).toBe(300);
		expect(line.height).toBe(1);
	});

	it.each([
		['a block', 'display: block'],
		[
			'a flex column that aligns its items to the start',
			'display: flex; flex-direction: column; align-items: start'
		],
		['a flex row', 'display: flex']
	])('fills %s, less its inline margins', async (_, layout) => {
		const target = addToBody(`<div style="${layout}; inline-size: 300px"></div>`) as HTMLElement;
		const { separator } = await setup({ style: 'margin-inline: 16px' }, target);
		const line = rect(separator.element());

		expect(line.left).toBe(rect(target).left + 16);
		expect(line.width).toBe(268);
	});

	it('draws a decorative vertical line as tall as its flex row, one border wide', async () => {
		await setup({ orientation: 'vertical', decorative: true }, row());
		const line = rect(lineAfterButton());

		expect(line.height).toBe(40);
		expect(line.width).toBe(1);
	});

	it('draws a vertical line as tall as its flex row, one border wide', async () => {
		const target = row();
		const { separator } = await setup({ orientation: 'vertical' }, target);
		const line = rect(separator.element());

		expect(line.height).toBe(40);
		expect(line.width).toBe(1);
		expect(line.top).toBe(rect(target).top);
	});

	it.each([
		['horizontal', 'borderTopColor', 'height'],
		['vertical', 'borderLeftColor', 'width']
	] as const)(
		'draws its %s line in the border color and width tokens',
		async (orientation, color, thickness) => {
			const { separator } = await setup({ orientation }, row());
			overrideToken('--ui-color-border', 'oklch(60% 0.1 30)');
			overrideToken('--ui-border-width', '3px');

			expect(getComputedStyle(separator.element())[color]).toBe('oklch(0.6 0.1 30)');
			expect(rect(separator.element())[thickness]).toBe(3);
		}
	);

	it.each([
		['horizontal', 'borderTopColor'],
		['vertical', 'borderLeftColor']
	] as const)(
		'draws its %s line in the text color in forced colors mode',
		async (orientation, side) => {
			await forceColors();
			const { separator } = await setup({ orientation }, row());

			expect(getComputedStyle(separator.element())[side]).toBe(systemColors('CanvasText')[0]);
		}
	);
});

describe('Separator attributes', () => {
	it('merges a consumer class with its own and passes style through', async () => {
		const { separator } = await setup({
			class: ['spaced', { hidden: false }],
			style: 'margin-block: 12px'
		});

		await expect.element(separator).toHaveClass('separator', 'spaced');
		await expect.element(separator).not.toHaveClass('hidden');
		expect(getComputedStyle(separator.element()).marginBlockStart).toBe('12px');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.thick { border-block-start-width: 4px }</style>');
		const { separator } = await setup({ class: 'thick' });

		expect(rect(separator.element()).height).toBe(4);
	});

	it('passes other attributes to the separator', async () => {
		const { separator } = await setup({ id: 'divider', 'data-testid': 'divider' });

		await expect.element(separator).toHaveAttribute('id', 'divider');
		await expect.element(separator).toHaveAttribute('data-testid', 'divider');
	});

	it('binds ref to the separator', async () => {
		let ref: HTMLDivElement | null | undefined;
		await render(Separator, {
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('separator').element());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<SeparatorProps>[] = [
			// @ts-expect-error `role` is owned.
			{ role: 'presentation' },
			// @ts-expect-error `aria-orientation` is owned.
			{ 'aria-orientation': 'vertical' },
			// @ts-expect-error `children` is owned: a separator's children are presentational.
			{ children: undefined },
			// @ts-expect-error `tabindex` is owned.
			{ tabindex: 0 }
		];
		const { separator } = await setup(Object.assign({}, ...owned) as Partial<SeparatorProps>);

		await expect.element(separator).toHaveAttribute('aria-orientation', 'horizontal');
		await expect.element(separator).not.toHaveAttribute('tabindex');
	});
});
