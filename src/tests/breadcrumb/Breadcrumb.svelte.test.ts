import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Breadcrumb, type BreadcrumbProps } from '#lib';
import { addToBody } from '../fixtures/add-to-body.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { focusByTab } from '../fixtures/focus.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import { strongLabel } from '../fixtures/labelled-snippets.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { rect } from '../fixtures/rect.js';
import { textSnippet } from '../fixtures/text-snippet.js';
import { overrideToken } from '../fixtures/tokens.js';
import { trail } from '../fixtures/trail.js';

async function setup(props: Partial<ComponentProps<typeof Breadcrumb>> = {}) {
	const result = await render(Breadcrumb, { items: trail, label: 'Breadcrumb', ...props });
	const nav = page.getByRole('navigation');
	const link = (name: string) => nav.getByRole('link', { name, exact: true });
	const separators = () => [...nav.element().querySelectorAll('.separator')];
	return { ...result, nav, link, separators };
}

describe('Breadcrumb', () => {
	it('is a navigation landmark named by its label', async () => {
		const { nav } = await setup();

		await expect.element(nav).toHaveAccessibleName('Breadcrumb');
		expect(nav.element().localName).toBe('nav');
	});

	it('lists a link to each page of the trail, in order', async () => {
		const { nav } = await setup();

		const list = nav.getByRole('list');
		expect(list.element().localName).toBe('ol');
		const items = list.getByRole('listitem').all();
		expect(items).toHaveLength(4);
		for (const [index, item] of items.entries()) {
			const link = item.getByRole('link');
			await expect.element(link).toHaveAccessibleName(trail[index].label);
			await expect.element(link).toHaveAttribute('href', trail[index].href);
		}
	});

	it('marks the last link as the current page, and no other', async () => {
		const { link } = await setup();

		await expect.element(link('Breadcrumb')).toHaveAttribute('aria-current', 'page');
		for (const name of ['Home', 'Docs', 'Components']) {
			await expect.element(link(name)).not.toHaveAttribute('aria-current');
		}
	});

	it('follows a new trail from the parent', async () => {
		const { nav, link, rerender } = await setup();

		await rerender({ items: trail.slice(0, 2) });

		expect(nav.getByRole('link').all()).toHaveLength(2);
		await expect.element(link('Docs')).toHaveAttribute('aria-current', 'page');
		await expect.element(link('Home')).not.toHaveAttribute('aria-current');
	});

	it('shows a slash between links, hidden from assistive technology', async () => {
		const { separators } = await setup();

		expect(separators()).toHaveLength(3);
		for (const separator of separators()) {
			expect(separator.textContent.trim()).toBe('/');
			expect(separator.getAttribute('aria-hidden')).toBe('true');
			expect(rect(separator).width).toBeGreaterThan(0);
		}
	});

	it('puts each separator before its link, inside the link’s list item', async () => {
		const { link, separators } = await setup();

		const [first] = separators();
		expect(first.closest('li')).toBe(link('Docs').element().closest('li'));
		expect(first.nextElementSibling).toBe(link('Docs').element());
	});

	it('shows no separator for a trail of one page, which is current', async () => {
		const { link, separators } = await setup({ items: trail.slice(0, 1) });

		expect(separators()).toEqual([]);
		await expect.element(link('Home')).toHaveAttribute('aria-current', 'page');
	});

	it('renders a custom separator, still hidden from assistive technology', async () => {
		const { separators } = await setup({ separator: textSnippet('•') });

		expect(separators()).toHaveLength(3);
		for (const separator of separators()) {
			expect(separator.textContent.trim()).toBe('•');
			expect(separator.getAttribute('aria-hidden')).toBe('true');
		}
	});

	it('renders a link’s content through the item snippet', async () => {
		const { link } = await setup({ item: strongLabel });

		await expect.element(link('Docs')).toHaveAccessibleName('Docs');
		expect(link('Docs').element().querySelector('strong')?.textContent).toBe('Docs');
		await expect.element(link('Breadcrumb')).toHaveAttribute('aria-current', 'page');
	});

	it('takes its name from a consumer aria-labelledby', async () => {
		addToBody('<h2 id="trail">You are here</h2>');
		const { nav } = await setup({ 'aria-labelledby': 'trail' });

		await expect.element(nav).toHaveAccessibleName('You are here');
	});

	it('moves focus through every link with Tab, the current page included', async () => {
		const { link } = await setup();

		for (const name of ['Home', 'Docs', 'Components', 'Breadcrumb']) {
			await focusByTab(link(name));
		}
	});

	it('lays the trail out in a row, each separator between its neighbours', async () => {
		const { link, separators } = await setup();

		const links = ['Home', 'Docs', 'Components', 'Breadcrumb'].map((name) =>
			rect(link(name).element())
		);
		for (const [index, separator] of separators().entries()) {
			const box = rect(separator);
			expect(box.left).toBeGreaterThan(links[index].right);
			expect(box.right).toBeLessThan(links[index + 1].left);
			expect(box.top).toBeCloseTo(links[index].top, 0);
		}
	});

	it('runs the trail from right to left in right-to-left text', async () => {
		rightToLeftPage();
		const { link, separators } = await setup();

		const home = rect(link('Home').element());
		const docs = rect(link('Docs').element());
		const [first] = separators();
		expect(rect(first).right).toBeLessThan(home.left);
		expect(rect(first).left).toBeGreaterThan(docs.right);
	});

	it('wraps onto more lines when it runs out of room', async () => {
		const { link } = await setup({ style: 'width: 8rem' });

		const home = rect(link('Home').element());
		const current = rect(link('Breadcrumb').element());
		expect(current.top).toBeGreaterThan(home.bottom);
	});

	it('spaces links and separators by the spacing token', async () => {
		overrideToken('--ui-space-2', '20px');
		const { link, separators } = await setup();

		const [first] = separators();
		expect(rect(first).left - rect(link('Home').element()).right).toBeCloseTo(20, 0);
		expect(rect(link('Docs').element()).left - rect(first).right).toBeCloseTo(20, 0);
	});

	it('draws links in the accent color, underlined, and the current page in plain text', async () => {
		const { link } = await setup();
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
		overrideToken('--ui-color-fg', 'oklch(30% 0.1 30)');

		const docs = getComputedStyle(link('Docs').element());
		expect(docs.color).toBe('oklch(0.5 0.2 140)');
		expect(docs.textDecorationLine).toBe('underline');
		const current = getComputedStyle(link('Breadcrumb').element());
		expect(current.color).toBe('oklch(0.3 0.1 30)');
		expect(current.textDecorationLine).toBe('none');
	});

	it('draws separators in the muted color', async () => {
		const { separators } = await setup();
		overrideToken('--ui-color-fg-muted', 'oklch(60% 0.1 200)');

		expect(getComputedStyle(separators()[0]).color).toBe('oklch(0.6 0.1 200)');
	});

	it('draws links in the system link color and the current page as plain text in forced colors mode', async () => {
		await forceColors();
		const { link } = await setup();

		const [linkText, canvasText] = systemColors('LinkText', 'CanvasText');
		const docs = getComputedStyle(link('Docs').element());
		const current = getComputedStyle(link('Breadcrumb').element());
		expect([docs.color, docs.textDecorationLine]).toEqual([linkText, 'underline']);
		expect([current.color, current.textDecorationLine]).toEqual([canvasText, 'none']);
	});

	it('draws a focus ring in the accent color on the focused link', async () => {
		const { link } = await setup();
		overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');

		await focusByTab(link('Home'));

		const style = getComputedStyle(link('Home').element());
		expect(style.outlineStyle).toBe('solid');
		expect(style.outlineColor).toBe('oklch(0.5 0.2 140)');
	});

	it('takes the surrounding font', async () => {
		const wrapper = fontWrapper();
		await render(Breadcrumb, { target: wrapper, props: { items: trail, label: 'Breadcrumb' } });

		const nav = page.getByRole('navigation');
		expect(fontOf(nav.getByRole('link', { name: 'Home' }).element())).toEqual(fontOf(wrapper));
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const { link } = await setup();
		const radius = () => getComputedStyle(link('Home').element()).borderTopLeftRadius;
		expect(radius()).toBe('4px');

		overrideToken('--ui-radius-sm', '8px');

		expect(radius()).toBe('8px');
	});
});

describe('Breadcrumb attributes', () => {
	it('merges a consumer class with its own and passes style through', async () => {
		const { nav } = await setup({ class: ['top', { hidden: false }], style: 'width: 30rem' });

		await expect.element(nav).toHaveClass('breadcrumb', 'top');
		await expect.element(nav).not.toHaveClass('hidden');
		expect(getComputedStyle(nav.element()).width).toBe('480px');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.muted { color: oklch(40% 0.1 100) }</style>');
		const { nav } = await setup({ class: 'muted' });

		expect(getComputedStyle(nav.element()).color).toBe('oklch(0.4 0.1 100)');
	});

	it('passes other attributes to the nav', async () => {
		const { nav } = await setup({ 'data-testid': 'trail', id: 'crumbs' });

		await expect.element(nav).toHaveAttribute('data-testid', 'trail');
		await expect.element(nav).toHaveAttribute('id', 'crumbs');
	});

	it('binds ref to the nav', async () => {
		let ref: HTMLElement | null | undefined;
		await render(Breadcrumb, {
			items: trail,
			label: 'Breadcrumb',
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('navigation').element());
	});

	it('keeps the attributes it owns', async () => {
		// @ts-expect-error `aria-label` is owned.
		const owned: Partial<BreadcrumbProps> = { 'aria-label': 'Path' };
		const { nav } = await setup(owned);

		await expect.element(nav).toHaveAttribute('aria-label', 'Breadcrumb');
	});
});
