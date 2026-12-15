import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { commands, page, server, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Drawer, type DrawerProps, type DrawerSide } from '#lib';
import {
	expectAccentFocusRing,
	expectAccentHoverTint,
	overrideAccent
} from '../fixtures/accent.js';
import { addToBody } from '../fixtures/add-to-body.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import { isOnTop } from '../fixtures/on-top.js';
import {
	forceColors,
	resolvedColor,
	resolvedLength,
	systemColors
} from '../fixtures/system-colors.js';
import { textSnippet } from '../fixtures/text-snippet.js';
import { expectHeadingTokens, overrideToken } from '../fixtures/tokens.js';
import { resizeViewport } from '../fixtures/viewport.js';

const buttons = '<button type="button">Reset</button><button type="button">Apply</button>';

async function setup(props: Partial<ComponentProps<typeof Drawer>> = {}) {
	const onopenchange = vi.fn();
	const opener = addToBody('<button type="button">Open</button>') as HTMLButtonElement;
	const result = await render(Drawer, {
		heading: textSnippet('Filters'),
		children: textSnippet(buttons),
		onopenchange,
		...props
	});
	const drawer = page.getByRole('dialog', { name: 'Filters' });
	const reset = page.getByRole('button', { name: 'Reset' });
	const apply = page.getByRole('button', { name: 'Apply' });
	return { ...result, drawer, reset, apply, opener, onopenchange };
}

/** Focuses the button outside the drawer, then opens the drawer as that button would. */
async function openFromOpener(props: Partial<ComponentProps<typeof Drawer>> = {}) {
	const result = await setup(props);
	await userEvent.click(result.opener);
	await result.rerender({ open: true });
	await expect.element(result.drawer).toBeVisible();
	return result;
}

/** Presses and releases the primary button at `x`, `y` in the viewport, as a click there would. */
const clickAt = (x: number, y: number) => commands.dragPointer([{ x, y }]);

/** A point on the backdrop, in the middle of the page the end-side drawer leaves clear. */
const backdropPoint = (drawer: Element) => {
	const box = drawer.getBoundingClientRect();
	return { x: box.left / 2, y: box.top + box.height / 2 };
};

describe('Drawer', () => {
	it('renders nothing visible while closed', async () => {
		await setup();

		await expect
			.element(page.getByRole('dialog', { name: 'Filters', includeHidden: true }))
			.not.toBeVisible();
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
	});

	it('opens as a modal dialog named by its heading', async () => {
		const { drawer } = await setup({ open: true });

		await expect.element(drawer).toBeVisible();
		expect(drawer.element().matches(':modal')).toBe(true);
		await expect.element(drawer).toHaveAttribute('aria-modal', 'true');
		await expect.element(page.getByRole('heading', { level: 2, name: 'Filters' })).toBeVisible();
	});

	it('takes its accessible description from description, rendering none without one', async () => {
		const { drawer, rerender } = await setup({
			open: true,
			description: 'Applies to every folder.'
		});

		await expect.element(drawer).toHaveAccessibleDescription('Applies to every folder.');
		await expect.element(page.getByText('Applies to every folder.')).toBeVisible();

		await rerender({ description: undefined });

		await expect.element(drawer).not.toHaveAttribute('aria-describedby');
		await expect.element(page.getByText('Applies to every folder.')).not.toBeInTheDocument();
	});

	it('moves focus to its first tabbable element when it opens', async () => {
		const { reset } = await openFromOpener();

		await expect.element(reset).toHaveFocus();
	});

	it('keeps focus on itself when it holds nothing tabbable', async () => {
		const { drawer } = await openFromOpener({ children: textSnippet('No filters yet.') });
		await expect.element(drawer).toHaveFocus();

		await userEvent.keyboard('{Tab}');
		await expect.element(drawer).toHaveFocus();
		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		await expect.element(drawer).toHaveFocus();
	});

	it('makes the rest of the page inert while open', async () => {
		const { opener, reset } = await openFromOpener();

		// No user action can reach an inert element, so script stands in for assistive technology trying to.
		opener.focus();

		await expect.element(reset).toHaveFocus();
		expect(isOnTop(opener)).toBe(false);
	});

	it('wraps Tab within itself, its close button last', async () => {
		const { reset, apply } = await openFromOpener({ closeLabel: 'Close' });
		const close = page.getByRole('button', { name: 'Close' });
		await expect.element(reset).toHaveFocus();

		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		await expect.element(close).toHaveFocus();
		await userEvent.keyboard('{Tab}');
		await expect.element(reset).toHaveFocus();
		await userEvent.keyboard('{Tab}');
		await expect.element(apply).toHaveFocus();
	});

	it('closes on Escape, reports it and returns focus to where it was', async () => {
		const { drawer, opener, onopenchange } = await openFromOpener();

		await userEvent.keyboard('{Escape}');

		await expect.element(drawer).not.toBeInTheDocument();
		await expect.poll(() => onopenchange).toHaveBeenCalledExactlyOnceWith(false);
		expect(document.activeElement).toBe(opener);
	});

	it('closes from its close button, reports it and returns focus to where it was', async () => {
		const { opener, onopenchange } = await openFromOpener({ closeLabel: 'Close' });

		await userEvent.click(page.getByRole('button', { name: 'Close' }));

		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		expect(onopenchange).toHaveBeenCalledExactlyOnceWith(false);
		await expect.poll(() => document.activeElement).toBe(opener);
	});

	it('closes from a form with method="dialog" in its content, and reports it', async () => {
		const { onopenchange } = await openFromOpener({
			children: textSnippet('<form method="dialog"><button>Done</button></form>')
		});

		await userEvent.click(page.getByRole('button', { name: 'Done' }));

		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		await expect.poll(() => onopenchange).toHaveBeenCalledExactlyOnceWith(false);
	});

	it('closes on a click on the page behind it, reports it and returns focus to where it was', async () => {
		const { drawer, opener, onopenchange } = await openFromOpener();
		const { x, y } = backdropPoint(drawer.element());

		await clickAt(x, y);

		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		expect(onopenchange).toHaveBeenCalledExactlyOnceWith(false);
		await expect.poll(() => document.activeElement).toBe(opener);
	});

	it.each(['start', 'top', 'bottom'] as const)(
		'closes on a click on the page beside it on the %s side',
		async (side) => {
			const { drawer, onopenchange } = await openFromOpener({ side });
			const box = drawer.element().getBoundingClientRect();
			const { innerWidth: width, innerHeight: height } = window;
			const beside = {
				start: { x: (box.right + width) / 2, y: height / 2 },
				top: { x: width / 2, y: (box.bottom + height) / 2 },
				bottom: { x: width / 2, y: box.top / 2 }
			}[side];

			await clickAt(beside.x, beside.y);

			await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
			expect(onopenchange).toHaveBeenCalledExactlyOnceWith(false);
		}
	);

	it('stays open on a click on its own padding or text', async () => {
		const { drawer, onopenchange } = await openFromOpener({
			children: textSnippet('<p>Filters apply to every folder.</p>')
		});
		const box = drawer.element().getBoundingClientRect();

		// Inside its 1rem of padding, below the content, the click lands on the dialog itself.
		await clickAt(box.left + 4, box.bottom - 4);
		await userEvent.click(page.getByText('Filters apply to every folder.'));

		await expect.element(drawer).toBeVisible();
		expect(onopenchange).not.toHaveBeenCalled();
	});

	it('stays open on a click on its own content placed outside its box', async () => {
		// A fixed or top-layer element, such as a menu hanging past the drawer's edge, escapes its box.
		const { drawer, onopenchange } = await openFromOpener({
			children: textSnippet(
				'<button type="button" style="position: fixed; inset-block-start: 0; inset-inline-start: 0">Outside</button>'
			)
		});
		const outside = page.getByRole('button', { name: 'Outside' });
		expect(outside.element().getBoundingClientRect().right).toBeLessThan(
			drawer.element().getBoundingClientRect().left
		);

		await userEvent.click(outside);

		await expect.element(drawer).toBeVisible();
		expect(onopenchange).not.toHaveBeenCalled();
	});

	it('stays open when a press inside it is released over the page behind', async () => {
		const { drawer, onopenchange } = await openFromOpener({
			children: textSnippet('<p>Filters apply to every folder.</p>')
		});
		const text = page.getByText('Filters apply to every folder.').element().getBoundingClientRect();
		const outside = backdropPoint(drawer.element());

		await commands.dragPointer([{ x: text.left + 4, y: text.top + text.height / 2 }, outside]);

		await expect.element(drawer).toBeVisible();
		expect(onopenchange).not.toHaveBeenCalled();
	});

	it('stays open when a press on the page behind is released inside it', async () => {
		const { drawer, onopenchange } = await openFromOpener();
		const box = drawer.element().getBoundingClientRect();
		const outside = backdropPoint(drawer.element());

		await commands.dragPointer([outside, { x: box.left + 4, y: box.bottom - 4 }]);

		await expect.element(drawer).toBeVisible();
		expect(onopenchange).not.toHaveBeenCalled();
	});

	it('stays open on a click with no pointer press, as from assistive technology', async () => {
		const { drawer, onopenchange } = await openFromOpener();

		// Assistive technology clicks without pressing a pointer, at no point in particular, which
		// userEvent can't produce.
		(drawer.element() as HTMLDialogElement).click();

		await expect.element(drawer).toBeVisible();
		expect(onopenchange).not.toHaveBeenCalled();
	});

	it('stays open on a click with no pointer press after a backdrop press released inside it', async () => {
		const { drawer, onopenchange } = await openFromOpener();
		const box = drawer.element().getBoundingClientRect();
		await commands.dragPointer([
			backdropPoint(drawer.element()),
			{ x: box.left + 4, y: box.bottom - 4 }
		]);

		// Assistive technology clicks without pressing a pointer, which userEvent can't produce.
		(drawer.element() as HTMLDialogElement).click();

		await expect.element(drawer).toBeVisible();
		expect(onopenchange).not.toHaveBeenCalled();
	});

	it('returns focus to where it was when the parent closes it', async () => {
		const { opener, rerender } = await openFromOpener();

		await rerender({ open: false });

		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		expect(document.activeElement).toBe(opener);
	});

	it('writes the open state back through bind:open', async () => {
		let bound = true;
		await render(Drawer, {
			heading: textSnippet('Filters'),
			children: textSnippet(buttons),
			closeLabel: 'Close',
			get open() {
				return bound;
			},
			set open(next) {
				bound = next;
			}
		});

		await userEvent.click(page.getByRole('button', { name: 'Close' }));

		expect(bound).toBe(false);
	});

	it('opens and closes with an open state set by the parent, without reporting it', async () => {
		const { drawer, rerender, onopenchange } = await setup();

		await rerender({ open: true });
		await expect.element(drawer).toBeVisible();
		await rerender({ open: false });
		await expect.element(drawer).not.toBeInTheDocument();

		expect(onopenchange).not.toHaveBeenCalled();
	});

	it('renders a close button only when given its label', async () => {
		const { rerender } = await setup({ open: true });

		await expect.element(page.getByRole('button', { name: 'Close' })).not.toBeInTheDocument();

		await rerender({ closeLabel: 'Close' });

		const close = page.getByRole('button', { name: 'Close' });
		await expect.element(close).toHaveAttribute('type', 'button');
		expect(close.element().querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
	});

	it('pins itself to the end edge by default, at full height and 20rem wide, over the page', async () => {
		await resizeViewport(1280, 800);
		const { drawer, opener } = await setup({ open: true });

		const box = drawer.element().getBoundingClientRect();
		expect(box.right).toBe(document.documentElement.clientWidth);
		expect(box.top).toBe(0);
		expect(box.height).toBe(window.innerHeight);
		expect(box.width).toBe(resolvedLength('20rem'));
		expect(getComputedStyle(drawer.element()).borderInlineStartStyle).toBe('solid');
		expect(isOnTop(opener)).toBe(false);
	});

	it('pins itself to the start edge, with its border on its inner side', async () => {
		await resizeViewport(1280, 800);
		const { drawer } = await setup({ open: true, side: 'start' });

		const box = drawer.element().getBoundingClientRect();
		expect(box.left).toBe(0);
		expect(box.top).toBe(0);
		expect(box.height).toBe(window.innerHeight);
		expect(box.width).toBe(resolvedLength('20rem'));
		const style = getComputedStyle(drawer.element());
		expect(style.borderInlineEndStyle).toBe('solid');
		expect(style.borderInlineStartStyle).toBe('none');
	});

	it.each([
		['top', (box: DOMRect) => box.top, 'borderBlockEndStyle'],
		['bottom', (box: DOMRect) => window.innerHeight - box.bottom, 'borderBlockStartStyle']
	] as const)(
		'pins itself to the %s edge at full width, as tall as its content',
		async (side, gap, border) => {
			const { drawer } = await setup({ open: true, side });
			const element = drawer.element();

			const box = element.getBoundingClientRect();
			// A fixed bottom edge can land on a fractional pixel, as Firefox lays it out.
			expect(gap(box)).toBeCloseTo(0, 3);
			expect(box.left).toBe(0);
			expect(box.width).toBe(document.documentElement.clientWidth);
			expect(box.height).toBeLessThan(window.innerHeight / 2);
			expect(element.scrollHeight).toBe(element.clientHeight);
			expect(getComputedStyle(element)[border]).toBe('solid');
		}
	);

	it.each([
		['start', 'right', 'the page'],
		['end', 'left', 'the page'],
		['start', 'right', 'a subtree'],
		['end', 'left', 'a subtree']
	] as const)(
		'pins the %s side to the %s edge in right-to-left text on %s',
		async (side: DrawerSide, edge, scope) => {
			await resizeViewport(1280, 800);
			if (scope === 'the page') rightToLeftPage();
			const target = addToBody(`<div ${scope === 'a subtree' ? 'dir="rtl"' : ''}></div>`);
			await render(Drawer, {
				target: target as HTMLElement,
				props: { heading: textSnippet('Filters'), children: textSnippet(buttons), open: true, side }
			});

			const box = page.getByRole('dialog').element().getBoundingClientRect();
			const width = document.documentElement.clientWidth;
			expect(edge === 'right' ? width - box.right : box.left).toBe(0);
			expect(box.width).toBe(resolvedLength('20rem'));
		}
	);

	it.each([
		['ltr', (box: DOMRect, close: DOMRect) => box.right - close.right],
		['rtl', (box: DOMRect, close: DOMRect) => close.left - box.left]
	] as const)(
		'in %s, puts the close button in the top end corner, clear of the heading',
		async (dir, endGap) => {
			const container = addToBody(`<div dir="${dir}"></div>`) as HTMLElement;
			await render(Drawer, {
				target: container,
				props: {
					heading: textSnippet('A heading long enough to reach the close button in its corner'),
					children: textSnippet('Content'),
					closeLabel: 'Close',
					open: true
				}
			});

			const box = page.getByRole('dialog').element().getBoundingClientRect();
			const close = page.getByRole('button', { name: 'Close' }).element().getBoundingClientRect();
			const heading = page.getByRole('heading').element();
			const headingBox = heading.getBoundingClientRect();
			const endPadding = parseFloat(getComputedStyle(heading).paddingInlineEnd);

			// The end side's border is on its start side, so the button sits the 12px of --ui-space-3
			// from the end edge itself.
			expect(endGap(box, close)).toBeCloseTo(12, 0);
			expect(close.top - box.top).toBeCloseTo(12, 0);
			if (dir === 'ltr') expect(headingBox.right - endPadding).toBeLessThanOrEqual(close.left);
			else expect(headingBox.left + endPadding).toBeGreaterThanOrEqual(close.right);
		}
	);

	it('keeps 4rem of the page clear beside it on a narrow viewport', async () => {
		await resizeViewport(300, 800);
		const { drawer } = await setup({ open: true });

		await expect.poll(() => drawer.element().getBoundingClientRect().left).toBeCloseTo(64, 0);
		expect(drawer.element().getBoundingClientRect().right).toBe(
			document.documentElement.clientWidth
		);
	});

	it('keeps 4rem of the page clear above a bottom drawer too tall for it, scrolling its content', async () => {
		const paragraphs = Array.from({ length: 60 }, () => '<p>A filter.</p>').join('');
		const { drawer } = await setup({
			open: true,
			side: 'bottom',
			children: textSnippet(paragraphs)
		});
		const element = drawer.element();

		expect(element.getBoundingClientRect().top).toBeCloseTo(64, 0);
		expect(element.scrollHeight).toBeGreaterThan(element.clientHeight);
	});

	it('scrolls content too tall for a side drawer, keeping it to the viewport’s height', async () => {
		const paragraphs = Array.from({ length: 60 }, () => '<p>A filter.</p>').join('');
		const { drawer } = await setup({ open: true, children: textSnippet(paragraphs) });
		const element = drawer.element();

		expect(element.getBoundingClientRect().height).toBe(window.innerHeight);
		expect(element.scrollHeight).toBeGreaterThan(element.clientHeight);
	});

	it('takes its size from --drawer-inline-size and --drawer-block-size', async () => {
		await resizeViewport(1280, 800);
		const { drawer, rerender } = await setup({
			open: true,
			style: '--drawer-inline-size: 30rem; --drawer-block-size: 15rem'
		});

		expect(drawer.element().getBoundingClientRect().width).toBe(resolvedLength('30rem'));

		await rerender({ side: 'top' });

		expect(drawer.element().getBoundingClientRect().height).toBe(resolvedLength('15rem'));
	});

	it('keeps its inner edge in forced colors, where its shadow and background go', async () => {
		await forceColors();
		const { drawer } = await setup({ open: true });

		const style = getComputedStyle(drawer.element());
		expect(style.borderInlineStartStyle).toBe('solid');
		expect(parseFloat(style.borderInlineStartWidth)).toBeGreaterThan(0);
	});

	// Safari has no forced colors mode, so WebKit's emulation leaves an author's colors as they are.
	it.skipIf(server.browser === 'webkit')(
		'draws its inner edge in the forced text color',
		async () => {
			await forceColors();
			const { drawer } = await setup({ open: true });

			expect(getComputedStyle(drawer.element()).borderInlineStartColor).toBe(
				systemColors('CanvasText')[0]
			);
		}
	);

	it('dims the page behind it with the backdrop token, which a subtree theme and a consumer class override', async () => {
		addToBody('<style>.filters::backdrop { background: oklch(50% 0.1 140 / 0.5) }</style>');
		const backdrop = (element: Element) => getComputedStyle(element, '::backdrop').backgroundColor;
		const { drawer, rerender } = await setup({ open: true });
		expect(backdrop(drawer.element())).toBe(resolvedColor('var(--ui-color-backdrop)'));

		drawer
			.element()
			.parentElement!.style.setProperty('--ui-color-backdrop', 'oklch(30% 0.1 140 / 0.7)');
		expect(backdrop(drawer.element())).toBe('oklch(0.3 0.1 140 / 0.7)');

		await rerender({ class: 'filters' });
		expect(backdrop(drawer.element())).toBe('oklch(0.5 0.1 140 / 0.5)');
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const { drawer } = await setup({ open: true });
		const style = () => getComputedStyle(drawer.element());

		overrideToken('--ui-color-bg', 'oklch(95% 0.02 140)');
		overrideToken('--ui-color-fg', 'oklch(30% 0.1 140)');
		overrideToken('--ui-color-border', 'oklch(50% 0.1 140)');
		overrideToken('--ui-border-width', '3px');

		expect(style().backgroundColor).toBe('oklch(0.95 0.02 140)');
		expect(style().color).toBe('oklch(0.3 0.1 140)');
		expect(style().borderInlineStartColor).toBe('oklch(0.5 0.1 140)');
		expect(style().borderInlineStartWidth).toBe('3px');
	});

	it('colors its description with the muted foreground token', async () => {
		await setup({ open: true, description: 'Applies to every folder.' });

		overrideToken('--ui-color-fg-muted', 'oklch(45% 0.1 140)');

		expect(getComputedStyle(page.getByText('Applies to every folder.').element()).color).toBe(
			'oklch(0.45 0.1 140)'
		);
	});

	it('sets its heading in the heading tokens, which consumers can override', async () => {
		await setup({ open: true });
		expectHeadingTokens(page.getByRole('heading', { name: 'Filters' }).element());
	});

	it('takes the surrounding font', async () => {
		const wrapper = fontWrapper();
		await render(Drawer, {
			target: wrapper,
			props: { heading: textSnippet('Filters'), children: textSnippet(buttons), open: true }
		});

		expect(fontOf(page.getByRole('button', { name: 'Reset' }).element().parentElement!)).toEqual(
			fontOf(wrapper)
		);
	});

	it('draws a focus ring on its close button in the accent color for keyboard focus', async () => {
		await openFromOpener({ closeLabel: 'Close' });
		overrideAccent();
		const close = page.getByRole('button', { name: 'Close' });

		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');

		await expect.element(close).toHaveFocus();
		expectAccentFocusRing(close.element());
	});

	it('tints its close button with the accent on hover', async () => {
		await setup({ open: true, closeLabel: 'Close' });
		overrideAccent();

		await expectAccentHoverTint(page.getByRole('button', { name: 'Close' }));
	});
});

describe('Drawer attributes', () => {
	it('merges a consumer class with its own and passes style and other attributes to the dialog', async () => {
		await resizeViewport(1280, 800);
		const { drawer } = await setup({
			open: true,
			class: ['filters', { hidden: false }],
			style: 'inline-size: 25rem',
			'data-testid': 'filters'
		});
		const element = drawer.element();

		expect([...element.classList]).toEqual(expect.arrayContaining(['drawer', 'filters']));
		expect(element.classList).not.toContain('hidden');
		expect(element.getBoundingClientRect().width).toBe(resolvedLength('25rem'));
		await expect.element(drawer).toHaveAttribute('data-testid', 'filters');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.filters { padding: 0 }</style>');
		const { drawer } = await setup({ open: true, class: 'filters' });

		expect(getComputedStyle(drawer.element()).paddingTop).toBe('0px');
	});

	it('binds ref to the dialog', async () => {
		let ref: HTMLDialogElement | null | undefined;
		await render(Drawer, {
			heading: textSnippet('Filters'),
			children: textSnippet(buttons),
			open: true,
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('dialog').element());
	});

	it('appends a consumer aria-describedby after its description', async () => {
		addToBody('<p id="note">Saved filters stay.</p>');
		const { drawer } = await setup({
			open: true,
			description: 'Applies to every folder.',
			'aria-describedby': 'note'
		});

		await expect
			.element(drawer)
			.toHaveAccessibleDescription('Applies to every folder. Saved filters stay.');
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<DrawerProps>[] = [
			// @ts-expect-error `aria-modal` is owned.
			{ 'aria-modal': 'false' },
			// @ts-expect-error `aria-labelledby` is owned.
			{ 'aria-labelledby': 'elsewhere' },
			// @ts-expect-error `role` is owned.
			{ role: 'alertdialog' }
		];
		const { drawer } = await setup({
			...(Object.assign({}, ...owned) as Partial<DrawerProps>),
			open: true
		});

		await expect.element(drawer).toHaveAttribute('aria-modal', 'true');
		await expect.element(drawer).toHaveAccessibleName('Filters');
		await expect.element(drawer).not.toHaveAttribute('role');
	});

	it('runs a consumer onclose before its own', async () => {
		const onclose = vi.fn();
		const { onopenchange } = await openFromOpener({ onclose });

		await userEvent.keyboard('{Escape}');

		await expect.poll(() => onopenchange).toHaveBeenCalledExactlyOnceWith(false);
		expect(onclose).toHaveBeenCalledExactlyOnceWith(expect.any(Event));
		expect(onclose.mock.invocationCallOrder[0]).toBeLessThan(
			onopenchange.mock.invocationCallOrder[0]
		);
	});

	it('leaves Tab to the browser when a consumer onkeydown prevents the default', async () => {
		const onkeydown = vi.fn((event: KeyboardEvent) => {
			if (event.key === 'Tab') event.preventDefault();
		});
		const { apply } = await openFromOpener({ onkeydown });
		await userEvent.click(apply);

		await userEvent.keyboard('{Tab}');

		expect(onkeydown).toHaveBeenCalledExactlyOnceWith(expect.any(KeyboardEvent));
		await expect.element(apply).toHaveFocus();
	});

	it.each([
		['onpointerdown', 'pointerdown'],
		['onclick', 'click']
	] as const)(
		'stays open on a backdrop click when a consumer %s prevents the default',
		async (prop, type) => {
			const handler = vi.fn((event: Event) => {
				if (event.type === type) event.preventDefault();
			});
			const { drawer, onopenchange } = await openFromOpener({ [prop]: handler });
			const { x, y } = backdropPoint(drawer.element());

			await clickAt(x, y);

			expect(handler).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type }));
			await expect.element(drawer).toBeVisible();
			expect(onopenchange).not.toHaveBeenCalled();
		}
	);

	it('stays open when a consumer oncancel prevents Escape', async () => {
		const oncancel = vi.fn((event: Event) => {
			event.preventDefault();
		});
		const { drawer, onopenchange } = await openFromOpener({ oncancel });

		await userEvent.keyboard('{Escape}');

		await expect.poll(() => oncancel).toHaveBeenCalledExactlyOnceWith(expect.any(Event));
		await expect.element(drawer).toBeVisible();
		expect(onopenchange).not.toHaveBeenCalled();
	});
});
