import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { commands, page, server, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Sidebar } from '#lib';
import {
	expectAccentFocusRing,
	expectAccentHoverTint,
	overrideAccent
} from '../fixtures/accent.js';
import { betweenButtons } from '../fixtures/add-to-body.js';
import { controlledBy } from '../fixtures/aria.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { focusByTab } from '../fixtures/focus.js';
import { isOnTop, isOnTopWithin } from '../fixtures/on-top.js';
import {
	forceColors,
	resolvedColor,
	resolvedLength,
	systemColors
} from '../fixtures/system-colors.js';
import { textSnippet } from '../fixtures/text-snippet.js';
import { overrideToken } from '../fixtures/tokens.js';
import { resizeViewport } from '../fixtures/viewport.js';

const links = '<a href="#inbox">Inbox</a> <a href="#archive">Archive</a>';

async function setup(props: Partial<ComponentProps<typeof Sidebar>> = {}) {
	const onopenchange = vi.fn();
	const defaults = {
		toggle: textSnippet('Menu'),
		children: textSnippet(links),
		'aria-label': 'Mail',
		onopenchange
	};
	// Copies descriptors rather than values, so a getter and setter pair stands in for a binding.
	const merged = Object.defineProperties(defaults, Object.getOwnPropertyDescriptors(props));
	const result = await render(Sidebar, { target: betweenButtons(), props: merged });
	const toggle = page.getByRole('button', { name: 'Menu' });
	const nav = page.getByRole('navigation', { name: 'Mail' });
	const hiddenNav = page.getByRole('navigation', { name: 'Mail', includeHidden: true });
	const inbox = page.getByRole('link', { name: 'Inbox' });
	const archive = page.getByRole('link', { name: 'Archive' });
	return { ...result, toggle, nav, hiddenNav, inbox, archive, onopenchange };
}

async function openByToggle(props: Partial<ComponentProps<typeof Sidebar>> = {}) {
	const result = await setup(props);
	await userEvent.click(result.toggle);
	await expect.element(result.nav).toBeVisible();
	return result;
}

/** A drawer narrow enough, and a toggle far enough from the start edge, to leave the toggle uncovered. */
const uncovered = '--sidebar-inline-size: 8rem; padding-inline-start: 10rem';

const isPopoverOpen = (element: Element) => element.matches(':popover-open');

describe('Sidebar on a narrow screen', () => {
	it('collapses behind a toggle that controls the landmark', async () => {
		const { toggle, nav, hiddenNav } = await setup();

		await expect.element(toggle).toHaveAttribute('aria-expanded', 'false');
		await expect.element(toggle).toHaveAttribute('type', 'button');
		await expect.element(nav).not.toBeInTheDocument();
		expect(controlledBy(toggle)).toBe(hiddenNav.element());
		await expect
			.element(page.getByRole('link', { name: 'Inbox', includeHidden: true }))
			.not.toBeVisible();
	});

	it('opens and closes the drawer from its toggle, and reports each', async () => {
		// A narrow drawer beside the toggle leaves the toggle uncovered, so a click can reach it again.
		const { toggle, nav, onopenchange } = await setup({ style: uncovered });

		await userEvent.click(toggle);
		await expect.element(nav).toBeVisible();
		await expect.element(toggle).toHaveAttribute('aria-expanded', 'true');
		expect(onopenchange).toHaveBeenCalledExactlyOnceWith(true);
		expect(isOnTop(page.getByRole('link', { name: 'Inbox' }).element())).toBe(true);

		onopenchange.mockClear();
		await userEvent.click(toggle);
		await expect.element(nav).not.toBeInTheDocument();
		await expect.element(toggle).toHaveAttribute('aria-expanded', 'false');
		expect(onopenchange).toHaveBeenCalledExactlyOnceWith(false);
	});

	it('opens and closes the drawer with Space on its toggle', async () => {
		const { toggle, nav } = await setup();
		await focusByTab(page.getByRole('button', { name: 'Before' }));
		await userEvent.tab();
		await expect.element(toggle).toHaveFocus();

		await userEvent.keyboard(' ');
		await expect.element(nav).toBeVisible();
		await expect.element(toggle).toHaveAttribute('aria-expanded', 'true');

		await userEvent.keyboard(' ');
		await expect.element(nav).not.toBeInTheDocument();
		await expect.element(toggle).toHaveAttribute('aria-expanded', 'false');
	});

	it('moves Tab from the toggle into the drawer', async () => {
		const { toggle, inbox } = await setup();
		await focusByTab(page.getByRole('button', { name: 'Before' }));
		await userEvent.tab();
		await expect.element(toggle).toHaveFocus();
		await userEvent.keyboard('{Enter}');
		await expect.element(inbox).toBeVisible();

		await userEvent.tab();

		await expect.element(inbox).toHaveFocus();
	});

	it('moves Tab into the drawer after a click on an element inside the toggle', async () => {
		const { toggle, inbox } = await setup({
			toggle: textSnippet(
				'<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"></svg>Menu'
			)
		});
		await userEvent.click(toggle.element().querySelector('svg')!);
		await expect.element(inbox).toBeVisible();
		await expect.element(toggle).toHaveFocus();

		await userEvent.tab();

		await expect.element(inbox).toHaveFocus();
	});

	it('moves Tab from the toggle of a closed drawer past it', async () => {
		const { toggle } = await setup();
		await focusByTab(page.getByRole('button', { name: 'Before' }));
		await userEvent.tab();
		await expect.element(toggle).toHaveFocus();

		await userEvent.tab();

		await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
	});

	it('leaves Shift+Tab from the toggle of an open drawer to the browser, which closes it', async () => {
		const { toggle, nav } = await setup();
		await focusByTab(page.getByRole('button', { name: 'Before' }));
		await userEvent.tab();
		await userEvent.keyboard('{Enter}');
		await expect.element(nav).toBeVisible();

		await userEvent.tab({ shift: true });

		await expect.element(page.getByRole('button', { name: 'Before' })).toHaveFocus();
		await expect.element(nav).not.toBeInTheDocument();
		await expect.element(toggle).toHaveAttribute('aria-expanded', 'false');
	});

	it('leaves Tab from the toggle to the browser when the drawer holds nothing to focus', async () => {
		const { toggle } = await setup({ children: textSnippet('No folders yet.') });
		await focusByTab(page.getByRole('button', { name: 'Before' }));
		await userEvent.tab();
		await userEvent.keyboard('{Enter}');
		await expect.element(page.getByText('No folders yet.')).toBeVisible();

		await userEvent.tab();

		await expect.element(toggle).not.toHaveFocus();
		await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
	});

	it('closes on Escape, reports it and returns focus to the toggle', async () => {
		const { toggle, nav, inbox, onopenchange } = await openByToggle();
		await userEvent.tab();
		await expect.element(inbox).toHaveFocus();
		onopenchange.mockClear();

		await userEvent.keyboard('{Escape}');

		await expect.element(nav).not.toBeInTheDocument();
		await expect.element(toggle).toHaveFocus();
		await expect.element(toggle).toHaveAttribute('aria-expanded', 'false');
		expect(onopenchange).toHaveBeenCalledExactlyOnceWith(false);
	});

	it('closes on a click outside the drawer, and reports it', async () => {
		const { nav, onopenchange } = await openByToggle();
		onopenchange.mockClear();
		const { right, top } = nav.element().getBoundingClientRect();

		// userEvent.click aims only at an element, and this press lands beside any.
		await commands.dragPointer([{ x: right + 40, y: top + 20 }]);

		await expect.element(nav).not.toBeInTheDocument();
		expect(onopenchange).toHaveBeenCalledExactlyOnceWith(false);
	});

	it('leaves focus where a click outside the drawer puts it, not on the toggle', async () => {
		const { toggle, nav, inbox } = await openByToggle();
		await userEvent.tab();
		await expect.element(inbox).toHaveFocus();
		const { right, top } = nav.element().getBoundingClientRect();

		// userEvent.click aims only at an element, and this press lands beside any.
		await commands.dragPointer([{ x: right + 40, y: top + 20 }]);

		await expect.element(nav).not.toBeInTheDocument();
		await expect.element(toggle).not.toHaveFocus();
		expect(document.activeElement).toBe(document.body);
	});

	it('closes when focus leaves the drawer for the page behind it', async () => {
		const { nav, archive, onopenchange } = await openByToggle();
		await userEvent.click(archive);
		onopenchange.mockClear();

		await userEvent.tab();

		await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
		await expect.element(nav).not.toBeInTheDocument();
		expect(onopenchange).toHaveBeenCalledExactlyOnceWith(false);
	});

	it('stays open while focus moves within the drawer', async () => {
		const { nav, inbox, archive } = await openByToggle();
		await userEvent.tab();
		await expect.element(inbox).toHaveFocus();

		await userEvent.tab();

		await expect.element(archive).toHaveFocus();
		await expect.element(nav).toBeVisible();
	});

	it('closes when Shift+Tab moves focus back to the toggle it covers', async () => {
		const { toggle, nav, inbox, onopenchange } = await openByToggle();
		await userEvent.tab();
		await expect.element(inbox).toHaveFocus();
		onopenchange.mockClear();

		await userEvent.tab({ shift: true });

		await expect.element(toggle).toHaveFocus();
		await expect.element(nav).not.toBeInTheDocument();
		expect(onopenchange).toHaveBeenCalledExactlyOnceWith(false);
	});

	it('closes once when a press on the uncovered toggle moves focus out of the drawer', async () => {
		const { toggle, nav, inbox, onopenchange } = await openByToggle({ style: uncovered });
		await userEvent.tab();
		await expect.element(inbox).toHaveFocus();
		expect(isOnTopWithin(toggle.element())).toBe(true);
		onopenchange.mockClear();

		await userEvent.click(toggle);

		await expect.element(nav).not.toBeInTheDocument();
		await expect.element(toggle).toHaveAttribute('aria-expanded', 'false');
		expect(onopenchange).toHaveBeenCalledExactlyOnceWith(false);
	});

	it('closes from its close button, reports it and returns focus to the toggle', async () => {
		const { toggle, nav, onopenchange } = await openByToggle({ closeLabel: 'Close' });
		const close = page.getByRole('button', { name: 'Close' });
		await expect.element(close).toHaveAttribute('type', 'button');
		expect(nav.element().contains(close.element())).toBe(true);
		onopenchange.mockClear();

		await userEvent.click(close);

		await expect.element(nav).not.toBeInTheDocument();
		await expect.element(toggle).toHaveFocus();
		expect(onopenchange).toHaveBeenCalledExactlyOnceWith(false);
	});

	it('draws a focus ring on its close button in the accent color for keyboard focus', async () => {
		await openByToggle({ closeLabel: 'Close' });
		overrideAccent();
		const close = page.getByRole('button', { name: 'Close' });

		await userEvent.tab();

		await expect.element(close).toHaveFocus();
		expectAccentFocusRing(close.element());
	});

	it('tints its close button with the accent on hover', async () => {
		await openByToggle({ closeLabel: 'Close' });
		overrideAccent();

		await expectAccentHoverTint(page.getByRole('button', { name: 'Close' }));
	});

	it('stays open when a click on its text moves focus nowhere', async () => {
		const { nav, inbox, onopenchange } = await openByToggle({
			children: textSnippet(`${links}<p>Folders sync every minute.</p>`)
		});
		await userEvent.tab();
		await expect.element(inbox).toHaveFocus();
		onopenchange.mockClear();

		await userEvent.click(page.getByText('Folders sync every minute.'));

		await expect.element(inbox).not.toHaveFocus();
		await expect.element(nav).toBeVisible();
		expect(onopenchange).not.toHaveBeenCalled();
	});

	it('renders a close button only when given its label', async () => {
		await openByToggle();

		await expect.element(page.getByRole('button', { name: 'Close' })).not.toBeInTheDocument();
	});

	it('writes the open state back through bind:open', async () => {
		let open = false;
		await setup({
			get open() {
				return open;
			},
			set open(value) {
				open = value;
			}
		});

		await userEvent.click(page.getByRole('button', { name: 'Menu' }));
		await expect.poll(() => open).toBe(true);
		await userEvent.keyboard('{Escape}');
		await expect.poll(() => open).toBe(false);
	});

	it('opens and closes with an open state set by the parent, without reporting it', async () => {
		const { toggle, nav, rerender, onopenchange } = await setup();

		await rerender({ open: true });
		await expect.element(nav).toBeVisible();
		await expect.element(toggle).toHaveAttribute('aria-expanded', 'true');

		await rerender({ open: false });
		await expect.element(nav).not.toBeInTheDocument();
		await expect.element(toggle).toHaveAttribute('aria-expanded', 'false');
		expect(onopenchange).not.toHaveBeenCalled();
	});

	it('pins the drawer to the start edge at full height, over the page', async () => {
		const { nav } = await openByToggle();

		const rect = nav.element().getBoundingClientRect();
		expect(rect.left).toBe(0);
		expect(rect.top).toBe(0);
		expect(rect.height).toBe(window.innerHeight);
		expect(rect.width).toBe(resolvedLength('16rem'));
		expect(getComputedStyle(nav.element()).borderInlineEndStyle).toBe('solid');
		expect(isOnTop(page.getByRole('button', { name: 'Before' }).element())).toBe(false);
	});

	it('keeps the drawer’s edge in forced colors, where its shadow and background go', async () => {
		await forceColors();
		const { nav } = await openByToggle();

		const style = getComputedStyle(nav.element());
		expect(style.borderInlineEndStyle).toBe('solid');
		expect(parseFloat(style.borderInlineEndWidth)).toBeGreaterThan(0);
	});

	// Safari has no forced colors mode, so WebKit's emulation leaves an author's colors as they are.
	it.skipIf(server.browser === 'webkit')(
		'draws the drawer’s edge in the forced text color',
		async () => {
			await forceColors();
			const { nav } = await openByToggle();

			expect(getComputedStyle(nav.element()).borderInlineEndColor).toBe(
				systemColors('CanvasText')[0]
			);
		}
	);

	it('pins the drawer to the right edge in right-to-left text', async () => {
		rightToLeftPage();
		const { nav } = await openByToggle({ closeLabel: 'Close' });

		const rect = nav.element().getBoundingClientRect();
		expect(rect.right).toBe(document.documentElement.clientWidth);
		const close = page.getByRole('button', { name: 'Close' }).element().getBoundingClientRect();
		expect(close.left).toBeLessThan(rect.left + rect.width / 2);
	});

	it('puts its close button at the drawer’s end corner', async () => {
		const { nav } = await openByToggle({ closeLabel: 'Close' });

		const rect = nav.element().getBoundingClientRect();
		const close = page.getByRole('button', { name: 'Close' }).element().getBoundingClientRect();
		expect(close.left).toBeGreaterThan(rect.left + rect.width / 2);
	});

	it('scrolls content too tall for the drawer, keeping it to the viewport’s height', async () => {
		const many = Array.from(
			{ length: 100 },
			(_, index) => `<a href="#f${index}">Folder ${index}</a>`
		);
		const { nav } = await openByToggle({ children: textSnippet(many.join('<br>')) });
		const last = page.getByRole('link', { name: 'Folder 99' });

		const drawer = nav.element();
		expect(drawer.scrollHeight).toBeGreaterThan(drawer.clientHeight);
		expect(drawer.getBoundingClientRect().bottom).toBe(window.innerHeight);
		await userEvent.click(last);
		expect(isOnTop(last.element())).toBe(true);
	});

	it('sizes the drawer by --sidebar-inline-size', async () => {
		const { nav } = await openByToggle({ style: '--sidebar-inline-size: 12rem' });

		expect(nav.element().getBoundingClientRect().width).toBe(resolvedLength('12rem'));
	});

	it('leaves room beside the drawer to close it on a very narrow screen', async () => {
		await resizeViewport(240, 600);
		const { nav } = await openByToggle();

		expect(nav.element().getBoundingClientRect().width).toBe(240 - resolvedLength('4rem'));
	});

	it('paints the drawer and its backdrop from the tokens', async () => {
		overrideToken('--ui-color-bg', 'oklch(95% 0.02 90)');
		overrideToken('--ui-color-backdrop', 'oklch(20% 0.05 250 / 0.5)');
		const { nav } = await openByToggle();

		expect(getComputedStyle(nav.element()).backgroundColor).toBe(
			resolvedColor('oklch(95% 0.02 90)')
		);
		expect(getComputedStyle(nav.element(), '::backdrop').backgroundColor).toBe(
			resolvedColor('oklch(20% 0.05 250 / 0.5)')
		);
	});
});

describe('Sidebar on a wide screen', () => {
	it('shows the landmark in place, without its toggle or close button', async () => {
		await resizeViewport(1024, 768);
		const { nav, hiddenNav } = await setup({ closeLabel: 'Close' });

		await expect.element(nav).toBeVisible();
		await expect.element(page.getByRole('link', { name: 'Inbox' })).toBeVisible();
		expect(isPopoverOpen(hiddenNav.element())).toBe(false);
		expect(getComputedStyle(nav.element()).position).toBe('static');
		await expect
			.element(page.getByRole('button', { name: 'Menu', includeHidden: true }))
			.not.toBeVisible();
		await expect
			.element(page.getByRole('button', { name: 'Close', includeHidden: true }))
			.not.toBeVisible();
		const style = getComputedStyle(nav.element());
		expect(style.boxShadow).toBe('none');
		expect(style.borderInlineEndStyle).toBe('none');
		expect(style.paddingInlineStart).toBe('0px');
		expect(style.backgroundColor).toBe('rgba(0, 0, 0, 0)');
		const before = page.getByRole('button', { name: 'Before' }).element().getBoundingClientRect();
		expect(nav.element().getBoundingClientRect().top).toBeGreaterThanOrEqual(before.bottom);
	});

	it.each([
		['at 48rem', 768, false],
		['just narrower than 48rem', 767, true]
	])(
		'opens the drawer from an open state set by the parent only below the breakpoint: %s',
		async (_, width, drawer) => {
			await resizeViewport(width, 768);
			const { hiddenNav, rerender } = await setup();

			await rerender({ open: true });

			await expect.poll(() => isPopoverOpen(hiddenNav.element())).toBe(drawer);
			expect(getComputedStyle(hiddenNav.element()).position).toBe(drawer ? 'fixed' : 'static');
		}
	);

	it('moves Tab from the page straight into the landmark', async () => {
		await resizeViewport(1024, 768);
		const { inbox } = await setup();
		await focusByTab(page.getByRole('button', { name: 'Before' }));

		await userEvent.tab();

		await expect.element(inbox).toHaveFocus();
	});

	it('doesn’t open the drawer over the landmark from an open state set by the parent', async () => {
		await resizeViewport(1024, 768);
		const { nav, rerender } = await setup();

		await rerender({ open: true });

		await expect.element(nav).toBeVisible();
		expect(isPopoverOpen(nav.element())).toBe(false);
		expect(getComputedStyle(nav.element()).position).toBe('static');
	});

	it('opens the drawer set open on a wide screen once the screen narrows', async () => {
		await resizeViewport(1024, 768);
		const { nav, hiddenNav, rerender } = await setup();
		await rerender({ open: true });

		await resizeViewport(400, 768);

		await expect.poll(() => isPopoverOpen(hiddenNav.element())).toBe(true);
		await expect.element(nav).toBeVisible();
	});

	it('closes the drawer when the screen widens, and reports it', async () => {
		const { nav, onopenchange } = await openByToggle();
		onopenchange.mockClear();

		await resizeViewport(1024, 768);

		await expect.poll(() => isPopoverOpen(nav.element())).toBe(false);
		await expect.element(nav).toBeVisible();
		expect(getComputedStyle(nav.element()).position).toBe('static');
		await expect.poll(() => onopenchange).toHaveBeenCalledExactlyOnceWith(false);
		await expect
			.element(page.getByRole('button', { name: 'Menu', includeHidden: true }))
			.toHaveAttribute('aria-expanded', 'false');
	});
});

describe('Sidebar', () => {
	it('is an aside for the complementary landmark', async () => {
		await resizeViewport(1024, 768);
		await setup({ landmark: 'complementary' });

		const aside = page.getByRole('complementary', { name: 'Mail' });
		await expect.element(aside).toBeVisible();
		expect(aside.element().localName).toBe('aside');
		await expect.element(page.getByRole('navigation')).not.toBeInTheDocument();
	});

	it('is a nav for the navigation landmark by default', async () => {
		await resizeViewport(1024, 768);
		const { nav } = await setup();

		expect(nav.element().localName).toBe('nav');
	});

	it('puts other attributes and its ref on the landmark, and class and style on the root', async () => {
		let ref: HTMLElement | null | undefined;
		const { toggle, hiddenNav } = await setup({
			class: 'mail-sidebar',
			style: 'margin-block-start: 3px',
			'data-test': 'folders',
			get ref() {
				return ref;
			},
			set ref(value) {
				ref = value;
			}
		});

		const landmark = hiddenNav.element();
		expect(ref).toBe(landmark);
		expect(landmark.getAttribute('data-test')).toBe('folders');
		const root = landmark.parentElement!;
		expect(root.contains(toggle.element())).toBe(true);
		expect(root.classList).toContain('mail-sidebar');
		expect(getComputedStyle(root).marginBlockStart).toBe('3px');
	});

	it('takes a consumer id in place of its own, with the toggle following it', async () => {
		const { toggle, hiddenNav } = await setup({ id: 'mail-folders' });

		expect(hiddenNav.element().id).toBe('mail-folders');
		await expect.element(toggle).toHaveAttribute('aria-controls', 'mail-folders');
		await userEvent.click(toggle);
		await expect.element(page.getByRole('navigation', { name: 'Mail' })).toBeVisible();
	});

	it('calls a consumer ontoggle as well as following it', async () => {
		const ontoggle = vi.fn();
		const { toggle, onopenchange } = await setup({ ontoggle });

		await userEvent.click(toggle);

		await expect
			.poll(() => ontoggle)
			.toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ newState: 'open' }));
		expect(onopenchange).toHaveBeenCalledExactlyOnceWith(true);
	});
});
