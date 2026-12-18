import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, server } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Badge, type BadgeProps } from '#lib';
import { addToBody, betweenButtons } from '../fixtures/add-to-body.js';
import { focusByTab } from '../fixtures/focus.js';
import { rect } from '../fixtures/rect.js';
import { forceColors, resolvedColor, systemColors } from '../fixtures/system-colors.js';
import { textSnippet } from '../fixtures/text-snippet.js';
import { overrideToken } from '../fixtures/tokens.js';

type Props = ComponentProps<typeof Badge>;

const tones = [
	['accent', '--ui-color-accent'],
	['success', '--ui-color-success'],
	['warning', '--ui-color-warning'],
	['danger', '--ui-color-danger']
] as const;

const variants = ['neutral', ...tones.map(([variant]) => variant)] as const;

async function setup(props: Partial<Props> = {}, target?: HTMLElement) {
	const result = await render(Badge, {
		target: target ?? (addToBody('<p></p>') as HTMLElement),
		props: { children: textSnippet('In progress'), ...props }
	});
	const badge = result.container.querySelector<HTMLElement>(':scope > span')!;
	return { ...result, badge };
}

describe('Badge', () => {
	it('is a span with no role, holding its content', async () => {
		const { badge } = await setup({
			children: textSnippet('Due <time datetime="2026-12-24">Thursday</time>')
		});

		expect(badge).not.toHaveAttribute('role');
		expect(badge).toHaveTextContent('Due Thursday');
		expect(badge.querySelector('time')).toHaveAttribute('datetime', '2026-12-24');
	});

	it('reads as part of the text around it', async () => {
		const target = addToBody('<button type="button">Issue CMP-4 </button>') as HTMLElement;
		await setup({}, target);

		await expect.element(page.getByRole('button')).toHaveAccessibleName('Issue CMP-4 In progress');
	});

	it('is passed over by Tab', async () => {
		await setup({}, betweenButtons());

		await focusByTab(page.getByRole('button', { name: 'Before' }));
		await focusByTab(page.getByRole('button', { name: 'After' }));
	});

	it('is neutral unless a variant is set', async () => {
		const { badge } = await setup();

		expect(badge).toHaveAttribute('data-variant', 'neutral');
	});

	it.each(variants)('marks a %s badge with its variant', async (variant) => {
		const { badge } = await setup({ variant });

		expect(badge).toHaveAttribute('data-variant', variant);
	});

	it('follows a new variant from the parent', async () => {
		overrideToken('--ui-color-danger', 'oklch(50% 0.2 140)');
		const { badge, rerender } = await setup();

		await rerender({ variant: 'danger' });

		expect(badge).toHaveAttribute('data-variant', 'danger');
		expect(getComputedStyle(badge).borderTopColor).toBe('oklch(0.5 0.2 140)');
	});

	it('draws a neutral badge with no tint, framed in the border color', async () => {
		overrideToken('--ui-color-border', 'oklch(60% 0.05 300)');
		overrideToken('--ui-color-fg', 'oklch(30% 0.1 30)');
		const { badge } = await setup();

		const style = getComputedStyle(badge);
		expect(style.backgroundColor).toBe('rgba(0, 0, 0, 0)');
		expect(style.borderTopStyle).toBe('solid');
		expect(style.borderTopColor).toBe('oklch(0.6 0.05 300)');
		expect(style.color).toBe('oklch(0.3 0.1 30)');
	});

	it.each(tones)(
		'tints a %s badge with 15%% of its token over the background, framed in the token',
		async (variant, token) => {
			overrideToken(token, 'oklch(50% 0.2 140)');
			overrideToken('--ui-color-bg', 'oklch(97% 0.01 60)');
			overrideToken('--ui-color-fg', 'oklch(30% 0.1 30)');
			const { badge } = await setup({ variant });

			const style = getComputedStyle(badge);
			expect(style.backgroundColor).toBe(
				resolvedColor('color-mix(in oklch, oklch(50% 0.2 140) 15%, oklch(97% 0.01 60))')
			);
			expect(style.borderTopColor).toBe('oklch(0.5 0.2 140)');
			expect(style.color).toBe('oklch(0.3 0.1 30)');
		}
	);

	it('frames itself with the border width and small radius tokens', async () => {
		overrideToken('--ui-border-width', '3px');
		overrideToken('--ui-radius-sm', '7px');
		const { badge } = await setup({ variant: 'success' });

		const style = getComputedStyle(badge);
		expect(style.borderTopWidth).toBe('3px');
		expect(style.borderStartStartRadius).toBe('7px');
	});

	it('sizes itself to the text it sits in, in its font', async () => {
		const target = addToBody('<p style="font: 20px serif"></p>') as HTMLElement;
		const { badge } = await setup({}, target);
		const style = getComputedStyle(badge);

		expect(style.fontFamily).toBe('serif');
		expect(style.fontSize).toBe('17.5px');
		expect(parseFloat(style.paddingLeft)).toBeCloseTo(8.75);
	});

	it('wraps a long label inside its container rather than overflowing it', async () => {
		const target = addToBody('<p style="inline-size: 120px"></p>') as HTMLElement;
		const { badge } = await setup({ children: textSnippet('x'.repeat(80)) }, target);

		expect(rect(badge).width).toBeLessThanOrEqual(120);
		expect(rect(badge).height).toBeGreaterThan(40);
	});

	it.each(variants)(
		'frames a %s badge in the system text color in forced colors mode',
		async (variant) => {
			await forceColors();
			const { badge } = await setup({ variant });

			const style = getComputedStyle(badge);
			expect(style.borderTopStyle).toBe('solid');
			expect(style.borderTopWidth).toBe('1px');
			expect(style.borderTopColor).toBe(systemColors('CanvasText')[0]);
		}
	);

	// Safari has no forced colors mode, so WebKit's emulation leaves an author's colors as they are.
	it.skipIf(server.browser === 'webkit').each(tones)(
		'draws a %s badge’s text and tint in the forced colors in forced colors mode',
		async (variant) => {
			await forceColors();
			const { badge } = await setup({ variant });

			const style = getComputedStyle(badge);
			expect(style.color).toBe(systemColors('CanvasText')[0]);
			expect(style.backgroundColor).toBe(systemColors('Canvas')[0]);
		}
	);
});

describe('Badge attributes', () => {
	it('merges a consumer class with its own and passes style through', async () => {
		const { badge } = await setup({
			class: ['status', { hidden: false }],
			style: 'margin-inline-start: 12px'
		});

		expect(badge).toHaveClass('badge', 'status');
		expect(badge).not.toHaveClass('hidden');
		expect(getComputedStyle(badge).marginInlineStart).toBe('12px');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.square { border-radius: 0 }</style>');
		const { badge } = await setup({ class: 'square' });

		expect(getComputedStyle(badge).borderStartStartRadius).toBe('0px');
	});

	it('passes other attributes to the span', async () => {
		const { badge } = await setup({ id: 'status', title: 'Workflow status' });

		expect(badge).toHaveAttribute('id', 'status');
		expect(badge).toHaveAttribute('title', 'Workflow status');
	});

	it('binds ref to the span', async () => {
		let ref: HTMLSpanElement | null | undefined;
		const { container } = await render(Badge, {
			target: addToBody('<p></p>') as HTMLElement,
			props: {
				children: textSnippet('Done'),
				get ref() {
					return ref;
				},
				set ref(element) {
					ref = element;
				}
			}
		});

		expect(ref).toBe(container.querySelector(':scope > span'));
	});

	it('keeps the variant attribute it owns', async () => {
		const owned: Partial<BadgeProps> = { 'data-variant': 'danger' };
		const { badge } = await setup(owned);

		expect(badge).toHaveAttribute('data-variant', 'neutral');
	});
});
