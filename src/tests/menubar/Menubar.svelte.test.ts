import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { commands, page, server, userEvent, type Locator } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Menubar, type MenubarProps } from '#lib';
import { addToBody, betweenButtons } from '../fixtures/add-to-body.js';
import { rightToLeftPage, rightToLeftSubtree } from '../fixtures/direction.js';
import { editorMenus } from '../fixtures/editor-menus.js';
import { focusByTab } from '../fixtures/focus.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import { formOnPage } from '../fixtures/form.js';
import { keyDefaultAllowed } from '../fixtures/key-default.js';
import { manyOptions } from '../fixtures/many-options.js';
import { strongLabel } from '../fixtures/labelled-snippets.js';
import { rect } from '../fixtures/rect.js';
import { scrolledPage } from '../fixtures/scroll.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { overrideToken } from '../fixtures/tokens.js';

async function setup(props: Partial<ComponentProps<typeof Menubar>> = {}, target?: HTMLElement) {
	const onselect = vi.fn();
	const oncheckedchange = vi.fn();
	const result = await render(Menubar, {
		target,
		props: { label: 'Editor', items: editorMenus, onselect, oncheckedchange, ...props }
	});
	const menubar = page.getByRole('menubar', { name: 'Editor' });
	// Items in closed menus are hidden, and tests check their state there too.
	const includeHidden = true;
	const item = (name: string) => page.getByRole('menuitem', { name, exact: true, includeHidden });
	const checkbox = (name: string) => page.getByRole('menuitemcheckbox', { name, includeHidden });
	const radio = (name: string) => page.getByRole('menuitemradio', { name, includeHidden });
	const menu = (name: string) => page.getByRole('menu', { name, exact: true, includeHidden: true });
	return { ...result, menubar, item, checkbox, radio, menu, onselect, oncheckedchange };
}

type Setup = Awaited<ReturnType<typeof setup>>;

async function expectOpen({ item, menu }: Setup, name: string) {
	await expect.element(item(name)).toHaveAttribute('aria-expanded', 'true');
	await expect.element(menu(name)).toBeVisible();
}

async function expectClosed({ item, menu }: Setup, name: string) {
	await expect.element(item(name)).toHaveAttribute('aria-expanded', 'false');
	await expect.element(menu(name)).not.toBeVisible();
}

async function expectAllClosed(context: Setup) {
	for (const name of ['File', 'Open recent', 'Edit', 'View']) await expectClosed(context, name);
}

/** Tabs to the menubar's first item and opens its menu with Down Arrow. */
async function openFile(context: Setup) {
	await focusByTab(context.item('File'));
	await userEvent.keyboard('{ArrowDown}');
	await expect.element(context.item('New')).toHaveFocus();
}

/** Opens the View menu from the keyboard, focusing its first item. */
async function openView(context: Setup) {
	await focusByTab(context.item('File'));
	await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowDown}');
	await expect.element(context.checkbox('Word wrap')).toHaveFocus();
}

/** The text of the menu items in `within`, in order. */
const itemNames = (within: Locator) =>
	within
		.getByRole('menuitem')
		.all()
		.map((each) => each.element().textContent?.trim());

describe('Menubar', () => {
	describe('structure', () => {
		it('renders a named menubar of items, each with a menu saying so', async () => {
			const { menubar, item } = await setup();

			expect(itemNames(menubar)).toEqual(['File', 'Edit', 'View', 'Window', 'Help']);
			for (const name of ['File', 'Edit', 'View', 'Window']) {
				await expect.element(item(name)).toHaveAttribute('aria-haspopup', 'menu');
				await expect.element(item(name)).toHaveAttribute('aria-expanded', 'false');
			}
			await expect.element(item('Help')).not.toHaveAttribute('aria-haspopup');
			await expect.element(item('Help')).not.toHaveAttribute('aria-expanded');
		});

		it('names each menu after its item, which controls it', async () => {
			const context = await setup();
			await openFile(context);

			await expect
				.element(context.item('File'))
				.toHaveAttribute('aria-controls', context.menu('File').element().id);
			await expect
				.element(context.item('Open recent'))
				.toHaveAttribute('aria-controls', context.menu('Open recent').element().id);
			await expect.element(context.item('Open recent')).toHaveAttribute('aria-haspopup', 'menu');
			expect(itemNames(context.menu('File'))).toEqual([
				'New',
				'Open',
				'Open recent',
				'Print',
				'Quit'
			]);
			await expect.element(context.menu('File').getByRole('separator')).toBeInTheDocument();
		});

		it('nests each menu right after its item, the two wrapped in a presentational element', async () => {
			const context = await setup();
			await openFile(context);

			for (const name of ['File', 'Open recent']) {
				const opener = context.item(name).element();
				expect(opener.nextElementSibling).toBe(context.menu(name).element());
				expect(opener.parentElement?.getAttribute('role')).toBe('none');
			}
			expect(context.menu('File').element().contains(context.menu('Open recent').element())).toBe(
				true
			);
		});

		it('starts with every menu closed', async () => {
			await expectAllClosed(await setup());
		});

		it('renders checkbox items and a named group of radio items, checked by checked', async () => {
			const context = await setup({ checked: ['ruler', 'medium'] });
			await openView(context);

			await expect.element(context.checkbox('Word wrap')).toHaveAttribute('aria-checked', 'false');
			await expect.element(context.checkbox('Ruler')).toHaveAttribute('aria-checked', 'true');
			const zoom = context.menu('View').getByRole('group', { name: 'Zoom' });
			expect(
				zoom
					.getByRole('menuitemradio')
					.all()
					.map((each) => [each.element().textContent?.trim(), each.element().ariaChecked])
			).toEqual([
				['Small', 'false'],
				['Medium', 'true'],
				['Large', 'false']
			]);
		});

		it('marks disabled items, in the menubar and in menus', async () => {
			const context = await setup();
			await openFile(context);

			await expect.element(context.item('Window')).toHaveAttribute('aria-disabled', 'true');
			await expect.element(context.item('Print')).toHaveAttribute('aria-disabled', 'true');
			await expect.element(context.item('New')).not.toHaveAttribute('aria-disabled');
		});

		it('renders items as buttons that do not submit', async () => {
			const context = await setup();
			await openFile(context);

			for (const name of ['File', 'Help', 'New', 'Open recent']) {
				expect(context.item(name).element().localName).toBe('button');
				await expect.element(context.item(name)).toHaveAttribute('type', 'button');
			}
		});
	});

	describe('menubar keyboard', () => {
		it('puts only the first item in the tab order', async () => {
			const { menubar } = await setup();

			expect(
				menubar
					.getByRole('menuitem')
					.all()
					.map((each) => each.element().getAttribute('tabindex'))
			).toEqual(['0', '-1', '-1', '-1', '-1']);
		});

		it.each([
			['ArrowRight', 'File', '', 'Edit'],
			['ArrowRight', 'Help', '{End}', 'File'],
			['ArrowLeft', 'File', '', 'Help'],
			['ArrowLeft', 'Edit', '{ArrowRight}', 'File'],
			['Home', 'View', '{ArrowRight}{ArrowRight}', 'File'],
			['End', 'Edit', '{ArrowRight}', 'Help']
		])('%s moves from %s to %s, keeping menus closed', async (key, from, reach, to) => {
			const context = await setup();
			await focusByTab(context.item('File'));
			if (reach) await userEvent.keyboard(reach);
			await expect.element(context.item(from)).toHaveFocus();

			await userEvent.keyboard(`{${key}}`);

			await expect.element(context.item(to)).toHaveFocus();
			await expect.element(context.item(to)).toHaveAttribute('tabindex', '0');
			await expect.element(context.item(from)).toHaveAttribute('tabindex', '-1');
			await expectAllClosed(context);
		});

		it('moves onto a disabled item', async () => {
			const context = await setup();
			await focusByTab(context.item('File'));

			await userEvent.keyboard('{End}{ArrowLeft}');

			await expect.element(context.item('Window')).toHaveFocus();
		});

		it('puts the first enabled item in the tab order when the first is disabled', async () => {
			const context = await setup(
				{ items: [{ ...editorMenus[0], disabled: true }, ...editorMenus.slice(1)] },
				betweenButtons()
			);
			await focusByTab(page.getByRole('button', { name: 'Before' }));

			await userEvent.tab();
			await expect.element(context.item('Edit')).toHaveFocus();
			await userEvent.keyboard('{ArrowLeft}');
			await userEvent.tab();
			await userEvent.tab({ shift: true });

			await expect.element(context.item('Edit')).toHaveFocus();
		});

		it('returns the tab stop to the first item once focus leaves', async () => {
			const context = await setup({}, betweenButtons());
			await focusByTab(page.getByRole('button', { name: 'Before' }));
			await userEvent.tab();
			await userEvent.keyboard('{ArrowRight}');
			await expect.element(context.item('Edit')).toHaveFocus();

			await userEvent.tab();
			await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
			await userEvent.tab({ shift: true });

			await expect.element(context.item('File')).toHaveFocus();
		});

		it.each([
			['{ArrowDown}', 'New'],
			['{Enter}', 'New'],
			['[Space]', 'New'],
			['{ArrowUp}', 'Quit']
		])('%s opens the menu and focuses %s', async (key, focused) => {
			const context = await setup();
			await focusByTab(context.item('File'));

			await userEvent.keyboard(key);

			await expectOpen(context, 'File');
			await expect.element(context.item(focused)).toHaveFocus();
			expect(context.onselect).not.toHaveBeenCalled();
		});

		it('keeps the page from scrolling on the keys it handles', async () => {
			const context = await setup();
			addToBody('<div style="block-size: 300vh"></div>');
			await focusByTab(context.item('File'));

			await userEvent.keyboard('{End}{Home}{ArrowDown}{Escape}{ArrowUp}');
			await expect.element(context.item('Quit')).toHaveFocus();
			await userEvent.keyboard('{Escape}[Space]{ArrowDown}');

			await expect.element(context.item('Open')).toHaveFocus();
			expect(document.scrollingElement!.scrollTop).toBe(0);
		});

		it('leaves Down Arrow on an item with no menu to the browser, which scrolls', async () => {
			const context = await setup();
			addToBody('<div style="block-size: 300vh"></div>');
			await focusByTab(context.item('File'));
			await userEvent.keyboard('{End}');
			const position = scrolledPage();
			const before = position();

			await userEvent.keyboard('{ArrowDown}');

			await expect.poll(position).not.toEqual(before);
			await expect.element(context.item('Help')).toHaveFocus();
		});

		it.each(['{Enter}', '[Space]'])('%s picks an item with no menu', async (key) => {
			const context = await setup();
			await focusByTab(context.item('File'));
			await userEvent.keyboard('{End}');

			await userEvent.keyboard(key);

			expect(context.onselect).toHaveBeenCalledExactlyOnceWith('help');
			await expect.element(context.item('Help')).toHaveFocus();
		});

		it.each(['{ArrowDown}', '{ArrowUp}', '{Enter}', '[Space]'])(
			'%s neither opens nor picks a disabled item',
			async (key) => {
				const context = await setup();
				await focusByTab(context.item('File'));
				await userEvent.keyboard('{End}{ArrowLeft}');

				await userEvent.keyboard(key);

				await expectClosed(context, 'Window');
				await expect.element(context.item('Window')).toHaveFocus();
				expect(context.onselect).not.toHaveBeenCalled();
			}
		);

		it('moves to the next item starting with a typed character, disabled ones too', async () => {
			const context = await setup();
			await focusByTab(context.item('File'));

			await userEvent.keyboard('v');
			await expect.element(context.item('View')).toHaveFocus();
			await userEvent.keyboard('h');
			await expect.element(context.item('Help')).toHaveFocus();
			await userEvent.keyboard('x');
			await expect.element(context.item('Help')).toHaveFocus();
			await userEvent.keyboard('w');
			await expect.element(context.item('Window')).toHaveFocus();
			await expectAllClosed(context);
		});

		it('opens the menu of the item typing moves to while a menu is open', async () => {
			const context = await setup();
			await context.item('File').click();

			await userEvent.keyboard('v');

			await expect.element(context.item('View')).toHaveFocus();
			await expectOpen(context, 'View');
			await expectClosed(context, 'File');
		});

		it('closes a menu opened by a click with Escape, keeping focus on its item', async () => {
			const context = await setup();
			await context.item('File').click();
			await expectOpen(context, 'File');

			await userEvent.keyboard('{Escape}');

			await expectClosed(context, 'File');
			await expect.element(context.item('File')).toHaveFocus();
		});

		it('opens the next item’s menu when moving along the menubar with a menu open', async () => {
			const context = await setup();
			await context.item('File').click();

			await userEvent.keyboard('{ArrowRight}');

			await expect.element(context.item('Edit')).toHaveFocus();
			await expectOpen(context, 'Edit');
			await expectClosed(context, 'File');

			await userEvent.keyboard('{End}');

			await expect.element(context.item('Help')).toHaveFocus();
			await expectAllClosed(context);
		});

		it.each(['Alt', 'Control', 'Meta'])(
			'leaves arrows held with %s to the browser',
			async (key) => {
				const context = await setup();
				await focusByTab(context.item('File'));
				const allowed = keyDefaultAllowed();

				await userEvent.keyboard(`{${key}>}{ArrowRight}`);
				expect(allowed()).toBe(true);
				await userEvent.keyboard(`{/${key}}`);

				await expect.element(context.item('File')).toHaveFocus();
			}
		);

		it.each([
			['Alt', 'ArrowDown'],
			['Control', 'ArrowUp'],
			['Meta', 'ArrowDown']
		])('leaves %s+%s on a menubar item to the browser', async (modifier, key) => {
			const context = await setup();
			await focusByTab(context.item('File'));
			const allowed = keyDefaultAllowed();

			await userEvent.keyboard(`{${modifier}>}{${key}}`);
			expect(allowed()).toBe(true);
			await userEvent.keyboard(`{/${modifier}}`);

			await expectAllClosed(context);
		});
	});

	describe('menu keyboard', () => {
		it.each(
			['Alt', 'Control', 'Meta'].flatMap((modifier) =>
				['ArrowLeft', 'ArrowRight', 'ArrowDown'].map((key) => [modifier, key])
			)
		)('leaves %s+%s in a menu to the browser', async (modifier, key) => {
			const context = await setup();
			await openFile(context);
			await expect.element(context.item('New')).toHaveFocus();
			const allowed = keyDefaultAllowed();

			await userEvent.keyboard(`{${modifier}>}{${key}}`);
			expect(allowed()).toBe(true);
			await userEvent.keyboard(`{/${modifier}}`);

			await expect.element(context.item('New')).toHaveFocus();
			await expectOpen(context, 'File');
		});

		it.each([
			['ArrowDown', 'New', '', 'Open'],
			['ArrowDown', 'Open recent', '{ArrowDown}{ArrowDown}', 'Print'],
			['ArrowDown', 'Quit', '{End}', 'New'],
			['ArrowUp', 'New', '', 'Quit'],
			['ArrowUp', 'Quit', '{End}', 'Print'],
			['Home', 'Quit', '{End}', 'New'],
			['End', 'Open', '{ArrowDown}', 'Quit']
		])('%s moves from %s to %s, onto disabled items too', async (key, from, reach, to) => {
			const context = await setup();
			await openFile(context);
			if (reach) await userEvent.keyboard(reach);
			await expect.element(context.item(from)).toHaveFocus();

			await userEvent.keyboard(`{${key}}`);

			await expect.element(context.item(to)).toHaveFocus();
		});

		it('moves through checkbox and radio items alike', async () => {
			const context = await setup();
			await openView(context);

			await userEvent.keyboard('{ArrowDown}{ArrowDown}');
			await expect.element(context.radio('Small')).toHaveFocus();
			await userEvent.keyboard('{End}{ArrowDown}');
			await expect.element(context.checkbox('Word wrap')).toHaveFocus();
		});

		it('moves to the next item starting with a typed character, disabled ones too', async () => {
			const context = await setup();
			await openFile(context);

			await userEvent.keyboard('o');
			await expect.element(context.item('Open')).toHaveFocus();
			await userEvent.keyboard('o');
			await expect.element(context.item('Open recent')).toHaveFocus();
			await userEvent.keyboard('x');
			await expect.element(context.item('Open recent')).toHaveFocus();
			await userEvent.keyboard('p');
			await expect.element(context.item('Print')).toHaveFocus();
			await userEvent.keyboard('n');
			await expect.element(context.item('New')).toHaveFocus();
		});

		it.each(['{Enter}', '[Space]'])(
			'%s picks an item, closing the menu and returning focus to the menubar',
			async (key) => {
				const context = await setup();
				await openFile(context);
				await userEvent.keyboard('{ArrowDown}');

				await userEvent.keyboard(key);

				expect(context.onselect).toHaveBeenCalledExactlyOnceWith('open');
				await expectClosed(context, 'File');
				await expect.element(context.item('File')).toHaveFocus();
			}
		);

		it.each(['{Enter}', '[Space]'])('%s does nothing on a disabled item', async (key) => {
			const context = await setup();
			await openFile(context);
			await userEvent.keyboard('{End}{ArrowUp}');
			await expect.element(context.item('Print')).toHaveFocus();

			await userEvent.keyboard(key);

			expect(context.onselect).not.toHaveBeenCalled();
			await expectOpen(context, 'File');
			await expect.element(context.item('Print')).toHaveFocus();
		});

		it.each(['{Enter}', '[Space]', '{ArrowRight}'])(
			'%s opens a submenu and focuses its first item',
			async (key) => {
				const context = await setup();
				await openFile(context);
				await userEvent.keyboard('{ArrowDown}{ArrowDown}');

				await userEvent.keyboard(key);

				await expectOpen(context, 'Open recent');
				await expectOpen(context, 'File');
				await expect.element(context.item('Notes.txt')).toHaveFocus();
				expect(context.onselect).not.toHaveBeenCalled();
			}
		);

		it.each(['{Escape}', '{ArrowLeft}'])(
			'%s closes a submenu, returning focus to its item',
			async (key) => {
				const context = await setup();
				await openFile(context);
				await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowRight}');

				await userEvent.keyboard(key);

				await expectClosed(context, 'Open recent');
				await expectOpen(context, 'File');
				await expect.element(context.item('Open recent')).toHaveFocus();
			}
		);

		it('picks an item in a submenu, closing every menu', async () => {
			const context = await setup();
			await openFile(context);
			await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowRight}{ArrowDown}');

			await userEvent.keyboard('{Enter}');

			expect(context.onselect).toHaveBeenCalledExactlyOnceWith('todo');
			await expectAllClosed(context);
			await expect.element(context.item('File')).toHaveFocus();
		});

		it('closes the submenu when focus moves on to another item of its menu', async () => {
			const context = await setup();
			await openFile(context);
			await userEvent.keyboard('{ArrowDown}{ArrowDown}');
			await userEvent.hover(context.item('Open recent'));
			await expectOpen(context, 'Open recent');

			await userEvent.keyboard('{ArrowDown}');

			await expect.element(context.item('Print')).toHaveFocus();
			await expectClosed(context, 'Open recent');
		});

		it('closes the menu with Escape, returning focus to its item', async () => {
			const context = await setup();
			await openFile(context);

			await userEvent.keyboard('{Escape}');

			await expectClosed(context, 'File');
			await expect.element(context.item('File')).toHaveFocus();
		});

		it.each([
			['from a menu', '{ArrowDown}'],
			['from a submenu', '{ArrowDown}{ArrowDown}{ArrowRight}']
		])(
			'Right Arrow on an item with no submenu moves %s to the next menubar item, opening its menu',
			async (_, keys) => {
				const context = await setup();
				await openFile(context);
				await userEvent.keyboard(keys);

				await userEvent.keyboard('{ArrowRight}');

				await expect.element(context.item('Edit')).toHaveFocus();
				await expectOpen(context, 'Edit');
				await expectClosed(context, 'File');
				await expectClosed(context, 'Open recent');
			}
		);

		it('Left Arrow in a menu moves to the previous menubar item, opening its menu', async () => {
			const context = await setup();
			await openView(context);

			await userEvent.keyboard('{ArrowLeft}');

			await expect.element(context.item('Edit')).toHaveFocus();
			await expectOpen(context, 'Edit');
			await expectClosed(context, 'View');
		});

		it('wraps from the first menubar item to the last with Left Arrow, opening no menu it lacks', async () => {
			const context = await setup();
			await openFile(context);

			await userEvent.keyboard('{ArrowLeft}');

			await expect.element(context.item('Help')).toHaveFocus();
			await expectAllClosed(context);
		});

		it('does not open the menu of a disabled menubar item it moves to', async () => {
			const context = await setup();
			await openView(context);

			await userEvent.keyboard('{ArrowRight}');

			await expect.element(context.item('Window')).toHaveFocus();
			await expectClosed(context, 'Window');
			await expectClosed(context, 'View');
		});

		it('wraps from the last menubar item to the first with Right Arrow, opening its menu', async () => {
			const context = await setup({ items: editorMenus.slice(0, 3) });
			await openView(context);

			await userEvent.keyboard('{ArrowRight}');

			await expect.element(context.item('File')).toHaveFocus();
			await expectOpen(context, 'File');
			await expectClosed(context, 'View');
		});

		it('neither opens a disabled submenu with Right Arrow nor on pointing at it', async () => {
			const context = await setup({
				items: [
					{
						value: 'file',
						label: 'File',
						items: [
							{ value: 'new', label: 'New' },
							{
								value: 'recent',
								label: 'Open recent',
								disabled: true,
								items: [{ value: 'notes', label: 'Notes.txt' }]
							}
						]
					},
					{ value: 'help', label: 'Help' }
				]
			});
			await openFile(context);
			await userEvent.keyboard('{ArrowDown}');

			await userEvent.keyboard('{ArrowRight}');
			await expect.element(context.item('Open recent')).toHaveFocus();
			await expectClosed(context, 'Open recent');

			await userEvent.hover(context.item('New'));
			await userEvent.hover(context.item('Open recent'));
			await expect.element(context.item('Open recent')).toHaveFocus();
			await expectClosed(context, 'Open recent');
		});

		it('leaves the menubar with Tab from a menu, closing it', async () => {
			const context = await setup({}, betweenButtons());
			await focusByTab(page.getByRole('button', { name: 'Before' }));
			await userEvent.tab();
			await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowRight}');
			await expect.element(context.item('Notes.txt')).toHaveFocus();

			await userEvent.tab();

			await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
			await expectAllClosed(context);
		});

		it('leaves the menubar with Shift+Tab from a menu, closing it', async () => {
			const context = await setup({}, betweenButtons());
			await focusByTab(page.getByRole('button', { name: 'Before' }));
			await userEvent.tab();
			await userEvent.keyboard('{ArrowRight}{ArrowDown}');
			await expect.element(context.item('Undo')).toHaveFocus();

			await userEvent.tab({ shift: true });

			await expect.element(page.getByRole('button', { name: 'Before' })).toHaveFocus();
			await expectAllClosed(context);
		});
	});

	describe('checkbox and radio items', () => {
		it('turns a checkbox item on with Space, keeping the menu open', async () => {
			const context = await setup({ checked: ['medium'] });
			await openView(context);

			await userEvent.keyboard('[Space]');

			await expect.element(context.checkbox('Word wrap')).toHaveAttribute('aria-checked', 'true');
			expect(context.oncheckedchange).toHaveBeenCalledExactlyOnceWith(['medium', 'wrap']);
			await expectOpen(context, 'View');
			await expect.element(context.checkbox('Word wrap')).toHaveFocus();
		});

		it('turns a checkbox item off with Enter, closing the menu', async () => {
			const context = await setup({ checked: ['wrap', 'medium'] });
			await openView(context);

			await userEvent.keyboard('{Enter}');

			expect(context.oncheckedchange).toHaveBeenCalledExactlyOnceWith(['medium']);
			await expectClosed(context, 'View');
			await expect.element(context.item('View')).toHaveFocus();
			await userEvent.keyboard('{ArrowDown}');
			await expect.element(context.checkbox('Word wrap')).toHaveAttribute('aria-checked', 'false');
		});

		it('checks a radio item in place of the rest of its group', async () => {
			const context = await setup({ checked: ['ruler', 'medium'] });
			await openView(context);
			await userEvent.keyboard('{ArrowDown}{ArrowDown}');

			await userEvent.keyboard('[Space]');

			await expect.element(context.radio('Small')).toHaveAttribute('aria-checked', 'true');
			await expect.element(context.radio('Medium')).toHaveAttribute('aria-checked', 'false');
			await expect.element(context.checkbox('Ruler')).toHaveAttribute('aria-checked', 'true');
			expect(context.oncheckedchange).toHaveBeenCalledExactlyOnceWith(['ruler', 'small']);
		});

		it('does not report picking the radio item already checked', async () => {
			const context = await setup({ checked: ['medium'] });
			await openView(context);
			await userEvent.keyboard('{End}{ArrowUp}');
			await expect.element(context.radio('Medium')).toHaveFocus();

			await userEvent.keyboard('[Space]');

			await expect.element(context.radio('Medium')).toHaveAttribute('aria-checked', 'true');
			expect(context.oncheckedchange).not.toHaveBeenCalled();
		});

		it('does not check a disabled radio item', async () => {
			const context = await setup({ checked: ['medium'] });
			await openView(context);
			await userEvent.keyboard('{End}');

			await userEvent.keyboard('[Space]');

			await expect.element(context.radio('Large')).toHaveAttribute('aria-checked', 'false');
			expect(context.oncheckedchange).not.toHaveBeenCalled();
		});

		it('checks an item on a click, closing the menu', async () => {
			const context = await setup();
			await context.item('View').click();

			await context.radio('Small').click();

			expect(context.oncheckedchange).toHaveBeenCalledExactlyOnceWith(['small']);
			await expectClosed(context, 'View');
		});

		it('closes a submenu holding radio items back to its item with Escape', async () => {
			const context = await setup({
				items: [
					{
						value: 'format',
						label: 'Format',
						items: [
							{
								value: 'align',
								label: 'Align',
								items: [
									{
										type: 'radio-group',
										items: [
											{ value: 'left', label: 'Left' },
											{ value: 'right', label: 'Right' }
										]
									}
								]
							}
						]
					}
				]
			});
			await focusByTab(context.item('Format'));
			await userEvent.keyboard('{ArrowDown}{ArrowRight}');
			await expect.element(context.radio('Left')).toHaveFocus();

			await userEvent.keyboard('{Escape}');

			await expect.element(context.item('Align')).toHaveFocus();
			await expectClosed(context, 'Align');
			await expectOpen(context, 'Format');
		});

		it('writes the checked values back through bind:checked', async () => {
			let bound: string[] | undefined;
			await render(Menubar, {
				label: 'Editor',
				items: editorMenus,
				get checked() {
					return bound;
				},
				set checked(next) {
					bound = next;
				}
			});

			await page.getByRole('menuitem', { name: 'View' }).click();
			await page.getByRole('menuitemcheckbox', { name: 'Ruler' }).click();

			expect(bound).toEqual(['ruler']);
		});

		it('shows checked values set by the parent without reporting them', async () => {
			const context = await setup();

			await context.rerender({ checked: ['wrap'] });
			await openView(context);

			await expect.element(context.checkbox('Word wrap')).toHaveAttribute('aria-checked', 'true');
			expect(context.oncheckedchange).not.toHaveBeenCalled();
		});

		it('shows a mark only beside checked items', async () => {
			const context = await setup({ checked: ['ruler', 'medium'] });
			await openView(context);

			const mark = (each: ReturnType<Setup['checkbox']>) =>
				getComputedStyle(each.element().querySelector('svg')!).visibility;
			expect(mark(context.checkbox('Ruler'))).toBe('visible');
			expect(mark(context.radio('Medium'))).toBe('visible');
			expect(mark(context.checkbox('Word wrap'))).toBe('hidden');
			expect(mark(context.radio('Small'))).toBe('hidden');
		});
	});

	describe('pointer', () => {
		it('opens and closes a menu by clicking its item', async () => {
			const context = await setup();

			await context.item('File').click();
			await expectOpen(context, 'File');
			await expect.element(context.item('File')).toHaveFocus();

			await context.item('File').click();
			await expectClosed(context, 'File');
		});

		it('opens a menu and focuses its item even when the click does not focus it', async () => {
			const context = await setup();

			// Safari on macOS doesn't focus a button it clicks.
			(context.item('File').element() as HTMLButtonElement).click();

			await expect.element(context.item('File')).toHaveFocus();
			await expectOpen(context, 'File');
			await userEvent.keyboard('{ArrowDown}');
			await expect.element(context.item('New')).toHaveFocus();
		});

		it('picks an item with no menu on a click', async () => {
			const context = await setup();

			await context.item('Help').click();

			expect(context.onselect).toHaveBeenCalledExactlyOnceWith('help');
		});

		it('ignores clicks on a disabled menubar item', async () => {
			const context = await setup();

			await context.item('Window').click({ force: true });

			await expectClosed(context, 'Window');
			expect(context.onselect).not.toHaveBeenCalled();
		});

		it('picks a menu item on a click, closing the menu', async () => {
			const context = await setup();
			await context.item('Edit').click();

			await context.item('Redo').click();

			expect(context.onselect).toHaveBeenCalledExactlyOnceWith('redo');
			await expectClosed(context, 'Edit');
			await expect.element(context.item('Edit')).toHaveFocus();
		});

		it('picks an item even when the click does not focus it', async () => {
			const context = await setup();
			await context.item('Edit').click();

			// Safari on macOS doesn't focus a button it clicks.
			(context.item('Undo').element() as HTMLButtonElement).click();

			expect(context.onselect).toHaveBeenCalledExactlyOnceWith('undo');
		});

		it('ignores clicks on a disabled menu item', async () => {
			const context = await setup();
			await context.item('File').click();

			await context.item('Print').click({ force: true });

			expect(context.onselect).not.toHaveBeenCalled();
			await expectOpen(context, 'File');
		});

		it('switches menus when pointing at another menubar item while one is open', async () => {
			const context = await setup();
			await context.item('File').click();

			await userEvent.hover(context.item('View'));

			await expectOpen(context, 'View');
			await expectClosed(context, 'File');
			await expect.element(context.item('View')).toHaveFocus();
		});

		it('does not open a menu when pointing at a menubar item while none is open', async () => {
			const context = await setup();

			await userEvent.hover(context.item('View'));

			await expectAllClosed(context);
		});

		it('focuses a menu item the pointer rests on, opening its submenu', async () => {
			const context = await setup();
			await context.item('File').click();

			await userEvent.hover(context.item('Open'));
			await expect.element(context.item('Open')).toHaveFocus();

			await userEvent.hover(context.item('Open recent'));
			await expect.element(context.item('Open recent')).toHaveFocus();
			await expectOpen(context, 'Open recent');

			await userEvent.hover(context.item('Todo.txt'));
			await expect.element(context.item('Todo.txt')).toHaveFocus();
			await expectOpen(context, 'Open recent');

			await userEvent.hover(context.item('Quit'));
			await expectClosed(context, 'Open recent');
		});

		it('opens a submenu by clicking its item, focusing its first item', async () => {
			const context = await setup();
			await context.item('File').click();

			// A click with no pointer move before it, as from assistive technology, so hovering
			// doesn't open the submenu first.
			(context.item('Open recent').element() as HTMLButtonElement).click();

			await expectOpen(context, 'Open recent');
			await expect.element(context.item('Notes.txt')).toHaveFocus();
		});

		it('closes every menu when focus leaves for the page', async () => {
			const context = await setup();
			addToBody('<p>Outside</p>');
			await context.item('File').click();
			await userEvent.hover(context.item('Open recent'));
			await expectOpen(context, 'Open recent');

			await page.getByText('Outside').click();

			await expectAllClosed(context);
		});
	});

	describe('resting pointer', () => {
		it('leaves focus alone when a menu opens under a pointer that has not moved', async () => {
			const context = await setup();
			await openFile(context);
			const { x, y, width, height } = rect(context.item('Quit').element());
			await userEvent.keyboard('{Escape}');
			await commands.movePointer([{ x: x + width / 2, y: y + height / 2 }]);

			await userEvent.keyboard('{ArrowDown}');
			await expect.element(context.item('New')).toHaveFocus();
			await userEvent.keyboard('{ArrowDown}');

			await expect.element(context.item('Open')).toHaveFocus();
		});

		it('leaves focus alone when a touch moves across an item', async () => {
			const context = await setup();
			await openFile(context);

			// userEvent moves only a mouse; a finger dragging through a long menu reaches items too.
			context
				.item('Open recent')
				.element()
				.dispatchEvent(
					new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', movementY: 8 })
				);

			await expect.element(context.item('New')).toHaveFocus();
			await expectClosed(context, 'Open recent');
		});

		it('keeps a submenu open when the pointer goes back over the open menu’s item', async () => {
			const context = await setup();
			await context.item('File').click();
			await userEvent.hover(context.item('Open recent'));
			await expectOpen(context, 'Open recent');

			await userEvent.hover(context.item('File'));

			await expect.element(context.item('Open recent')).toHaveFocus();
			await expectOpen(context, 'Open recent');
		});

		it('does not switch menus when a touch moves across another menubar item', async () => {
			const context = await setup();
			await context.item('File').click();

			// userEvent moves only a mouse; a finger dragging along the menubar reaches items too.
			context
				.item('Edit')
				.element()
				.dispatchEvent(
					new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', movementX: 8 })
				);

			await expectOpen(context, 'File');
			await expectClosed(context, 'Edit');
		});

		it('keeps the menu open and focus in it on a click beside its items', async () => {
			const context = await setup();
			await openFile(context);

			await userEvent.click(context.menu('File'), { position: { x: 2, y: 2 } });

			await expectOpen(context, 'File');
			await expect.element(context.item('New')).toHaveFocus();
		});
	});

	describe('surroundings', () => {
		async function setupInDialog() {
			const dialog = addToBody('<dialog aria-label="Document"></dialog>') as HTMLDialogElement;
			dialog.showModal();
			return { dialog, ...(await setup({}, dialog)) };
		}

		it('keeps Escape from closing a dialog around an open menu', async () => {
			const { dialog, ...context } = await setupInDialog();
			await openFile(context);

			await userEvent.keyboard('{Escape}');

			await expectClosed(context, 'File');
			expect(dialog.open).toBe(true);
		});

		it('keeps Escape from closing a dialog around a menu opened by a click', async () => {
			const { dialog, ...context } = await setupInDialog();
			await context.item('File').click();

			await userEvent.keyboard('{Escape}');

			await expectClosed(context, 'File');
			await expect.element(context.item('File')).toHaveFocus();
			expect(dialog.open).toBe(true);
		});

		it('leaves Escape to a dialog around it while no menu is open', async () => {
			const { dialog, ...context } = await setupInDialog();
			await focusByTab(context.item('File'));

			await userEvent.keyboard('{Escape}');

			expect(dialog.open).toBe(false);
		});

		it('opens and closes menus from the keyboard inside a shadow root', async () => {
			const shadow = addToBody('<div></div>').attachShadow({ mode: 'open' });
			const context = await setup({}, shadow.appendChild(document.createElement('div')));
			// The document's active element is the host; the shadow root knows which item has focus.
			const focused = () => shadow.activeElement;
			await context.item('File').click();
			await userEvent.keyboard('{Escape}');

			await userEvent.keyboard('{ArrowDown}');
			await expect.poll(focused).toBe(context.item('New').element());
			await userEvent.keyboard('{Escape}');

			await expect.poll(focused).toBe(context.item('File').element());
			await expectClosed(context, 'File');
		});
	});

	describe('placement', () => {
		it('fits a menu too long for the viewport beside its item, scrolling it', async () => {
			const context = await setup({
				items: [
					{
						value: 'long',
						label: 'Long',
						items: manyOptions(60)
					}
				]
			});
			await focusByTab(context.item('Long'));
			await userEvent.keyboard('{ArrowDown}');

			const menu = rect(context.menu('Long').element());
			expect(menu.top).toBeGreaterThanOrEqual(rect(context.item('Long').element()).bottom);
			expect(menu.bottom).toBeLessThanOrEqual(window.innerHeight);
			await userEvent.keyboard('{End}');
			await expect.element(context.item('Option 59')).toBeInViewport();
		});

		async function openLong(style?: string) {
			const context = await setup({
				items: [{ value: 'long', label: 'Long', items: manyOptions(60) }],
				style
			});
			await focusByTab(context.item('Long'));
			await userEvent.keyboard('{ArrowDown}');
			return context.menu('Long').element();
		}

		it('caps a menu at --ui-listbox-max-block-size', async () => {
			overrideToken('--ui-listbox-max-block-size', '5rem');

			expect((await openLong()).getBoundingClientRect().height).toBeCloseTo(80, 0);
		});

		it('caps a menu at --menubar-max-block-size', async () => {
			const menu = await openLong('--menubar-max-block-size: 5rem');

			expect(menu.getBoundingClientRect().height).toBeCloseTo(80, 0);
		});

		it('opens a menu below its item, and a submenu beside its own', async () => {
			const context = await setup();
			await openFile(context);
			await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowRight}');

			const file = rect(context.item('File').element());
			const fileMenu = rect(context.menu('File').element());
			expect(fileMenu.top).toBeGreaterThanOrEqual(file.bottom);
			expect(fileMenu.left).toBeCloseTo(file.left, 0);
			const recent = rect(context.item('Open recent').element());
			const recentMenu = rect(context.menu('Open recent').element());
			expect(recentMenu.left).toBeGreaterThanOrEqual(recent.right);
		});

		it('opens a submenu to the left in right-to-left text, its arrow pointing there', async () => {
			rightToLeftPage();
			const context = await setup();
			await openFile(context);
			await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowLeft}');
			await expect.element(context.item('Notes.txt')).toHaveFocus();

			const recent = rect(context.item('Open recent').element());
			expect(rect(context.menu('Open recent').element()).right).toBeLessThanOrEqual(recent.left);
			const arrow = context.item('Open recent').element().querySelector('svg:last-child')!;
			expect(rect(arrow).right).toBeLessThan(
				rect(context.item('Open recent').element().querySelector('.label')!).left
			);
			expect(getComputedStyle(arrow).scale).toBe('-1 1');
		});

		it('points a submenu’s arrow toward the end in left-to-right text', async () => {
			const context = await setup();
			await openFile(context);

			const arrow = context.item('Open recent').element().querySelector('svg:last-child')!;
			expect(getComputedStyle(arrow).scale).toBe('none');
		});
	});

	describe('right to left', () => {
		it.each([
			['ArrowLeft', 'Edit'],
			['ArrowRight', 'Help']
		])('%s moves along the menubar toward %s', async (key, to) => {
			rightToLeftPage();
			const context = await setup();
			await focusByTab(context.item('File'));

			await userEvent.keyboard(`{${key}}`);

			await expect.element(context.item(to)).toHaveFocus();
		});

		it('follows the direction of a right-to-left subtree', async () => {
			const context = await setup({}, rightToLeftSubtree());
			await openFile(context);

			await userEvent.keyboard('{ArrowLeft}');

			await expect.element(context.item('Edit')).toHaveFocus();
			await expectOpen(context, 'Edit');
		});

		// Firefox misplaces a top-layer popup whose direction differs from the page's:
		// https://bugzilla.mozilla.org/show_bug.cgi?id=2019601
		it.skipIf(server.browser === 'firefox')(
			'opens menus beside their items in a right-to-left subtree',
			async () => {
				const context = await setup({}, rightToLeftSubtree());
				await openFile(context);
				await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowLeft}');
				await expect.element(context.item('Notes.txt')).toHaveFocus();

				const file = rect(context.item('File').element());
				const fileMenu = rect(context.menu('File').element());
				expect(fileMenu.top).toBeGreaterThanOrEqual(file.bottom);
				expect(fileMenu.right).toBeCloseTo(file.right, 0);
				const recent = rect(context.item('Open recent').element());
				const recentMenu = rect(context.menu('Open recent').element());
				expect(recentMenu.right).toBeLessThanOrEqual(recent.left);
				expect(recentMenu.right).toBeGreaterThan(recent.left - 10);
			}
		);

		it('follows a dir given to the menubar inside its menus too', async () => {
			const context = await setup({ dir: 'rtl' });
			await openFile(context);

			await userEvent.keyboard('{ArrowLeft}');

			await expect.element(context.item('Edit')).toHaveFocus();
			await expectOpen(context, 'Edit');
		});

		it('swaps the arrows that open and close submenus', async () => {
			rightToLeftPage();
			const context = await setup();
			await openFile(context);
			await userEvent.keyboard('{ArrowDown}{ArrowDown}');

			await userEvent.keyboard('{ArrowLeft}');
			await expect.element(context.item('Notes.txt')).toHaveFocus();

			await userEvent.keyboard('{ArrowRight}');
			await expect.element(context.item('Open recent')).toHaveFocus();
			await expectClosed(context, 'Open recent');

			await userEvent.keyboard('{ArrowRight}');
			await expect.element(context.item('Help')).toHaveFocus();
		});

		it('lays the menubar out from the right', async () => {
			rightToLeftPage();
			const { item } = await setup();

			expect(rect(item('File').element()).left).toBeGreaterThan(rect(item('Edit').element()).left);
		});
	});

	describe('look', () => {
		it('highlights the focused menu item with the accent', async () => {
			const context = await setup();
			await openFile(context);
			overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');

			const background = (name: string) =>
				getComputedStyle(context.item(name).element()).backgroundColor;
			expect(background('New')).toContain('oklch(0.5 0.2 140');
			expect(background('Open')).toBe('rgba(0, 0, 0, 0)');
		});

		it('highlights the item whose menu is open', async () => {
			const context = await setup();
			overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
			await context.item('File').click();

			const background = (name: string) =>
				getComputedStyle(context.item(name).element()).backgroundColor;
			expect(background('File')).toContain('oklch(0.5 0.2 140');
			expect(background('Edit')).toBe('rgba(0, 0, 0, 0)');
		});

		it('marks the focused menu item and the open menu’s item in forced colors mode', async () => {
			await forceColors();
			const context = await setup();
			await openFile(context);

			const highlight = systemColors('Highlight', 'HighlightText');
			for (const name of ['File', 'New']) {
				const style = getComputedStyle(context.item(name).element());
				expect([style.backgroundColor, style.color]).toEqual(highlight);
			}
			expect(getComputedStyle(context.item('Open').element()).backgroundColor).not.toBe(
				highlight[0]
			);
		});

		it('draws a focus ring in the accent color on a focused menubar item', async () => {
			const context = await setup();
			overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
			await focusByTab(context.item('File'));

			const style = getComputedStyle(context.item('File').element());
			expect(style.outlineStyle).toBe('solid');
			expect(style.outlineColor).toBe('oklch(0.5 0.2 140)');
		});

		it('draws the separator as a border in the border color', async () => {
			const context = await setup();
			overrideToken('--ui-color-border', 'oklch(60% 0.1 30)');
			await openFile(context);

			const style = getComputedStyle(context.menu('File').getByRole('separator').element());
			expect(style.borderTopStyle).toBe('solid');
			expect(style.borderTopColor).toBe('oklch(0.6 0.1 30)');
		});

		it('dims disabled items', async () => {
			const context = await setup();
			await openFile(context);

			for (const name of ['Window', 'Print']) {
				const style = getComputedStyle(context.item(name).element());
				expect(style.opacity).toBe('0.5');
				expect(style.cursor).toBe('not-allowed');
			}
		});

		it('paints menus with the background and shadow tokens', async () => {
			const context = await setup();
			overrideToken('--ui-color-bg', 'oklch(95% 0.02 250)');
			await openFile(context);

			const style = getComputedStyle(context.menu('File').element());
			expect(style.backgroundColor).toBe('oklch(0.95 0.02 250)');
			expect(style.boxShadow).not.toBe('none');
		});

		it('takes the surrounding font', async () => {
			const wrapper = fontWrapper();
			const context = await setup({}, wrapper);
			await openFile(context);

			expect(fontOf(context.item('File').element())).toEqual(fontOf(wrapper));
			expect(fontOf(context.item('New').element())).toEqual(fontOf(wrapper));
		});

		it('styles itself with the design tokens, which consumers can override', async () => {
			const { item } = await setup();
			const padding = () => getComputedStyle(item('File').element()).paddingLeft;
			expect(padding()).toBe('12px');

			overrideToken('--ui-space-3', '20px');

			expect(padding()).toBe('20px');
		});
	});

	it('renders items through the item snippet', async () => {
		const context = await setup({ item: strongLabel });
		await openView(context);

		for (const each of [context.item('File'), context.checkbox('Ruler'), context.radio('Small')]) {
			expect(getComputedStyle(each.element().querySelector('strong')!).fontWeight).toBe('700');
		}
		await expect.element(context.checkbox('Ruler')).toHaveAccessibleName('Ruler');
	});
});

describe('Menubar attributes', () => {
	const root = (menubar: Setup['menubar']) => menubar.element().closest('.menubar')!;

	it('takes its name from a visible label through aria-labelledby', async () => {
		addToBody('<h2 id="editor-heading">Document</h2>');
		await setup({ label: undefined, 'aria-labelledby': 'editor-heading' });

		const menubar = page.getByRole('menubar');
		await expect.element(menubar).toHaveAccessibleName('Document');
		await expect.element(menubar).not.toHaveAttribute('aria-label');
	});

	it('merges a consumer class with its own and puts it and style on the root', async () => {
		const { menubar } = await setup({ class: ['wide', { hidden: false }], style: 'width: 30rem' });

		expect([...root(menubar).classList]).toEqual(expect.arrayContaining(['menubar', 'wide']));
		expect(root(menubar).classList).not.toContain('hidden');
		expect(getComputedStyle(root(menubar)).width).toBe('480px');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.muted { color: oklch(40% 0.1 100) }</style>');
		const { menubar } = await setup({ class: 'muted' });

		expect(getComputedStyle(root(menubar)).color).toBe('oklch(0.4 0.1 100)');
	});

	it('passes other attributes to the menubar', async () => {
		const { menubar } = await setup({ id: 'editor-menubar', 'data-testid': 'editor' });

		await expect.element(menubar).toHaveAttribute('id', 'editor-menubar');
		await expect.element(menubar).toHaveAttribute('data-testid', 'editor');
	});

	it('binds ref to the menubar', async () => {
		let ref: HTMLDivElement | null | undefined;
		await render(Menubar, {
			label: 'Editor',
			items: editorMenus,
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('menubar', { name: 'Editor' }).element());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<MenubarProps>[] = [
			// @ts-expect-error `role` is owned.
			{ role: 'toolbar' },
			// @ts-expect-error `aria-label` is owned.
			{ 'aria-label': 'Other' }
		];
		await setup(Object.assign({}, ...owned) as Partial<MenubarProps>);

		await expect.element(page.getByRole('menubar', { name: 'Editor' })).toBeInTheDocument();
	});

	it('runs a consumer onkeydown before its own', async () => {
		const onkeydown = vi.fn();
		const context = await setup({ onkeydown });
		await focusByTab(context.item('File'));

		await userEvent.keyboard('{End}{Enter}');

		expect(onkeydown).toHaveBeenCalledWith(expect.objectContaining({ key: 'Enter' }));
		expect(onkeydown.mock.invocationCallOrder.at(-1)).toBeLessThan(
			context.onselect.mock.invocationCallOrder[0]
		);
	});

	it('skips its own keys when a consumer onkeydown prevents the default', async () => {
		const onkeydown = vi.fn((event: Event) => {
			event.preventDefault();
		});
		const context = await setup({ onkeydown });
		await focusByTab(context.item('File'));

		await userEvent.keyboard('{ArrowRight}{ArrowDown}');

		await expect.element(context.item('File')).toHaveFocus();
		await expectAllClosed(context);
	});

	it('passes through handlers it does not use', async () => {
		const onfocusin = vi.fn();
		const context = await setup({ onfocusin });

		await focusByTab(context.item('File'));

		expect(onfocusin).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
	});

	it('does not submit its form when an item is picked', async () => {
		const { form, onsubmit } = formOnPage();
		const context = await setup({}, form);
		await focusByTab(context.item('File'));

		await userEvent.keyboard('{ArrowDown}{Enter}');

		expect(context.onselect).toHaveBeenCalledExactlyOnceWith('new');
		expect(onsubmit).not.toHaveBeenCalled();
	});
});
