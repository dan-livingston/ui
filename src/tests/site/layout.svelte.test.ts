import type { Component } from 'svelte';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import api from 'virtual:docs/api';
import { name } from '../../../package.json';
import Landing from '../../routes/(docs)/+page.md';
import Accordion from '../../routes/(docs)/components/accordion/+page.md';
import Alert from '../../routes/(docs)/components/alert/+page.md';
import Tabs from '../../routes/(docs)/components/tabs/+page.md';
import { addToBody, roomyTarget } from '../fixtures/add-to-body.js';
import { visit } from '../fixtures/app-state.svelte.js';
import { controlledBy } from '../fixtures/aria.js';
import { middleOf } from '../fixtures/rect.js';
import { textsOf } from '../fixtures/element-texts.js';
import Theming from '../../routes/(docs)/theming/+page.md';
import SitePage from '../fixtures/SitePage.svelte';
import { resizeViewport } from '../fixtures/viewport.js';

const { afterNavigate } = vi.hoisted(() => ({
	afterNavigate: vi.fn<(callback: () => void) => void>()
}));
vi.mock('$app/navigation', () => ({ afterNavigate }));
vi.mock('$app/state', () => import('../fixtures/app-state.svelte.js'));

async function setup(
	component: Component,
	width: number,
	{ height = 800, target = roomyTarget() }: { height?: number; target?: HTMLElement } = {}
) {
	await resizeViewport(width, height);
	await render(SitePage, { target, props: { page: component } });
	return page.getByRole('navigation', { name: 'Documentation' });
}

/**
 * Turns off the test runner's own `body { min-height: 100vh }` until the current test finishes, so a
 * test of the page's height measures the site's rule alone.
 */
function withoutRunnerBodyHeight() {
	const sheet = [...document.styleSheets].find((candidate) =>
		[...candidate.cssRules].some(
			(rule) =>
				rule instanceof CSSStyleRule &&
				rule.selectorText === 'body' &&
				rule.style.minHeight === '100vh'
		)
	);
	if (!sheet) return;
	sheet.disabled = true;
	onTestFinished(() => {
		sheet.disabled = false;
	});
}

describe('the site layout', () => {
	it('lists every page in the sidebar, by section', async () => {
		const nav = await setup(Theming, 1200);
		await expect.element(nav).toBeVisible();
		const guides = nav.getByRole('list', { name: 'Guides' }).getByRole('link');
		expect(textsOf(guides.elements())).toEqual(['Theming', 'Browser support', 'Tokens']);
		await expect.element(nav.getByRole('link', { name: 'Tabs' })).toBeVisible();
	});

	it('marks the page shown as current in the sidebar, and moves the mark on navigating', async () => {
		visit('/theming');
		const nav = await setup(Theming, 1200);
		const current = () => [...nav.element().querySelectorAll('[aria-current]')];

		await expect
			.element(nav.getByRole('link', { name: 'Theming' }))
			.toHaveAttribute('aria-current', 'page');
		expect(current()).toHaveLength(1);

		visit('/components/tabs');

		await expect
			.element(nav.getByRole('link', { name: 'Tabs' }))
			.toHaveAttribute('aria-current', 'page');
		expect(current()).toHaveLength(1);
	});

	it('insets the sidebar’s links from its edges by the page’s gutter', async () => {
		const nav = await setup(Theming, 1200);
		const sidebar = nav.element().closest('.site-nav')!.getBoundingClientRect();
		const list = nav
			.getByRole('list', { name: 'Getting started' })
			.element()
			.getBoundingClientRect();
		const gutter = parseFloat(getComputedStyle(document.documentElement).fontSize);
		expect(list.left - sidebar.left).toBe(gutter);
	});

	it('collapses the sidebar into a disclosure on narrow screens', async () => {
		const nav = await setup(Theming, 400);
		const toggle = page.getByRole('button', { name: 'Menu' });
		await expect.element(toggle).toHaveAttribute('aria-expanded', 'false');
		await expect.element(nav).not.toBeInTheDocument();
		// The library's Disclosure, whose chevron a hand-built toggle wouldn't have.
		expect(toggle.element().querySelector('svg[aria-hidden="true"]')).not.toBeNull();
		await userEvent.click(toggle);
		await expect.element(toggle).toHaveAttribute('aria-expanded', 'true');
		await expect.element(nav).toBeVisible();
		expect(controlledBy(toggle)?.contains(nav.element())).toBe(true);
		await userEvent.click(toggle);
		await expect.element(toggle).toHaveAttribute('aria-expanded', 'false');
		await expect.element(nav).not.toBeInTheDocument();
	});

	it('closes the sidebar’s disclosure after navigating', async () => {
		afterNavigate.mockClear();
		const nav = await setup(Theming, 400);
		const toggle = page.getByRole('button', { name: 'Menu' });
		await userEvent.click(toggle);
		await expect.element(nav).toBeVisible();
		expect(afterNavigate).toHaveBeenCalledExactlyOnceWith(expect.any(Function));
		afterNavigate.mock.calls[0][0]();
		await expect.element(toggle).toHaveAttribute('aria-expanded', 'false');
		await expect.element(nav).not.toBeInTheDocument();
	});

	it('draws the sidebar’s edge down the page’s full height, past the sidebar’s links', async () => {
		const nav = await setup(Theming, 1200);
		const sidebar = nav.element().closest('.site-nav')!;
		const main = page.getByRole('main').element();
		const body = main.parentElement!.getBoundingClientRect();
		expect(sidebar.getBoundingClientRect().bottom).toBeLessThan(body.bottom);
		expect(getComputedStyle(sidebar).borderInlineEndStyle).toBe('none');
		expect(getComputedStyle(main).borderInlineStartStyle).toBe('solid');
		expect(main.getBoundingClientRect().top).toBe(body.top);
		expect(main.getBoundingClientRect().bottom).toBe(body.bottom);
	});

	it('draws the sidebar’s edge to the viewport’s bottom on a page shorter than the viewport', async () => {
		withoutRunnerBodyHeight();
		await setup(Theming, 1200, { height: 8000, target: document.body });
		const main = page.getByRole('main').element();
		expect(main.getBoundingClientRect().bottom).toBeCloseTo(window.innerHeight, 0);
	});

	it('draws no sidebar edge on narrow screens, where the menu sits above the page', async () => {
		await setup(Theming, 400);
		const main = page.getByRole('main').element();
		// Polled: under a full run's load, WebKit can still match the last test's wide media query.
		await expect.poll(() => getComputedStyle(main).borderInlineStartStyle).toBe('none');
	});

	it('keeps the site’s styles off an example’s own markup', async () => {
		await setup(Accordion, 1200);
		const pageHeading = page.getByRole('heading', { name: 'Usage', level: 2 }).element();
		expect(getComputedStyle(pageHeading).borderBlockStartStyle).toBe('solid');
		const preview = page.getByRole('tabpanel', { name: 'Preview' }).first();
		const heading = preview
			.getByRole('heading', { name: 'How long does shipping take?', level: 2 })
			.element();
		expect(getComputedStyle(heading).borderBlockStartStyle).toBe('none');
		expect(getComputedStyle(heading).marginBlockStart).toBe('0px');
	});

	it('shows the Alert page’s message example changing its alert’s message', async () => {
		await setup(Alert, 1200);
		const message = 'Your changes could not be published. Try again in a minute.';
		const publish = page.getByRole('button', { name: 'Publish' });
		const alert = page
			.getByRole('tabpanel', { name: 'Preview' })
			.filter({ has: publish })
			.getByRole('alert');
		expect(alert.element().textContent).toBe('');
		await userEvent.click(publish);
		await expect.element(alert).toHaveTextContent(message);
	});

	it('keeps the sidebar open on wide screens, with no disclosure', async () => {
		const nav = await setup(Theming, 1200);
		await expect.element(nav).toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Menu' })).not.toBeInTheDocument();
	});

	it('lists the page’s own headings and links to edit it', async () => {
		await setup(Theming, 1200);
		const contents = page.getByRole('navigation', { name: 'On this page' });
		await expect
			.element(contents.getByRole('link', { name: 'Dark mode' }))
			.toHaveAttribute('href', '#dark-mode');
		await expect
			.element(page.getByRole('link', { name: 'Edit this page on GitHub' }))
			.toHaveAttribute(
				'href',
				'https://github.com/dan-livingston/ui/edit/main/src/routes/(docs)/theming/+page.md'
			);
		await expect
			.element(page.getByRole('link', { name: 'View source on GitHub' }))
			.not.toBeInTheDocument();
	});

	it('puts the page’s contents above it on narrow screens, behind a disclosure', async () => {
		await setup(Theming, 400);
		const contents = page.getByRole('navigation', { name: 'On this page' });
		const toggle = page.getByRole('button', { name: 'On this page' });
		await expect.element(toggle).toHaveAttribute('aria-expanded', 'false');
		await expect.element(contents).not.toBeInTheDocument();
		await userEvent.click(toggle);
		await expect.element(toggle).toHaveAttribute('aria-expanded', 'true');
		await expect.element(contents.getByRole('link', { name: 'Dark mode' })).toBeVisible();
		expect(controlledBy(toggle)?.contains(contents.element())).toBe(true);
	});

	it('shows no contents disclosure on wide screens', async () => {
		await setup(Theming, 1200);
		await expect
			.element(page.getByRole('button', { name: 'On this page' }))
			.not.toBeInTheDocument();
	});

	it('stacks an API reference’s badges under the prop’s name, each as wide as its label', async () => {
		await setup(Tabs, 1200);
		const header = page.getByRole('rowheader', { name: /^tabs required/ }).element();
		const name = header.querySelector('code')!.getBoundingClientRect();
		const badge = page.elementLocator(header).getByText('required').element();
		const box = badge.getBoundingClientRect();

		expect(box.top).toBeGreaterThanOrEqual(name.bottom);
		expect(box.left).toBeCloseTo(name.left, 0);
		// The column is as wide as its longest name, so a badge filling it would reach that name's end.
		const longest = page.getByRole('rowheader', { name: /^orientation/ }).element();
		expect(box.right).toBeLessThan(
			longest.querySelector('code')!.getBoundingClientRect().right - 1
		);
	});

	it('links a component’s page to its source', async () => {
		await setup(Tabs, 1200);
		await expect
			.element(page.getByRole('link', { name: 'View source on GitHub' }))
			.toHaveAttribute('href', 'https://github.com/dan-livingston/ui/tree/main/src/lib/tabs');
	});

	it('titles the document after the page, then the package name', async () => {
		await setup(Theming, 1200);
		await expect.poll(() => document.title).toBe(`Theming · ${name}`);
	});

	it('titles the landing page with the package name alone', async () => {
		await setup(Landing, 1200);
		await expect.poll(() => document.title).toBe(name);
	});
});

describe('the landing page', () => {
	it('renders its install command through the site’s code block, copying the package name', async () => {
		const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
		await setup(Landing, 1200);
		// The install command comes before the cards, where CodeBlock's card has a copy button too.
		const copy = page.getByRole('main').getByRole('button', { name: 'Copy code' }).first();
		await userEvent.click(copy);
		expect(writeText).toHaveBeenCalledExactlyOnceWith(`pnpm add ${name}`);
		await expect.element(copy).toHaveAccessibleDescription('Copy code');
	});

	it('centres the install command’s copy button on its one line, at the code’s full size', async () => {
		// The page's own width, without the room roomyTarget leaves, so the docs lay out as they do live.
		await setup(Landing, 1200, { target: addToBody('<div></div>') as HTMLElement });
		const copy = page.getByRole('main').getByRole('button', { name: 'Copy code' }).first();
		await expect.element(copy).toBeVisible();
		const pre = copy.element().closest('.code-block')!.querySelector('pre')!;
		const code = pre.querySelector('code')!;

		expect(middleOf(copy.element().getBoundingClientRect())).toBeCloseTo(
			middleOf(pre.getBoundingClientRect()),
			0
		);
		// The site shrinks inline code; code in a block takes the block's own size.
		expect(getComputedStyle(code).fontSize).toBe(getComputedStyle(pre).fontSize);
	});

	it('links a card to each component’s page, and to the guides', async () => {
		await setup(Landing, 1200);
		const main = page.getByRole('main');
		// Every component the library exports, so a new one with no card fails here.
		for (const [folder, reference] of Object.entries(api)) {
			for (const { name: component } of reference.components) {
				// Found once: a locator chained from the region's would find it again by name, among every
				// card, for each query below, which made this test outlast its timeout in Firefox.
				const card = page.elementLocator(
					main.getByRole('region', { name: component, exact: true }).element()
				);
				await expect
					.element(card.getByRole('link', { name: component, exact: true }))
					.toHaveAttribute('href', `/components/${folder}`);
				// Its live demo renders something a reader can use or read.
				expect(
					card
						.getByRole('button')
						.or(card.getByRole('combobox'))
						.or(card.getByRole('textbox'))
						.or(card.getByRole('searchbox'))
						.or(card.getByRole('tab'))
						.or(card.getByRole('feed'))
						.or(card.getByRole('meter'))
						.or(card.getByRole('progressbar'))
						.or(card.getByRole('separator'))
						.or(card.getByRole('slider'))
						.or(card.getByRole('spinbutton'))
						.or(card.getByRole('switch'))
						.or(card.getByRole('checkbox'))
						.or(card.getByRole('radiogroup'))
						.or(card.getByRole('listbox'))
						.or(card.getByRole('grid'))
						.or(card.getByRole('navigation'))
						.or(card.getByRole('menubar'))
						// A context menu's area has no role of its own; its menu waits, closed, inside it.
						.or(card.getByRole('menu', { includeHidden: true }))
						.or(card.getByRole('alert'))
						.or(card.getByRole('tree'))
						.or(card.getByRole('table'))
						.or(card.getByRole('img'))
						// A scroll region's role comes only once its content overflows; the content is code.
						.or(card.getByRole('code'))
						// A badge has no role; what a reader reads is its label, Basic's "Beta".
						.or(card.getByText('Beta', { exact: true }))
						.elements().length
				).toBeGreaterThan(0);
			}
		}
		await expect
			.element(main.getByRole('link', { name: 'Getting started' }))
			.toHaveAttribute('href', '/getting-started');
		await expect
			.element(main.getByRole('link', { name: 'Theming' }))
			.toHaveAttribute('href', '/theming');
		await expect.element(main.getByRole('button', { name: 'Save' })).toBeVisible();
	});

	it('keeps the site’s link color off a card’s live demo', async () => {
		await setup(Landing, 1200);
		const card = page.getByRole('region', { name: 'Breadcrumb', exact: true });
		const trail = card.getByRole('navigation').element();
		const current = card.getByRole('link', { name: 'Pruning shears' }).element();
		expect(getComputedStyle(current).color).toBe(getComputedStyle(trail).color);
		const guide = page.getByRole('main').getByRole('link', { name: 'Theming' }).element();
		expect(getComputedStyle(guide).color).not.toBe(getComputedStyle(trail).color);
	});
});
