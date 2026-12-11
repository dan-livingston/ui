import type { Snippet } from 'svelte';
import { beforeEach, describe, expect, it, onTestFinished } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import type { PopupTargetOptions } from '#lib/popup/create-popup.js';
import PopupFixture from '../fixtures/PopupFixture.svelte';
import { rightToLeftPage } from '../fixtures/direction.js';
import { isOnTop } from '../fixtures/on-top.js';
import { textSnippet } from '../fixtures/text-snippet.js';

const centered = 'padding: 40vh 0 0 40vw';

type FixtureProps = Partial<PopupTargetOptions> & {
	id?: string;
	frame?: string;
	dir?: 'ltr' | 'rtl';
	children?: Snippet;
};

async function setup(props: FixtureProps = {}) {
	const result = await render(PopupFixture, { open: true, frame: centered, ...props });
	const id = props.id ?? 'fixture';
	const anchor = page.getByRole('button', { name: `Anchor ${id}` });
	const popup = page.getByRole('dialog', { name: `Popup ${id}`, includeHidden: true });
	const rects = () => ({
		anchor: anchor.element().getBoundingClientRect(),
		popup: popup.element().getBoundingClientRect()
	});
	return { ...result, anchor, popup, rects };
}

const gap = 4;

/**
 * Decimal places alignment is checked to. Firefox and WebKit snap layout to a 60th and a 64th of a
 * pixel, so a centered popup can land one of those units off the anchor's center.
 */
const alignPrecision = 1;

describe('createPopup', () => {
	it('opens and closes with `open`', async () => {
		const { popup, rerender } = await setup({ open: false });
		await expect.element(popup).not.toBeVisible();

		await rerender({ open: true });
		await expect.element(popup).toBeVisible();

		await rerender({ open: false });
		await expect.element(popup).not.toBeVisible();
	});

	it.each([
		['bottom', ({ anchor, popup }: Rects) => popup.top - anchor.bottom],
		['top', ({ anchor, popup }: Rects) => anchor.top - popup.bottom],
		['end', ({ anchor, popup }: Rects) => popup.left - anchor.right],
		['start', ({ anchor, popup }: Rects) => anchor.left - popup.right]
	] as const)('places the popup on the %s side, a small gap away', async (side, distance) => {
		const { rects } = await setup({ side });

		expect(distance(rects())).toBeCloseTo(gap);
	});

	it.each([
		['start', ({ anchor, popup }: Rects) => [popup.left, anchor.left]],
		[
			'center',
			({ anchor, popup }: Rects) => [popup.x + popup.width / 2, anchor.x + anchor.width / 2]
		],
		['end', ({ anchor, popup }: Rects) => [popup.right, anchor.right]]
	] as const)('aligns a popup below the anchor to its %s', async (align, edges) => {
		const { rects } = await setup({ side: 'bottom', align });

		const [popup, anchor] = edges(rects());
		expect(popup).toBeCloseTo(anchor, alignPrecision);
	});

	it.each([
		['start', ({ anchor, popup }: Rects) => [popup.top, anchor.top]],
		[
			'center',
			({ anchor, popup }: Rects) => [popup.y + popup.height / 2, anchor.y + anchor.height / 2]
		],
		['end', ({ anchor, popup }: Rects) => [popup.bottom, anchor.bottom]]
	] as const)('aligns a popup beside the anchor to its %s', async (align, edges) => {
		const { rects } = await setup({
			side: 'end',
			align,
			children: textSnippet('Popup<br>Popup<br>Popup<br>Popup')
		});

		const [popup, anchor] = edges(rects());
		expect(popup).toBeCloseTo(anchor, alignPrecision);
	});

	it.each([
		[
			'bottom',
			'top',
			'padding: calc(100vh - 3rem) 0 0 40vw',
			({ anchor, popup }: Rects) => anchor.top - popup.bottom
		],
		[
			'top',
			'bottom',
			'padding: 0.5rem 0 0 40vw',
			({ anchor, popup }: Rects) => popup.top - anchor.bottom
		],
		[
			'end',
			'start',
			'padding: 40vh 0 0 calc(100vw - 9rem)',
			({ anchor, popup }: Rects) => anchor.left - popup.right
		],
		[
			'start',
			'end',
			'padding: 40vh 0 0 0.5rem',
			({ anchor, popup }: Rects) => popup.left - anchor.right
		]
	] as const)(
		'flips a %s popup to the %s when there is no room',
		async (side, _, frame, distance) => {
			const { rects } = await setup({ side, frame });

			expect(distance(rects())).toBeCloseTo(gap);
		}
	);

	it('with flipAlign, swaps its alignment when it does not fit along the anchor', async () => {
		const { rects } = await setup({
			side: 'bottom',
			align: 'start',
			flipAlign: true,
			frame: 'padding: 40vh 0 0 calc(100vw - 9rem)',
			children: textSnippet('A'.repeat(20))
		});

		const { anchor, popup } = rects();
		expect(popup.top - anchor.bottom).toBeCloseTo(gap);
		expect(popup.right).toBeCloseTo(anchor.right, alignPrecision);
	});

	it('with flipAlign, flips both ways from an anchor in the viewport’s far corner', async () => {
		const { rects } = await setup({
			side: 'bottom',
			align: 'start',
			flipAlign: true,
			frame: 'padding: calc(100vh - 3rem) 0 0 calc(100vw - 9rem)',
			children: textSnippet('A'.repeat(20))
		});

		const { anchor, popup } = rects();
		expect(anchor.top - popup.bottom).toBeCloseTo(gap);
		expect(popup.right).toBeCloseTo(anchor.right, alignPrecision);
	});

	describe.each(['page', 'subtree'] as const)('in a right-to-left %s', (scope) => {
		const frame = 'padding: 40vh 40vw 0 0';
		const dir = scope === 'subtree' ? 'rtl' : undefined;
		// Firefox misplaces a top-layer popup whose direction differs from the page's, whatever
		// position-area keywords it is given: https://bugzilla.mozilla.org/show_bug.cgi?id=2019601
		const unsupported = scope === 'subtree' && server.browser === 'firefox';

		beforeEach(() => {
			if (scope === 'page') rightToLeftPage();
		});

		it.skipIf(unsupported).each([
			['end', ({ anchor, popup }: Rects) => anchor.left - popup.right],
			['start', ({ anchor, popup }: Rects) => popup.left - anchor.right]
		] as const)('places the popup on the %s side, a small gap away', async (side, distance) => {
			const { rects } = await setup({ side, frame, dir });

			expect(distance(rects())).toBeCloseTo(gap);
		});

		it.skipIf(unsupported).each([
			['start', ({ anchor, popup }: Rects) => [popup.right, anchor.right]],
			['end', ({ anchor, popup }: Rects) => [popup.left, anchor.left]]
		] as const)('aligns a popup below the anchor to its %s', async (align, edges) => {
			const { rects } = await setup({ side: 'bottom', align, frame, dir });

			const [popup, anchor] = edges(rects());
			expect(popup).toBeCloseTo(anchor, alignPrecision);
		});
	});

	it('matches the anchor width exactly, wrapping long content', async () => {
		const { rects } = await setup({ matchWidth: 'exact', children: textSnippet('A '.repeat(40)) });

		const { anchor, popup } = rects();
		expect(popup.width).toBeCloseTo(anchor.width);
	});

	it.each([
		['short', 'A', (anchor: number, popup: number) => expect(popup).toBeCloseTo(anchor)],
		[
			'long',
			'A'.repeat(60),
			(anchor: number, popup: number) => expect(popup).toBeGreaterThan(anchor)
		]
	])('makes %s content at least as wide as the anchor', async (_, text, check) => {
		const { rects } = await setup({ matchWidth: 'min', children: textSnippet(text) });

		const { anchor, popup } = rects();
		check(anchor.width, popup.width);
	});

	it('sizes to its content without matchWidth', async () => {
		const { rects } = await setup({ children: textSnippet('A') });

		const { anchor, popup } = rects();
		expect(popup.width).toBeLessThan(anchor.width);
	});

	it("drops the browser's popover look, inheriting its text color", async () => {
		const { popup } = await setup({ frame: `${centered}; color: oklch(50% 0.2 140)` });

		const style = getComputedStyle(popup.element());
		expect(style.padding).toBe('0px');
		expect(style.borderTopWidth).toBe('0px');
		expect(style.backgroundColor).toBe('rgba(0, 0, 0, 0)');
		expect(style.color).toBe('oklch(0.5 0.2 140)');
	});

	it("keeps a component's look over the reset, even when the component's styles load first", async () => {
		const early = document.createElement('style');
		early.textContent = ':where([data-ui-popup]) { padding: 3px; border: 2px solid }';
		document.head.prepend(early);
		onTestFinished(() => early.remove());

		const { popup } = await setup();

		const style = getComputedStyle(popup.element());
		expect([style.paddingTop, style.borderTopWidth]).toEqual(['3px', '2px']);
	});

	// Only Chromium hides a popup whose anchor scrolls out of view; Firefox and WebKit keep it shown.
	it.runIf(server.browser === 'chromium')(
		'hides the popup while its anchor is scrolled out of view',
		async () => {
			const { anchor, popup, rects } = await setup({
				frame:
					'box-sizing: border-box; margin-top: 20rem; height: 6rem; overflow: auto; padding-top: 4rem; display: grid; grid-template-rows: auto 50rem'
			});
			expect(isOnTop(popup.element())).toBe(true);

			await userEvent.wheel(anchor, { delta: { y: 20 * 16 } });
			const frame = anchor.element().closest('.frame')!;
			await expect.poll(() => frame.scrollTop).toBeGreaterThan(7 * 16);

			await expect.poll(() => isOnTop(popup.element())).toBe(false);
			expect(rects().popup.top).toBeGreaterThan(0);
		}
	);

	it('anchors a popup whose ID holds characters a CSS name cannot', async () => {
		const { rects } = await setup({ id: 'app:form.1 x' });

		const { anchor, popup } = rects();
		expect(popup.left).toBeCloseTo(anchor.left);
		expect(popup.top - anchor.bottom).toBeCloseTo(gap);
	});

	it('keeps each popup on its own anchor', async () => {
		const one = await setup({ id: 'one', frame: '' });
		const two = await setup({ id: 'two', frame: 'padding-left: 20rem' });

		for (const { anchor, popup } of [one.rects(), two.rects()]) {
			expect(popup.left).toBeCloseTo(anchor.left);
			expect(popup.top - anchor.bottom).toBeCloseTo(gap);
		}
	});

	it('lets consumer styles win', async () => {
		const sheet = new CSSStyleSheet();
		sheet.replaceSync('[data-ui-popup] { margin: 0 }');
		document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
		onTestFinished(() => {
			document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== sheet);
		});

		const { rects } = await setup();

		const { anchor, popup } = rects();
		expect(popup.top).toBeCloseTo(anchor.bottom);
	});
});

type Rects = { anchor: DOMRect; popup: DOMRect };
