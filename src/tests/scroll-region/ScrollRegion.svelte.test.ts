import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { ScrollRegion, type ScrollRegionProps } from '#lib';
import { focusByTab } from '../fixtures/focus.js';
import { expectAccentFocusRing, overrideAccent } from '../fixtures/accent.js';
import { addToBody, betweenButtons } from '../fixtures/add-to-body.js';
import { rect } from '../fixtures/rect.js';
import { expectForcedFocusRing, forceColors, systemColors } from '../fixtures/system-colors.js';
import ScrollRegionFixture from '../fixtures/ScrollRegionFixture.svelte';
import { textSnippet } from '../fixtures/text-snippet.js';
import { overrideToken } from '../fixtures/tokens.js';
import { frames } from '../fixtures/wait.js';

type FixtureProps = ComponentProps<typeof ScrollRegionFixture>;

/**
 * Renders a scroll region named Planets, holding text 40rem wide, into a container `width` wide,
 * between buttons named Before and After.
 */
async function setupIn(width: string, props: Partial<FixtureProps> = {}) {
	const container = betweenButtons();
	container.style.cssText = `width: ${width}`;
	const result = await render(ScrollRegionFixture, {
		target: container,
		props: { 'aria-label': 'Planets', ...props }
	});
	const content = page.getByText('Planets by distance from the Sun');
	const scroller = content.element().parentElement as HTMLDivElement;
	return { ...result, container, content, scroller };
}

const before = () => page.getByRole('button', { name: 'Before' });
const after = () => page.getByRole('button', { name: 'After' });

describe('ScrollRegion', () => {
	it('fills its container and takes no tab stop, role or name where its content fits', async () => {
		const { scroller } = await setupIn('60rem');

		expect(rect(scroller).width).toBe(960);
		expect(scroller.hasAttribute('tabindex')).toBe(false);
		expect(scroller.hasAttribute('role')).toBe(false);
		expect(scroller.hasAttribute('aria-label')).toBe(false);

		await before().click();
		await userEvent.tab();
		await expect.element(after()).toHaveFocus();
	});

	it('is a tab stop and a region named by aria-label while its content overflows, so the keyboard can scroll it', async () => {
		const { scroller } = await setupIn('12rem');

		await expect.poll(() => scroller.getAttribute('tabindex')).toBe('0');
		const region = page.getByRole('region', { name: 'Planets' });
		expect(region.element()).toBe(scroller);
		await before().click();
		await focusByTab(region);
		await userEvent.keyboard('{ArrowRight}');

		await expect.poll(() => scroller.scrollLeft).toBeGreaterThan(0);
	});

	it('scrolls sideways inside its container, leaving the page unscrolled', async () => {
		// A grid track sizes to its items' min-content contributions, which a scroller mustn't pass on.
		const { scroller } = await setupIn('12rem; display: grid');

		expect(rect(scroller).width).toBe(192);
		expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth);
		expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth);
	});

	it('scrolls content taller than a block size it is given', async () => {
		const { scroller } = await setupIn('60rem', {
			contentBlockSize: '40rem',
			style: 'max-block-size: 10rem'
		});

		expect(rect(scroller).height).toBe(160);
		await expect.poll(() => scroller.getAttribute('tabindex')).toBe('0');
		await before().click();
		await focusByTab(page.getByRole('region', { name: 'Planets' }));
		await userEvent.keyboard('{ArrowDown}');

		await expect.poll(() => scroller.scrollTop).toBeGreaterThan(0);
	});

	it('is a tab stop before a control inside it while its content overflows', async () => {
		// Chrome and Firefox make a scroller a tab stop themselves only while nothing in it is focusable.
		const { scroller } = await setupIn('12rem', { withButton: true });
		await expect.poll(() => scroller.getAttribute('tabindex')).toBe('0');

		await before().click();
		await focusByTab(page.getByRole('region', { name: 'Planets' }));
		await userEvent.tab();
		await expect.element(page.getByRole('button', { name: 'Inside' })).toHaveFocus();
	});

	it('names the region by aria-labelledby', async () => {
		addToBody('<h2 id="heading">Inner planets</h2>');
		const { scroller } = await setupIn('12rem', {
			'aria-label': undefined,
			'aria-labelledby': 'heading'
		});

		await expect.element(page.getByRole('region', { name: 'Inner planets' })).toBeInTheDocument();
		expect(scroller.getAttribute('aria-labelledby')).toBe('heading');
		expect(scroller.hasAttribute('aria-label')).toBe(false);
	});

	it('is a tab stop but no region, and has no name, while its content overflows unnamed', async () => {
		const { scroller } = await setupIn('12rem', { 'aria-label': undefined });

		await expect.poll(() => scroller.getAttribute('tabindex')).toBe('0');
		expect(scroller.hasAttribute('role')).toBe(false);
		expect(scroller.hasAttribute('aria-label')).toBe(false);
		expect(page.getByRole('region').elements()).toEqual([]);
	});

	it.each([
		['empty', ''],
		['null', null]
	])(
		'puts no name on the scroller while its content overflows with an %s name',
		async (_, name) => {
			const { scroller } = await setupIn('12rem', { 'aria-label': name, 'aria-labelledby': name });

			await expect.poll(() => scroller.getAttribute('tabindex')).toBe('0');
			expect(scroller.hasAttribute('role')).toBe(false);
			expect(scroller.hasAttribute('aria-label')).toBe(false);
			expect(scroller.hasAttribute('aria-labelledby')).toBe(false);
		}
	);

	it('renames the region when its name changes after mount', async () => {
		const { scroller, rerender } = await setupIn('12rem');
		await expect.poll(() => scroller.getAttribute('role')).toBe('region');

		await rerender({ 'aria-label': 'Inner planets' });
		await expect.element(page.getByRole('region', { name: 'Inner planets' })).toBeInTheDocument();

		await rerender({ 'aria-label': undefined });
		await expect.poll(() => scroller.hasAttribute('role')).toBe(false);
		expect(scroller.getAttribute('tabindex')).toBe('0');
	});

	it('follows a container that narrows or widens after mount', async () => {
		const { container, scroller } = await setupIn('60rem');

		container.style.width = '12rem';
		await expect.poll(() => scroller.getAttribute('tabindex')).toBe('0');
		expect(scroller.getAttribute('role')).toBe('region');
		expect(scroller.getAttribute('aria-label')).toBe('Planets');

		container.style.width = '60rem';
		await expect.poll(() => scroller.hasAttribute('tabindex')).toBe(false);
		expect(scroller.hasAttribute('role')).toBe(false);
		expect(scroller.hasAttribute('aria-label')).toBe(false);
	});

	it('follows content that grows past its width after mount', async () => {
		const { content, scroller } = await setupIn('30rem', { contentInlineSize: '10rem' });
		await expect.poll(() => scroller.hasAttribute('tabindex')).toBe(false);
		// The scroller's own box mustn't change, or watching it alone would catch the change: classic
		// scrollbars would take room as the content starts to overflow, and the scroller would grow
		// shorter as the content's text unwraps.
		scroller.style.scrollbarWidth = 'none';
		scroller.style.blockSize = `${scroller.clientHeight}px`;
		// Past the observers' first report, which would see the change whatever they watch.
		await frames();

		// Not through props, which would rebuild the attachment: only watching the content catches it.
		(content.element() as HTMLElement).style.inlineSize = '60rem';

		await expect.poll(() => scroller.getAttribute('tabindex')).toBe('0');
	});

	it('draws its content in the foreground color token', async () => {
		overrideToken('--ui-color-fg', 'oklch(30% 0.1 30)');
		const { content } = await setupIn('12rem');

		expect(getComputedStyle(content.element()).color).toBe('oklch(0.3 0.1 30)');
	});

	it('shows a focus ring in the accent color, inside its edge', async () => {
		overrideAccent();
		const { scroller } = await setupIn('12rem');
		await expect.poll(() => scroller.getAttribute('tabindex')).toBe('0');

		await before().click();
		await focusByTab(page.getByRole('region', { name: 'Planets' }));

		expectAccentFocusRing(scroller);
		// Inside the scroller, so an ancestor that clips its overflow, such as a pane, keeps it.
		expect(getComputedStyle(scroller).outlineOffset).toBe('-2px');
	});

	it('keeps its focus ring in forced colors mode', async () => {
		await forceColors();
		const { scroller } = await setupIn('12rem');
		await expect.poll(() => scroller.getAttribute('tabindex')).toBe('0');

		await before().click();
		await focusByTab(page.getByRole('region', { name: 'Planets' }));

		expectForcedFocusRing(scroller);
	});

	// Safari has no forced colors mode, so WebKit's emulation leaves an author's colors as they are.
	it.skipIf(server.browser === 'webkit')(
		'draws its focus ring in a forced color, not the accent',
		async () => {
			await forceColors();
			overrideAccent();
			const { scroller } = await setupIn('12rem');
			await expect.poll(() => scroller.getAttribute('tabindex')).toBe('0');

			await before().click();
			await focusByTab(page.getByRole('region', { name: 'Planets' }));

			expect(systemColors('CanvasText', 'Highlight')).toContain(
				getComputedStyle(scroller).outlineColor
			);
		}
	);
});

describe('ScrollRegion attributes', () => {
	it('merges a consumer class with its own and passes style through', async () => {
		const { scroller } = await setupIn('60rem', {
			class: ['framed', { hidden: false }],
			style: 'width: 30rem'
		});

		expect([...scroller.classList]).toEqual(expect.arrayContaining(['scroll-region', 'framed']));
		expect(scroller.classList.contains('hidden')).toBe(false);
		expect(rect(scroller).width).toBe(480);
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.clipped { overflow: hidden }</style>');
		const { scroller } = await setupIn('12rem', { class: 'clipped' });

		expect(getComputedStyle(scroller).overflowX).toBe('hidden');
	});

	it('passes other attributes to the scroller', async () => {
		const { scroller } = await setupIn('60rem', { id: 'planets', 'data-testid': 'planets' });

		expect(scroller.id).toBe('planets');
		expect(scroller.dataset.testid).toBe('planets');
	});

	it('binds ref to the scroller', async () => {
		let ref: HTMLDivElement | null | undefined;
		await render(ScrollRegion, {
			children: textSnippet('Planets'),
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByText('Planets').element().parentElement);
	});

	it('keeps the attributes it owns', async () => {
		// @ts-expect-error `role` and `tabindex` are owned.
		const owned: Partial<ScrollRegionProps> = { role: 'group', tabindex: -1 };
		const { scroller } = await setupIn('60rem', owned);

		expect(scroller.hasAttribute('role')).toBe(false);
		expect(scroller.hasAttribute('tabindex')).toBe(false);
	});
});
