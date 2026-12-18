import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { commands, page, server, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { NavigationMenu, type NavigationMenuItem, type NavigationMenuProps } from '#lib';
import {
	expectAccentFocusRing,
	expectAccentHoverTint,
	overrideAccent
} from '../fixtures/accent.js';
import { addToBody, betweenButtons } from '../fixtures/add-to-body.js';
import { controlledBy } from '../fixtures/aria.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { focusByTab, loseWindowFocus } from '../fixtures/focus.js';
import { fontOf, fontWrapper, textSizedIconFonts } from '../fixtures/font.js';
import { keyDefaultAllowed } from '../fixtures/key-default.js';
import { strongLabel } from '../fixtures/labelled-snippets.js';
import { capRect, labelText, rect } from '../fixtures/rect.js';
import { siteSections } from '../fixtures/site-sections.js';
import { expectTextSizedIcon } from '../fixtures/svg.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { overrideToken } from '../fixtures/tokens.js';
import { restoreUrl } from '../fixtures/url.js';
import { centerOf, isOnTop } from '../fixtures/on-top.js';

async function setup(
	props: Partial<ComponentProps<typeof NavigationMenu>> = {},
	target?: HTMLElement
) {
	const result = await render(NavigationMenu, {
		target,
		props: { items: siteSections, label: 'Main', ...props }
	});
	const nav = page.getByRole('navigation');
	const button = (name: string) => nav.getByRole('button', { name, exact: true });
	const link = (name: string) => nav.getByRole('link', { name, exact: true, includeHidden: true });
	const listOf = (name: string) => controlledBy(button(name))!;
	return { ...result, nav, button, link, listOf };
}

type Setup = Awaited<ReturnType<typeof setup>>;

async function expectOpen(context: Setup, name: string) {
	await expect.element(context.button(name)).toHaveAttribute('aria-expanded', 'true');
	await expect.poll(() => context.listOf(name).matches(':popover-open')).toBe(true);
}

async function expectClosed(context: Setup, name: string) {
	await expect.element(context.button(name)).toHaveAttribute('aria-expanded', 'false');
	await expect.poll(() => context.listOf(name).checkVisibility()).toBe(false);
}

/** Tabs to the About button and opens its list with Enter, leaving focus on the button. */
async function openAboutByKeyboard(context: Setup) {
	await focusByTab(context.link('Home'));
	await userEvent.tab();
	await expect.element(context.button('About')).toHaveFocus();
	await userEvent.keyboard('{Enter}');
	await expectOpen(context, 'About');
}

/** An open modal dialog on the page, to render into. */
function inDialog(): HTMLDialogElement {
	const dialog = addToBody('<dialog aria-label="Site"></dialog>') as HTMLDialogElement;
	dialog.showModal();
	return dialog;
}

/** Items whose links stay on the test's page, for tests that follow one. */
const onPage: NavigationMenuItem[] = [
	{ label: 'Home', href: '#home' },
	{
		label: 'About',
		links: [
			{ label: 'Overview', href: '#overview' },
			{ label: 'Team', href: '#team' }
		]
	}
];

describe('NavigationMenu', () => {
	describe('structure', () => {
		it('is a navigation landmark named by its label', async () => {
			const { nav } = await setup();

			await expect.element(nav).toHaveAccessibleName('Main');
		});

		it('lists its links and section buttons in order, each in a list item', async () => {
			const { nav } = await setup();

			const list = nav.getByRole('list').first();
			expect(list.element().localName).toBe('ul');
			const items = [...list.element().children];
			expect(items.map((item) => item.localName)).toEqual(['li', 'li', 'li', 'li']);
			expect(items.map((item) => item.firstElementChild!.textContent.trim())).toEqual([
				'Home',
				'About',
				'Products',
				'Contact'
			]);
			await expect.element(nav.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
			await expect
				.element(nav.getByRole('link', { name: 'Contact' }))
				.toHaveAttribute('href', '/contact');
		});

		it('gives each section a collapsed button that does not submit, controlling its list', async () => {
			const context = await setup();

			for (const name of ['About', 'Products']) {
				const button = context.button(name);
				expect(button.element().localName).toBe('button');
				await expect.element(button).toHaveAttribute('type', 'button');
				await expect.element(button).toHaveAttribute('aria-expanded', 'false');
				expect(context.listOf(name).localName).toBe('ul');
				await expectClosed(context, name);
			}
		});

		it('lists a section’s links, each in a list item, after its button', async () => {
			const context = await setup();

			const list = context.listOf('About');
			expect(context.button('About').element().nextElementSibling).toBe(list);
			expect([...list.children].map((item) => item.localName)).toEqual(['li', 'li', 'li']);
			for (const [name, href] of [
				['Overview', '/about'],
				['Team', '/about/team'],
				['Careers', '/about/careers']
			]) {
				const link = context.link(name);
				expect(list.contains(link.element())).toBe(true);
				await expect.element(link).toHaveAttribute('href', href);
			}
		});

		it('hides the chevron from assistive technology', async () => {
			const { button } = await setup();

			const chevron = button('About').element().querySelector('svg')!;
			expect(chevron.getAttribute('aria-hidden')).toBe('true');
			await expect.element(button('About')).toHaveAccessibleName('About');
		});

		it.each([
			['a top-level link', '/contact', 'Contact'],
			['a link in a section', '/about/team', 'Team']
		])('marks %s as the current page, and nothing else', async (_, current, name) => {
			const { nav, link } = await setup({ current });

			await expect.element(link(name)).toHaveAttribute('aria-current', 'page');
			expect(nav.element().querySelectorAll('[aria-current]')).toHaveLength(1);
		});

		it('marks no page current without current', async () => {
			const { nav } = await setup();

			expect(nav.element().querySelectorAll('[aria-current]')).toHaveLength(0);
		});

		it('follows a new current page and new items from the parent', async () => {
			const { nav, link, rerender } = await setup({ current: '/' });

			await rerender({ current: '/contact', items: siteSections.slice(2) });

			await expect.element(link('Contact')).toHaveAttribute('aria-current', 'page');
			expect(nav.element().querySelectorAll('[aria-current]')).toHaveLength(1);
			expect(nav.getByRole('button').all()).toHaveLength(1);
			await expect.element(nav.getByRole('link', { name: 'Home' })).not.toBeInTheDocument();
		});

		it('renders the content of links and buttons through the item snippet', async () => {
			const { button, link } = await setup({ item: strongLabel });
			await button('About').click();

			for (const element of [button('About'), link('Home'), link('Team')]) {
				expect(element.element().querySelector('strong')).not.toBeNull();
			}
			await expect.element(button('About')).toHaveAccessibleName('About');
			await expect.element(link('Team')).toHaveAccessibleName('Team');
		});

		it('takes its name from a consumer aria-labelledby', async () => {
			addToBody('<h2 id="site-nav">Site</h2>');
			const { nav } = await setup({ 'aria-labelledby': 'site-nav' });

			await expect.element(nav).toHaveAccessibleName('Site');
		});
	});

	describe('showing and hiding a section', () => {
		it('opens a section’s list on a click and closes it on another', async () => {
			const context = await setup();

			await context.button('About').click();

			await expectOpen(context, 'About');
			await expect.element(context.link('Team')).toBeVisible();

			await context.button('About').click();

			await expectClosed(context, 'About');
		});

		it.each([
			['Enter', '{Enter}'],
			['Space', ' ']
		])('toggles with %s, keeping focus on the button', async (_, key) => {
			const context = await setup();
			await focusByTab(context.link('Home'));
			await userEvent.tab();

			await userEvent.keyboard(key);

			await expectOpen(context, 'About');
			await expect.element(context.button('About')).toHaveFocus();

			await userEvent.keyboard(key);

			await expectClosed(context, 'About');
			await expect.element(context.button('About')).toHaveFocus();
		});

		it('closes the open list when another section opens', async () => {
			const context = await setup();
			await context.button('About').click();

			await context.button('Products').click();

			await expectOpen(context, 'Products');
			await expectClosed(context, 'About');
		});

		it('focuses a button a click does not focus, so its keys work', async () => {
			const context = await setup();

			// Safari on macOS doesn't focus a button it clicks.
			(context.button('About').element() as HTMLButtonElement).click();

			await expectOpen(context, 'About');
			await expect.element(context.button('About')).toHaveFocus();
		});

		it('closes on a press that does not focus the button, keeping focus in the list', async () => {
			const context = await setup();
			await openAboutByKeyboard(context);
			await userEvent.keyboard('{Tab}');
			await expect.element(context.link('Overview')).toHaveFocus();
			const button = context.button('About').element() as HTMLButtonElement;
			const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true });

			// Safari on macOS doesn't focus a button it presses: the press must keep focus in the list,
			// or it would move to the body and close it, and the click would open it again.
			button.dispatchEvent(press);
			button.click();

			expect(press.defaultPrevented).toBe(true);
			await expectClosed(context, 'About');
			await expect.element(context.button('About')).toHaveFocus();
		});

		it('lets a press on a closed section’s button focus it', async () => {
			const context = await setup({}, betweenButtons());
			const after = centerOf(page.getByRole('button', { name: 'After' }).element());

			// Released off the button, the press makes no click, whose handler would focus it anyway.
			await commands.dragPointer([centerOf(context.button('About').element()), after]);

			await expect.element(context.button('About')).toHaveFocus();
			await expectClosed(context, 'About');
		});

		it('moves Tab from the button through its links, then on to the next item', async () => {
			const context = await setup();
			await openAboutByKeyboard(context);

			for (const name of ['Overview', 'Team', 'Careers']) {
				await userEvent.tab();
				await expect.element(context.link(name)).toHaveFocus();
			}
			await userEvent.tab();

			await expect.element(context.button('Products')).toHaveFocus();
			await expectOpen(context, 'About');
		});

		it('skips a closed section’s links with Tab', async () => {
			const context = await setup();
			await focusByTab(context.link('Home'));

			await userEvent.tab();
			await userEvent.tab();

			await expect.element(context.button('Products')).toHaveFocus();
		});

		it('closes when focus leaves the navigation, leaving focus where it went', async () => {
			const context = await setup({}, betweenButtons());
			await context.button('Products').click();
			for (let tab = 0; tab < 3; tab++) await userEvent.tab();
			await expect.element(context.link('Contact')).toHaveFocus();

			await userEvent.tab();

			await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
			await expectClosed(context, 'Products');
		});

		it('closes when Tab leaves the navigation from the open list’s last link', async () => {
			const context = await setup({ items: siteSections.slice(0, 3) }, betweenButtons());
			await context.button('Products').click();
			await userEvent.tab();
			await userEvent.tab();
			await expect.element(context.link('Gadgets')).toHaveFocus();

			await userEvent.tab();

			await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
			await expectClosed(context, 'Products');
		});

		it('closes when Shift+Tab leaves the navigation while a list is open', async () => {
			const context = await setup({}, betweenButtons());
			await focusByTab(page.getByRole('button', { name: 'Before' }));
			await userEvent.tab();
			await userEvent.tab();
			await userEvent.keyboard('{Enter}');
			await expectOpen(context, 'About');
			await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
			await expect.element(context.link('Home')).toHaveFocus();

			await userEvent.keyboard('{Shift>}{Tab}{/Shift}');

			await expect.element(page.getByRole('button', { name: 'Before' })).toHaveFocus();
			await expectClosed(context, 'About');
		});

		it('closes on a click outside', async () => {
			const context = await setup({}, betweenButtons());
			await context.button('About').click();

			await page.getByRole('button', { name: 'After' }).click();

			await expectClosed(context, 'About');
			await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
		});

		it('stays open when the window loses focus', async () => {
			const context = await setup();
			await openAboutByKeyboard(context);
			await userEvent.tab();

			await loseWindowFocus();

			await expectOpen(context, 'About');
		});

		it('closes when a link in it is followed, returning focus to its button', async () => {
			restoreUrl();
			const context = await setup({ items: onPage });
			await openAboutByKeyboard(context);
			await userEvent.tab();
			await userEvent.tab();
			await expect.element(context.link('Team')).toHaveFocus();

			await userEvent.keyboard('{Enter}');

			await expect.poll(() => location.hash).toBe('#team');
			await expectClosed(context, 'About');
			await expect.element(context.button('About')).toHaveFocus();
		});

		it('closes when a link in it is clicked, following it', async () => {
			restoreUrl();
			const context = await setup({ items: onPage });
			await context.button('About').click();

			await context.link('Overview').click();

			await expect.poll(() => location.hash).toBe('#overview');
			await expectClosed(context, 'About');
		});

		it('closes a list whose section new items leave out, opening none that takes its place', async () => {
			const context = await setup();
			await context.button('About').click();

			await context.rerender({ items: [siteSections[0], siteSections[2], siteSections[3]] });

			await expectClosed(context, 'Products');
		});

		it('keeps a section’s list open through new items that still hold it', async () => {
			const context = await setup();
			await context.button('About').click();

			await context.rerender({ items: siteSections.slice(1) });

			await expectOpen(context, 'About');
		});
	});

	describe('Escape', () => {
		it('closes the list from one of its links, returning focus to its button', async () => {
			const context = await setup();
			await openAboutByKeyboard(context);
			await userEvent.tab();

			await userEvent.keyboard('{Escape}');

			await expectClosed(context, 'About');
			await expect.element(context.button('About')).toHaveFocus();
		});

		it('closes the list from its button', async () => {
			const context = await setup();
			await openAboutByKeyboard(context);

			await userEvent.keyboard('{Escape}');

			await expectClosed(context, 'About');
			await expect.element(context.button('About')).toHaveFocus();
		});

		it('closes the list from another item, moving focus to the list’s button', async () => {
			const context = await setup();
			await openAboutByKeyboard(context);
			await userEvent.keyboard('{ArrowLeft}');
			await expect.element(context.link('Home')).toHaveFocus();

			await userEvent.keyboard('{Escape}');

			await expectClosed(context, 'About');
			await expect.element(context.button('About')).toHaveFocus();
		});

		it('keeps a dialog around it open when Escape closes a list', async () => {
			const dialog = inDialog();
			const context = await setup({}, dialog);
			await context.button('About').click();

			await userEvent.keyboard('{Escape}');

			await expectClosed(context, 'About');
			expect(dialog.open).toBe(true);
		});

		it('leaves Escape to a dialog around it while no list is open', async () => {
			const dialog = inDialog();
			const context = await setup({}, dialog);
			await focusByTab(context.link('Home'));

			await userEvent.keyboard('{Escape}');

			expect(dialog.open).toBe(false);
		});
	});

	describe('arrow keys', () => {
		it.each(['ArrowRight', 'ArrowDown'])(
			'moves along the top level with %s, stopping at the last item',
			async (key) => {
				const context = await setup();
				await focusByTab(context.link('Home'));

				for (const name of ['About', 'Products']) {
					await userEvent.keyboard(`{${key}}`);
					await expect.element(context.button(name)).toHaveFocus();
				}
				await userEvent.keyboard(`{${key}}`);
				await expect.element(context.link('Contact')).toHaveFocus();
				await userEvent.keyboard(`{${key}}`);

				await expect.element(context.link('Contact')).toHaveFocus();
			}
		);

		it.each(['ArrowLeft', 'ArrowUp'])(
			'moves back along the top level with %s, stopping at the first item',
			async (key) => {
				const context = await setup();
				await focusByTab(context.link('Home'));
				await userEvent.keyboard('{End}');
				await expect.element(context.link('Contact')).toHaveFocus();

				for (const name of ['Products', 'About']) {
					await userEvent.keyboard(`{${key}}`);
					await expect.element(context.button(name)).toHaveFocus();
				}
				await userEvent.keyboard(`{${key}}`);
				await expect.element(context.link('Home')).toHaveFocus();
				await userEvent.keyboard(`{${key}}`);

				await expect.element(context.link('Home')).toHaveFocus();
			}
		);

		it('goes to the first and last top-level item with Home and End', async () => {
			const context = await setup();
			await focusByTab(context.link('Home'));
			await userEvent.keyboard('{ArrowRight}');

			await userEvent.keyboard('{End}');
			await expect.element(context.link('Contact')).toHaveFocus();
			await userEvent.keyboard('{Home}');

			await expect.element(context.link('Home')).toHaveFocus();
		});

		it('swaps Left and Right in right-to-left text, read where the menu sits', async () => {
			const context = await setup({}, addToBody('<div dir="rtl"></div>') as HTMLElement);
			await focusByTab(context.link('Home'));

			await userEvent.keyboard('{ArrowLeft}');
			await expect.element(context.button('About')).toHaveFocus();
			await userEvent.keyboard('{ArrowRight}');

			await expect.element(context.link('Home')).toHaveFocus();
		});

		it.each(['ArrowDown', 'ArrowRight'])(
			'enters an open section’s list with %s from its button',
			async (key) => {
				const context = await setup();
				await openAboutByKeyboard(context);

				await userEvent.keyboard(`{${key}}`);

				await expect.element(context.link('Overview')).toHaveFocus();
			}
		);

		it('enters an open list with the arrow toward the end of the line in right-to-left text', async () => {
			rightToLeftPage();
			const context = await setup();
			await openAboutByKeyboard(context);

			await userEvent.keyboard('{ArrowLeft}');

			await expect.element(context.link('Overview')).toHaveFocus();
		});

		it('moves on from a closed section’s button with Down Arrow', async () => {
			const context = await setup();
			await focusByTab(context.link('Home'));
			await userEvent.keyboard('{ArrowRight}');

			await userEvent.keyboard('{ArrowDown}');

			await expect.element(context.button('Products')).toHaveFocus();
		});

		it('moves down and up a list’s links, stopping at either end', async () => {
			const context = await setup();
			await openAboutByKeyboard(context);
			await userEvent.keyboard('{ArrowDown}');

			await userEvent.keyboard('{ArrowDown}');
			await expect.element(context.link('Team')).toHaveFocus();
			await userEvent.keyboard('{ArrowDown}');
			await expect.element(context.link('Careers')).toHaveFocus();
			await userEvent.keyboard('{ArrowDown}');
			await expect.element(context.link('Careers')).toHaveFocus();
			await userEvent.keyboard('{ArrowUp}');
			await expect.element(context.link('Team')).toHaveFocus();
			await userEvent.keyboard('{ArrowUp}');
			await userEvent.keyboard('{ArrowUp}');

			await expect.element(context.link('Overview')).toHaveFocus();
			await expectOpen(context, 'About');
		});

		it.each([
			['ltr', 'ArrowRight', 'ArrowLeft'],
			['rtl', 'ArrowLeft', 'ArrowRight']
		])(
			'moves along a list’s links with the arrows along the line in %s text',
			async (dir, forward, back) => {
				if (dir === 'rtl') rightToLeftPage();
				const context = await setup();
				await openAboutByKeyboard(context);
				await userEvent.keyboard('{ArrowDown}');

				await userEvent.keyboard(`{${forward}}`);
				await expect.element(context.link('Team')).toHaveFocus();
				await userEvent.keyboard(`{${back}}`);

				await expect.element(context.link('Overview')).toHaveFocus();
			}
		);

		it('goes to a list’s first and last link with Home and End', async () => {
			const context = await setup();
			await openAboutByKeyboard(context);
			await userEvent.keyboard('{ArrowDown}');

			await userEvent.keyboard('{End}');
			await expect.element(context.link('Careers')).toHaveFocus();
			await userEvent.keyboard('{Home}');

			await expect.element(context.link('Overview')).toHaveFocus();
		});

		it('leaves keys held with a modifier to the browser', async () => {
			const context = await setup();
			await focusByTab(context.link('Home'));
			const allowed = keyDefaultAllowed();

			for (const key of [
				'{Alt>}{ArrowRight}{/Alt}',
				'{Control>}{ArrowRight}{/Control}',
				'{Meta>}{ArrowRight}{/Meta}'
			]) {
				await userEvent.keyboard(key);
				expect(allowed()).toBe(true);
				await expect.element(context.link('Home')).toHaveFocus();
			}
		});

		it('keeps the page from scrolling as the arrows, Home and End move focus', async () => {
			const context = await setup();
			await openAboutByKeyboard(context);
			addToBody('<div style="block-size: 300vh"></div>');

			// Each key on its own: Home would undo a scroll End had made.
			for (const key of [
				'End',
				'Home',
				'ArrowRight',
				'ArrowDown',
				'ArrowDown',
				'End',
				'ArrowDown'
			]) {
				await userEvent.keyboard(`{${key}}`);
				expect(document.scrollingElement!.scrollTop).toBe(0);
			}

			await expect.element(context.link('Careers')).toHaveFocus();
		});

		it('leaves other keys to the browser, which scrolls', async () => {
			const context = await setup();
			await focusByTab(context.link('Home'));
			addToBody('<div style="block-size: 300vh"></div>');

			await userEvent.keyboard('{PageDown}');

			await expect.poll(() => document.scrollingElement!.scrollTop).toBeGreaterThan(0);
			await expect.element(context.link('Home')).toHaveFocus();
		});
	});

	describe('layout', () => {
		it('lays out the top level in a row', async () => {
			const { link, button } = await setup();

			const home = rect(link('Home').element());
			const about = rect(button('About').element());
			expect(about.left).toBeGreaterThan(home.right);
			expect(about.top).toBeCloseTo(home.top, 0);
		});

		it('runs the top level from right to left, the chevron at each button’s end, in right-to-left text', async () => {
			rightToLeftPage();
			const { link, button } = await setup();

			const home = rect(link('Home').element());
			const about = button('About').element();
			expect(rect(about).right).toBeLessThan(home.left);
			const chevron = rect(about.querySelector('svg')!);
			const label = rect(about.querySelector('span')!);
			expect(chevron.right).toBeLessThanOrEqual(label.left);
		});

		it('shows an open list below its button, starting at its start edge, over what follows', async () => {
			const context = await setup({}, betweenButtons());
			await context.button('About').click();

			const button = rect(context.button('About').element());
			const list = rect(context.listOf('About'));
			expect(list.top).toBeGreaterThanOrEqual(button.bottom);
			expect(list.left).toBeCloseTo(button.left, 0);
			expect(isOnTop(context.link('Careers').element())).toBe(true);
		});

		it('opens a list from its button’s right edge in right-to-left text', async () => {
			rightToLeftPage();
			const context = await setup();

			await context.button('About').click();

			expect(rect(context.listOf('About')).right).toBeCloseTo(
				rect(context.button('About').element()).right,
				0
			);
		});

		it('fits a long list below its button in the viewport, scrolling it', async () => {
			const links = Array.from({ length: 60 }, (_, index) => ({
				label: `Link ${index + 1}`,
				href: `/link-${index + 1}`
			}));
			const context = await setup({ items: [{ label: 'About', links }] });

			await context.button('About').click();

			const list = context.listOf('About');
			expect(rect(list).top).toBeGreaterThanOrEqual(rect(context.button('About').element()).bottom);
			expect(rect(list).bottom).toBeLessThanOrEqual(document.documentElement.clientHeight);
			expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
		});

		// Firefox misplaces a top-layer popup whose direction differs from the page's:
		// https://bugzilla.mozilla.org/show_bug.cgi?id=2019601
		it.skipIf(server.browser === 'firefox')(
			'opens a list from its button’s right edge when only the menu’s subtree is right to left',
			async () => {
				const context = await setup({}, addToBody('<div dir="rtl"></div>') as HTMLElement);

				await context.button('About').click();

				expect(rect(context.listOf('About')).right).toBeCloseTo(
					rect(context.button('About').element()).right,
					0
				);
			}
		);

		it('is not clipped by an ancestor that hides overflow', async () => {
			const target = addToBody('<div style="overflow: hidden; block-size: 3rem"></div>');
			const context = await setup({}, target as HTMLElement);
			await context.button('About').click();

			expect(rect(context.link('Careers').element()).top).toBeGreaterThan(rect(target).bottom);
			expect(isOnTop(context.link('Careers').element())).toBe(true);
		});

		it('wraps onto more lines when it runs out of room', async () => {
			const { link } = await setup({ style: 'width: 10rem' });

			expect(rect(link('Contact').element()).top).toBeGreaterThan(
				rect(link('Home').element()).bottom
			);
		});
	});

	describe('styles', () => {
		it.each(textSizedIconFonts)(
			"in %s, centres the chevron on the label's cap height, as tall and stroked like the label",
			async (_, wrapper) => {
				const { button } = await setup({}, wrapper?.());
				const about = button('About').element();
				const cap = capRect(labelText(about.querySelector('span')!));

				expectTextSizedIcon(about.querySelector('svg')!, cap);
			}
		);

		it('turns its chevron over when expanded', async () => {
			const { button } = await setup();
			const rotate = () => getComputedStyle(button('About').element().querySelector('svg')!).rotate;
			expect(rotate()).toBe('none');

			await button('About').click();

			await expect.poll(rotate).toBe('180deg');
		});

		it('draws the open list on the popup surface', async () => {
			const context = await setup();
			overrideToken('--ui-color-border', 'oklch(40% 0.1 250)');
			await context.button('About').click();

			const style = getComputedStyle(context.listOf('About'));
			expect(style.borderTopStyle).toBe('solid');
			expect(style.borderTopColor).toBe('oklch(0.4 0.1 250)');
			expect(style.listStyleType).toBe('none');
			expect(parseFloat(style.paddingTop)).toBeGreaterThan(0);
		});

		it('tints top-level items and links with the accent on hover', async () => {
			overrideAccent();
			const context = await setup();
			await expectAccentHoverTint(context.button('About'));
			await expectAccentHoverTint(context.link('Home'));
			await context.button('About').click();

			await expectAccentHoverTint(context.link('Team'));
		});

		it('draws a focus ring in the accent color on keyboard focus', async () => {
			overrideAccent();
			const context = await setup();
			await openAboutByKeyboard(context);
			expectAccentFocusRing(context.button('About').element());

			await userEvent.tab();

			expectAccentFocusRing(context.link('Overview').element());
		});

		it('draws the current page in the accent color, underlined, and other links plainly', async () => {
			overrideAccent();
			const { link } = await setup({ current: '/' });

			const current = getComputedStyle(link('Home').element());
			expect(current.color).toBe('oklch(0.5 0.2 140)');
			expect(current.textDecorationLine).toBe('underline');
			expect(getComputedStyle(link('Contact').element()).textDecorationLine).toBe('none');
		});

		it('keeps the current page underlined in forced colors mode', async () => {
			await forceColors();
			const { link } = await setup({ current: '/' });

			expect(getComputedStyle(link('Home').element()).textDecorationLine).toBe('underline');
			expect(getComputedStyle(link('Contact').element()).textDecorationLine).toBe('none');
		});

		it('draws every link, the current page included, in the system link color in forced colors mode', async () => {
			await forceColors();
			const { link } = await setup({ current: '/' });

			const [linkText] = systemColors('LinkText');
			expect(getComputedStyle(link('Home').element()).color).toBe(linkText);
			expect(getComputedStyle(link('Contact').element()).color).toBe(linkText);
		});

		// WebKit's emulation never replaces author colors, so only the other engines force them.
		it.skipIf(server.browser === 'webkit')(
			'leaves its buttons to the system button color in forced colors mode',
			async () => {
				await forceColors();
				const { button } = await setup();

				const [buttonText] = systemColors('ButtonText');
				expect(getComputedStyle(button('About').element()).color).toBe(buttonText);
			}
		);

		it('takes the surrounding font', async () => {
			const wrapper = fontWrapper();
			await setup({}, wrapper);

			const nav = page.getByRole('navigation');
			expect(fontOf(nav.getByRole('button', { name: 'About' }).element())).toEqual(fontOf(wrapper));
			expect(fontOf(nav.getByRole('link', { name: 'Home' }).element())).toEqual(fontOf(wrapper));
		});

		it('styles itself with the design tokens, which consumers can override', async () => {
			const { button } = await setup();
			const radius = () => getComputedStyle(button('About').element()).borderTopLeftRadius;
			expect(radius()).toBe('6px');

			overrideToken('--ui-radius-md', '10px');

			expect(radius()).toBe('10px');
		});
	});
});

describe('NavigationMenu attributes', () => {
	it('merges a consumer class with its own and passes style through', async () => {
		const { nav } = await setup({ class: ['top', { hidden: false }], style: 'width: 30rem' });

		await expect.element(nav).toHaveClass('navigation-menu', 'top');
		await expect.element(nav).not.toHaveClass('hidden');
		expect(getComputedStyle(nav.element()).width).toBe('480px');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.muted { color: oklch(40% 0.1 100) }</style>');
		const { nav } = await setup({ class: 'muted' });

		expect(getComputedStyle(nav.element()).color).toBe('oklch(0.4 0.1 100)');
	});

	it('passes other attributes to the nav', async () => {
		const { nav } = await setup({ 'data-testid': 'site', id: 'site-nav' });

		await expect.element(nav).toHaveAttribute('data-testid', 'site');
		await expect.element(nav).toHaveAttribute('id', 'site-nav');
	});

	it('binds ref to the nav', async () => {
		let ref: HTMLElement | null | undefined;
		await render(NavigationMenu, {
			items: siteSections,
			label: 'Main',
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
		const owned: Partial<NavigationMenuProps> = { 'aria-label': 'Site' };
		const { nav } = await setup(owned);

		await expect.element(nav).toHaveAttribute('aria-label', 'Main');
	});

	it('runs a consumer onkeydown before its own', async () => {
		const focusedWhenCalled: (Element | null)[] = [];
		const onkeydown = vi.fn((event: KeyboardEvent) => {
			if (event.key === 'Escape') focusedWhenCalled.push(document.activeElement);
		});
		const context = await setup({ onkeydown });
		await openAboutByKeyboard(context);
		await userEvent.tab();

		await userEvent.keyboard('{Escape}');

		// Escape moves focus to the button, so focus still on the link shows the consumer ran first.
		expect(focusedWhenCalled).toEqual([context.link('Overview').element()]);
		await expectClosed(context, 'About');
	});

	it('skips its own keys when a consumer onkeydown prevents the default', async () => {
		const context = await setup({ onkeydown: (event: KeyboardEvent) => event.preventDefault() });
		await context.button('About').click();

		await userEvent.keyboard('{ArrowRight}');
		await expect.element(context.button('About')).toHaveFocus();
		await userEvent.keyboard('{Escape}');

		await expectOpen(context, 'About');
	});

	it('runs a consumer onfocusout as well as its own', async () => {
		const onfocusout = vi.fn();
		const context = await setup({ onfocusout }, betweenButtons());
		await context.button('About').click();

		await page.getByRole('button', { name: 'After' }).click();

		expect(onfocusout).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({ type: 'focusout' })
		);
		await expectClosed(context, 'About');
	});
});
