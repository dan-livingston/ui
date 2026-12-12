import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { ContextMenu } from '#lib';
import ContextMenuFixture from '../fixtures/ContextMenuFixture.svelte';
import { addToBody, betweenButtons, shadowTarget } from '../fixtures/add-to-body.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { fileActions } from '../fixtures/file-actions.js';
import { focusByTab } from '../fixtures/focus.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import { formOnPage } from '../fixtures/form.js';
import { defaultsPrevented, keyDefaultAllowed } from '../fixtures/key-default.js';
import { manyOptions } from '../fixtures/many-options.js';
import { rect } from '../fixtures/rect.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { textSnippet } from '../fixtures/text-snippet.js';
import { overrideToken } from '../fixtures/tokens.js';

type FixtureProps = ComponentProps<typeof ContextMenuFixture>;

async function setup(props: Partial<FixtureProps> = {}, target?: HTMLElement) {
	const onselect = vi.fn();
	const oncheckedchange = vi.fn();
	const result = await render(ContextMenuFixture, {
		target,
		props: { label: 'File actions', onselect, oncheckedchange, ...props }
	});
	const area = page.getByText('photo.jpg');
	// Items in a closed menu are hidden, and tests check their state there too.
	const includeHidden = true;
	const item = (name: string) => page.getByRole('menuitem', { name, exact: true, includeHidden });
	const checkbox = (name: string) => page.getByRole('menuitemcheckbox', { name, includeHidden });
	const radio = (name: string) => page.getByRole('menuitemradio', { name, includeHidden });
	const menu = (name = 'File actions') =>
		page.getByRole('menu', { name, exact: true, includeHidden });
	const areaElement = () => area.element().closest<HTMLDivElement>('.context-menu')!;
	const areaLocator = () => page.elementLocator(areaElement());
	return {
		...result,
		area,
		areaElement,
		areaLocator,
		item,
		checkbox,
		radio,
		menu,
		onselect,
		oncheckedchange
	};
}

type Setup = Awaited<ReturnType<typeof setup>>;

/** Right-clicks the area `x` and `y` pixels in from its top-left corner. */
async function rightClick({ areaElement }: Setup, x = 20, y = 20) {
	await userEvent.click(areaElement(), { button: 'right', position: { x, y } });
}

/** Tabs to the area and opens the menu with Shift+F10, focusing its first item. */
async function openByKeyboard(context: Setup) {
	await focusByTab(context.areaLocator());
	await userEvent.keyboard('{Shift>}{F10}{/Shift}');
	await expect.element(context.item('Open')).toHaveFocus();
}

/**
 * Asserts `actual` is within two pixels of `expected`: a pointer lands on whole pixels, and engines
 * round the point and the menu's edge each their own way.
 */
function expectNear(actual: number, expected: number) {
	expect(Math.abs(actual - expected)).toBeLessThanOrEqual(2);
}

async function expectMenuClosed(context: Setup) {
	await expect.element(context.menu()).not.toBeVisible();
}

describe('ContextMenu', () => {
	describe('opening', () => {
		it('opens the menu at the pointer on a right-click, focusing its first item', async () => {
			const context = await setup();
			await expectMenuClosed(context);

			await rightClick(context, 30, 40);

			await expect.element(context.menu()).toBeVisible();
			await expect.element(context.item('Open')).toHaveFocus();
			const area = rect(context.areaElement());
			const menu = rect(context.menu().element());
			expectNear(menu.left, area.left + 30);
			expect(menu.top).toBeGreaterThanOrEqual(area.top + 40);
			expect(menu.top).toBeLessThan(area.top + 40 + 8);
		});

		it('keeps the browser’s own menu from showing', async () => {
			const context = await setup();
			const prevented = defaultsPrevented('contextmenu');

			await rightClick(context);

			expect(prevented()).toEqual([true]);
		});

		it.each([
			['Shift+F10', '{Shift>}{F10}{/Shift}'],
			['the Menu key', '{ContextMenu}']
		])('opens with %s below the focused area’s start corner', async (_, keys) => {
			const context = await setup();
			await focusByTab(context.areaLocator());

			await userEvent.keyboard(keys);

			await expect.element(context.item('Open')).toHaveFocus();
			const area = rect(context.areaElement());
			const menu = rect(context.menu().element());
			expect(menu.left).toBeCloseTo(area.left, 0);
			expect(menu.top).toBeGreaterThanOrEqual(area.bottom);
		});

		it('closes with Escape, returning focus to the area', async () => {
			const context = await setup();
			await openByKeyboard(context);

			await userEvent.keyboard('{Escape}');

			await expectMenuClosed(context);
			await expect.element(context.areaElement()).toHaveFocus();
		});

		it('opens from the keyboard below the start corner of the element inside the area', async () => {
			const context = await setup({ withButton: true, style: 'block-size: 12rem' });
			const button = page.getByRole('button', { name: 'Details' });
			await button.click();

			await userEvent.keyboard('{Shift>}{F10}{/Shift}');

			await expect.element(context.item('Open')).toHaveFocus();
			const from = rect(button.element());
			const menu = rect(context.menu().element());
			expectNear(menu.left, from.left);
			expect(menu.top).toBeGreaterThanOrEqual(from.bottom);
			expect(menu.top).toBeLessThan(rect(context.areaElement()).bottom);
		});

		it('returns focus to the area when it opened while focus was outside it', async () => {
			const context = await setup({}, betweenButtons());
			await focusByTab(page.getByRole('button', { name: 'Before' }));
			const { left, top } = rect(context.area.element());

			// Assistive technology can ask for the menu on the content it reads, without moving focus.
			context.area.element().dispatchEvent(
				new MouseEvent('contextmenu', {
					bubbles: true,
					cancelable: true,
					clientX: left + 4,
					clientY: top + 4
				})
			);
			await expect.element(context.item('Open')).toHaveFocus();
			await userEvent.keyboard('{Escape}');

			await expect.element(context.areaElement()).toHaveFocus();
		});

		it('returns focus to the element inside the area it opened from', async () => {
			const context = await setup({ withButton: true });
			await page.getByRole('button', { name: 'Details' }).click();

			await userEvent.keyboard('{Shift>}{F10}{/Shift}');
			await expect.element(context.item('Open')).toHaveFocus();
			await userEvent.keyboard('{Escape}');

			await expect.element(page.getByRole('button', { name: 'Details' })).toHaveFocus();
		});

		it('picks an item with Enter, closing the menu', async () => {
			const context = await setup();
			await openByKeyboard(context);

			await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');

			expect(context.onselect).toHaveBeenCalledExactlyOnceWith('rename');
			await expectMenuClosed(context);
			await expect.element(context.areaElement()).toHaveFocus();
		});

		it('closes when focus leaves for the page', async () => {
			const context = await setup({}, betweenButtons());
			await rightClick(context);

			await page.getByRole('button', { name: 'Before' }).click();

			await expectMenuClosed(context);
			await expect.element(page.getByRole('button', { name: 'Before' })).toHaveFocus();
		});

		it('closes on a click on a blank spot of the page, which takes no focus', async () => {
			const context = await setup();
			addToBody('<p>Outside</p>');
			await rightClick(context);

			await page.getByText('Outside').click();

			await expectMenuClosed(context);
		});

		it('opens at the pointer inside a transformed, scrolled container', async () => {
			const container = addToBody(
				'<div style="transform: translateZ(0); block-size: 6rem; overflow: auto; padding-block-start: 3rem"></div>'
			) as HTMLElement;
			const context = await setup({}, container);
			container.scrollTop = 20;

			await rightClick(context, 30, 40);

			const area = rect(context.areaElement());
			const menu = rect(context.menu().element());
			expectNear(menu.left, area.left + 30);
			expect(menu.top).toBeGreaterThanOrEqual(area.top + 40);
			expect(menu.top).toBeLessThan(area.top + 40 + 8);
		});

		it('ignores Shift+F10 inside the open menu', async () => {
			const context = await setup();
			await openByKeyboard(context);
			const { left, top } = rect(context.menu().element());

			await userEvent.keyboard('{Shift>}{F10}{/Shift}');

			await expect.element(context.item('Open')).toHaveFocus();
			expect(rect(context.menu().element())).toMatchObject({ left, top });
			await userEvent.keyboard('{Escape}');
			await expect.element(context.areaElement()).toHaveFocus();
		});

		it('works inside a shadow root', async () => {
			const { shadow, target } = shadowTarget();
			const context = await setup({}, target);
			const focused = () => shadow.activeElement;

			await rightClick(context);
			await expect.poll(focused).toBe(context.item('Open').element());
			await userEvent.keyboard('{Escape}');

			await expect.poll(focused).toBe(context.areaElement());
		});
	});

	describe('structure', () => {
		it('renders the area in the tab order, its menu closed', async () => {
			const context = await setup();

			await expect.element(context.areaElement()).toHaveAttribute('tabindex', '0');
			await expect.element(context.menu()).toBeInTheDocument();
			await expectMenuClosed(context);
		});

		it('takes the area out of the tab order with tabindex', async () => {
			const context = await setup({ tabindex: -1 });

			await expect.element(context.areaElement()).toHaveAttribute('tabindex', '-1');
		});

		it('marks an item with a submenu, which it names and controls', async () => {
			const context = await setup();

			const opener = context.item('Open with');
			await expect.element(opener).toHaveAttribute('aria-haspopup', 'menu');
			await expect.element(opener).toHaveAttribute('aria-expanded', 'false');
			const submenu = context.menu('Open with').element();
			await expect.element(opener).toHaveAttribute('aria-controls', submenu.id);
			expect(submenu.parentElement).toBe(opener.element().parentElement);
			expect(submenu.parentElement!.getAttribute('role')).toBe('none');
			await expect.element(context.item('Open')).not.toHaveAttribute('aria-haspopup');
		});

		it('renders checkbox items and a named group of radio items, checked by checked', async () => {
			const context = await setup({ checked: ['pinned', 'blue'] });

			await expect.element(context.checkbox('Pinned')).toHaveAttribute('aria-checked', 'true');
			await expect.element(context.radio('Blue')).toHaveAttribute('aria-checked', 'true');
			await expect.element(context.radio('Red')).toHaveAttribute('aria-checked', 'false');
			const group = page.getByRole('group', { name: 'Color', includeHidden: true });
			expect(group.element().contains(context.radio('Red').element())).toBe(true);
			expect(page.getByRole('separator', { includeHidden: true }).elements()).toHaveLength(2);
		});

		it('marks disabled items without disabling them', async () => {
			const context = await setup();

			for (const each of [context.item('Share'), context.item('Delete'), context.radio('Green')]) {
				await expect.element(each).toHaveAttribute('aria-disabled', 'true');
				await expect.element(each).not.toHaveAttribute('disabled');
			}
		});

		it('renders items as buttons that do not submit', async () => {
			const context = await setup();

			for (const each of [context.item('Open'), context.checkbox('Pinned'), context.radio('Red')]) {
				expect(each.element().tagName).toBe('BUTTON');
				await expect.element(each).toHaveAttribute('type', 'button');
			}
		});
	});

	describe('more ways to open', () => {
		it('opens at the focused element when assistive technology asks with no point', async () => {
			const context = await setup();
			await focusByTab(context.areaLocator());

			// Assistive technology can fire a context menu event of its own, carrying no point.
			context
				.areaElement()
				.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));

			await expect.element(context.item('Open')).toHaveFocus();
			const area = rect(context.areaElement());
			const menu = rect(context.menu().element());
			expectNear(menu.left, area.left);
			expect(menu.top).toBeGreaterThanOrEqual(area.bottom);
		});

		it('moves the open menu to a right-click elsewhere in the area', async () => {
			const context = await setup();
			await rightClick(context, 10, 60);

			await rightClick(context, 200, 10);

			await expect.element(context.menu()).toBeVisible();
			await expect.element(context.item('Open')).toHaveFocus();
			expectNear(rect(context.menu().element()).left, rect(context.areaElement()).left + 200);
		});

		it('ignores a right-click inside the open menu, keeping the browser’s menu away', async () => {
			const context = await setup();
			await rightClick(context, 10, 10);
			const { left } = rect(context.menu().element());
			const prevented = defaultsPrevented('contextmenu');

			await userEvent.click(context.item('Rename'), { button: 'right' });

			expect(prevented()).toEqual([true]);
			await expect.element(context.menu()).toBeVisible();
			expect(rect(context.menu().element()).left).toBe(left);
		});

		it('closes a submenu when it opens again', async () => {
			const context = await setup();
			await rightClick(context, 10, 10);
			await userEvent.hover(context.item('Open with'));
			await expect.element(context.menu('Open with')).toBeVisible();

			await rightClick(context, 10, 10);

			await expect.element(context.menu('Open with')).not.toBeVisible();
			await expect.element(context.item('Open')).toHaveFocus();
		});

		it('leaves Shift+F10 held with Control to the browser', async () => {
			const context = await setup();
			await focusByTab(context.areaLocator());
			const allowed = keyDefaultAllowed();

			await userEvent.keyboard('{Control>}{Shift>}{F10}{/Shift}{/Control}');

			expect(allowed()).toBe(true);
			await expectMenuClosed(context);
		});

		it('leaves Escape to a dialog around it while the menu is closed', async () => {
			const dialog = addToBody('<dialog aria-label="Files"></dialog>') as HTMLDialogElement;
			dialog.showModal();
			const context = await setup({}, dialog);
			await focusByTab(context.areaLocator());

			await userEvent.keyboard('{Escape}');

			expect(dialog.open).toBe(false);
		});

		it('keeps Escape from closing a dialog around the open menu', async () => {
			const dialog = addToBody('<dialog aria-label="Files"></dialog>') as HTMLDialogElement;
			dialog.showModal();
			const context = await setup({}, dialog);
			await rightClick(context);

			await userEvent.keyboard('{Escape}');

			await expectMenuClosed(context);
			expect(dialog.open).toBe(true);
		});
	});

	describe('menu keyboard', () => {
		it.each([
			['{ArrowDown}', 'Open with'],
			['{ArrowUp}', 'Delete'],
			['{End}', 'Delete'],
			['{ArrowDown}{Home}', 'Open']
		])('%s moves to %s, wrapping and reaching disabled items', async (keys, to) => {
			const context = await setup();
			await openByKeyboard(context);

			await userEvent.keyboard(keys);

			await expect.element(context.item(to)).toHaveFocus();
		});

		it('moves through checkbox and radio items alike', async () => {
			const context = await setup();
			await openByKeyboard(context);

			await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
			await expect.element(context.checkbox('Pinned')).toHaveFocus();
			await userEvent.keyboard('{ArrowDown}');
			await expect.element(context.radio('Red')).toHaveFocus();
		});

		it('moves to the next item starting with a typed character', async () => {
			const context = await setup();
			await openByKeyboard(context);

			await userEvent.keyboard('o');
			await expect.element(context.item('Open with')).toHaveFocus();
			await userEvent.keyboard('d');
			await expect.element(context.item('Delete')).toHaveFocus();
		});

		it.each(['{ArrowLeft}', '{ArrowRight}'])(
			'%s on an item with no submenu keeps the menu open and focus put',
			async (key) => {
				const context = await setup();
				await openByKeyboard(context);

				await userEvent.keyboard(key);

				await expect.element(context.item('Open')).toHaveFocus();
				await expect.element(context.menu()).toBeVisible();
			}
		);

		it('keeps the page from scrolling on the arrows', async () => {
			const context = await setup();
			await openByKeyboard(context);
			const allowed = keyDefaultAllowed();

			await userEvent.keyboard('{ArrowDown}');

			expect(allowed()).toBe(false);
		});

		it.each(['{Enter}', '[Space]'])('%s does nothing on a disabled item', async (key) => {
			const context = await setup();
			await openByKeyboard(context);
			await userEvent.keyboard('{End}');

			await userEvent.keyboard(key);

			expect(context.onselect).not.toHaveBeenCalled();
			await expect.element(context.item('Delete')).toHaveFocus();
		});

		it('picks an item with Space, closing the menu', async () => {
			const context = await setup();
			await openByKeyboard(context);

			await userEvent.keyboard('[Space]');

			expect(context.onselect).toHaveBeenCalledExactlyOnceWith('open');
			await expectMenuClosed(context);
		});

		it('leaves with Tab from the menu, closing it', async () => {
			const context = await setup({}, betweenButtons());
			await rightClick(context);

			await userEvent.tab();

			await expectMenuClosed(context);
			await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
		});

		it('leaves with Shift+Tab from the menu, closing it', async () => {
			const context = await setup({}, betweenButtons());
			await rightClick(context);

			await userEvent.tab({ shift: true });

			await expectMenuClosed(context);
			await expect.element(page.getByRole('button', { name: 'Before' })).toHaveFocus();
		});
	});

	describe('submenus', () => {
		it.each(['{ArrowRight}', '{Enter}', '[Space]'])(
			'%s opens a submenu at its first item',
			async (key) => {
				const context = await setup();
				await openByKeyboard(context);
				await userEvent.keyboard('{ArrowDown}');

				await userEvent.keyboard(key);

				await expect.element(context.item('Open with')).toHaveAttribute('aria-expanded', 'true');
				await expect.element(context.item('Text editor')).toHaveFocus();
			}
		);

		it.each(['{Escape}', '{ArrowLeft}'])(
			'%s closes a submenu, returning to its item',
			async (key) => {
				const context = await setup();
				await openByKeyboard(context);
				await userEvent.keyboard('{ArrowDown}{ArrowRight}');

				await userEvent.keyboard(key);

				await expect.element(context.item('Open with')).toHaveFocus();
				await expect.element(context.menu('Open with')).not.toBeVisible();
				await expect.element(context.menu()).toBeVisible();
			}
		);

		it('does not open a disabled item’s submenu', async () => {
			const context = await setup();
			await openByKeyboard(context);
			await userEvent.keyboard('{End}{ArrowUp}');
			await expect.element(context.item('Share')).toHaveFocus();

			await userEvent.keyboard('{ArrowRight}{Enter}');
			await userEvent.hover(context.item('Share'));

			await expect.element(context.menu('Share')).not.toBeVisible();
		});

		it('picks an item in a submenu, closing every menu', async () => {
			const context = await setup();
			await openByKeyboard(context);

			await userEvent.keyboard('{ArrowDown}{ArrowRight}{ArrowDown}{Enter}');

			expect(context.onselect).toHaveBeenCalledExactlyOnceWith('viewer');
			await expectMenuClosed(context);
			await expect.element(context.menu('Open with')).not.toBeVisible();
			await expect.element(context.areaElement()).toHaveFocus();
		});

		it('opens a submenu beside its item', async () => {
			const context = await setup();
			await openByKeyboard(context);
			await userEvent.keyboard('{ArrowDown}{ArrowRight}');

			const item = rect(context.item('Open with').element());
			expect(rect(context.menu('Open with').element()).left).toBeGreaterThanOrEqual(item.right);
		});
	});

	describe('checkbox and radio items', () => {
		it('turns a checkbox item on with Space, keeping the menu open', async () => {
			const context = await setup();
			await openByKeyboard(context);
			await userEvent.keyboard('p');

			await userEvent.keyboard('[Space]');

			expect(context.oncheckedchange).toHaveBeenCalledExactlyOnceWith(['pinned']);
			await expect.element(context.checkbox('Pinned')).toHaveAttribute('aria-checked', 'true');
			await expect.element(context.checkbox('Pinned')).toHaveFocus();
		});

		it('turns a checkbox item off with Enter, closing the menu', async () => {
			const context = await setup({ checked: ['pinned'] });
			await openByKeyboard(context);
			await userEvent.keyboard('p');

			await userEvent.keyboard('{Enter}');

			expect(context.oncheckedchange).toHaveBeenCalledExactlyOnceWith([]);
			await expectMenuClosed(context);
		});

		it('checks a radio item in place of the rest of its group on a click', async () => {
			const context = await setup({ checked: ['pinned', 'red'] });
			await rightClick(context);

			await context.radio('Blue').click();

			expect(context.oncheckedchange).toHaveBeenCalledExactlyOnceWith(['pinned', 'blue']);
			await expectMenuClosed(context);
		});

		it('does not report picking the radio item already checked', async () => {
			const context = await setup({ checked: ['red'] });
			await rightClick(context);

			await context.radio('Red').click();

			expect(context.oncheckedchange).not.toHaveBeenCalled();
		});

		it('does not check a disabled radio item', async () => {
			const context = await setup();
			await rightClick(context);

			await context.radio('Green').click({ force: true });

			expect(context.oncheckedchange).not.toHaveBeenCalled();
			await expect.element(context.radio('Green')).toHaveAttribute('aria-checked', 'false');
		});

		it('writes the checked values back through bind:checked', async () => {
			let bound: string[] | undefined;
			await render(ContextMenuFixture, {
				label: 'File actions',
				get checked() {
					return bound;
				},
				set checked(next) {
					bound = next;
				}
			});
			await userEvent.click(page.getByText('photo.jpg'), { button: 'right' });

			await page.getByRole('menuitemcheckbox', { name: 'Pinned' }).click();

			expect(bound).toEqual(['pinned']);
		});

		it('shows checked values set by the parent without reporting them', async () => {
			const context = await setup();

			await context.rerender({ checked: ['pinned'] });
			await rightClick(context);

			await expect.element(context.checkbox('Pinned')).toHaveAttribute('aria-checked', 'true');
			expect(context.oncheckedchange).not.toHaveBeenCalled();
		});

		it('shows a mark only beside checked items', async () => {
			const context = await setup({ checked: ['pinned', 'blue'] });
			await rightClick(context);

			const mark = (each: ReturnType<Setup['checkbox']>) =>
				getComputedStyle(each.element().querySelector('svg')!).visibility;
			expect(mark(context.checkbox('Pinned'))).toBe('visible');
			expect(mark(context.radio('Blue'))).toBe('visible');
			expect(mark(context.radio('Red'))).toBe('hidden');
		});
	});

	describe('pointer', () => {
		it('picks an item on a click, closing the menu', async () => {
			const context = await setup();
			await rightClick(context);

			await context.item('Rename').click();

			expect(context.onselect).toHaveBeenCalledExactlyOnceWith('rename');
			await expectMenuClosed(context);
			await expect.element(context.areaElement()).toHaveFocus();
		});

		it('picks an item even when the click does not focus it', async () => {
			const context = await setup();
			await openByKeyboard(context);

			// Safari on macOS doesn't focus a button it clicks.
			(context.item('Rename').element() as HTMLButtonElement).click();

			expect(context.onselect).toHaveBeenCalledExactlyOnceWith('rename');
		});

		it('ignores clicks on a disabled item', async () => {
			const context = await setup();
			await rightClick(context);

			await context.item('Delete').click({ force: true });

			expect(context.onselect).not.toHaveBeenCalled();
			await expect.element(context.menu()).toBeVisible();
		});

		it('focuses an item the pointer rests on, opening its submenu', async () => {
			const context = await setup();
			await rightClick(context);

			await userEvent.hover(context.item('Open with'));
			await expect.element(context.item('Open with')).toHaveFocus();
			await expect.element(context.menu('Open with')).toBeVisible();

			await userEvent.hover(context.item('Image viewer'));
			await expect.element(context.item('Image viewer')).toHaveFocus();

			await userEvent.hover(context.item('Rename'));
			await expect.element(context.menu('Open with')).not.toBeVisible();
		});

		it('leaves focus alone when a touch moves across an item', async () => {
			const context = await setup();
			await openByKeyboard(context);

			// userEvent moves only a mouse; a finger dragging through a long menu reaches items too.
			context
				.item('Rename')
				.element()
				.dispatchEvent(
					new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', movementY: 8 })
				);

			await expect.element(context.item('Open')).toHaveFocus();
		});

		it('keeps the menu open and focus in it on a click beside its items', async () => {
			const context = await setup();
			await openByKeyboard(context);

			await userEvent.click(context.menu(), { position: { x: 2, y: 2 } });

			await expect.element(context.menu()).toBeVisible();
			await expect.element(context.item('Open')).toHaveFocus();
		});
	});

	describe('placement', () => {
		it('opens toward the start from a point near the viewport’s end', async () => {
			const context = await setup({
				style: 'block-size: 8rem; inline-size: 6rem; margin-inline-start: auto'
			});
			const area = rect(context.areaElement());

			await rightClick(context, area.width - 4, 10);

			expectNear(rect(context.menu().element()).right, area.right - 4);
		});

		it('opens above a point near the viewport’s bottom', async () => {
			const context = await setup({ style: 'block-size: 100vh' });
			const area = rect(context.areaElement());

			await rightClick(context, 10, window.innerHeight - area.top - 10);

			expect(rect(context.menu().element()).bottom).toBeLessThanOrEqual(window.innerHeight - 10);
		});

		it('opens toward the left from the point in right-to-left text', async () => {
			rightToLeftPage();
			const context = await setup();
			const area = rect(context.areaElement());

			await rightClick(context, area.width - 30, 10);

			expectNear(rect(context.menu().element()).right, area.right - 30);
		});

		it('opens from the focused area’s right corner in right-to-left text', async () => {
			rightToLeftPage();
			const context = await setup({ style: 'block-size: 4rem; inline-size: 20rem' });

			await openByKeyboard(context);

			expectNear(rect(context.menu().element()).right, rect(context.areaElement()).right);
		});

		it('opens submenus to the left and swaps the arrows in right-to-left text', async () => {
			rightToLeftPage();
			const context = await setup();
			await openByKeyboard(context);
			await userEvent.keyboard('{ArrowDown}');

			await userEvent.keyboard('{ArrowLeft}');
			await expect.element(context.item('Text editor')).toHaveFocus();
			const item = rect(context.item('Open with').element());
			expect(rect(context.menu('Open with').element()).right).toBeLessThanOrEqual(item.left);
			const arrow = context.item('Open with').element().querySelector('svg:last-child')!;
			expect(getComputedStyle(arrow).scale).toBe('-1 1');

			await userEvent.keyboard('{ArrowRight}');
			await expect.element(context.item('Open with')).toHaveFocus();
			await expect.element(context.menu('Open with')).not.toBeVisible();
		});

		// Firefox misplaces a top-layer popup whose direction differs from the page's:
		// https://bugzilla.mozilla.org/show_bug.cgi?id=2019601
		it.skipIf(server.browser === 'firefox')(
			'opens toward the left from the point when only the area is right to left',
			async () => {
				const context = await setup({ dir: 'rtl' });
				const area = rect(context.areaElement());

				await rightClick(context, area.width - 30, 10);

				expectNear(rect(context.menu().element()).right, area.right - 30);
			}
		);

		it.skipIf(server.browser === 'firefox')(
			'opens from the area’s right corner when only the area is right to left',
			async () => {
				const context = await setup({ dir: 'rtl', style: 'block-size: 4rem; inline-size: 20rem' });

				await openByKeyboard(context);

				expectNear(rect(context.menu().element()).right, rect(context.areaElement()).right);
			}
		);

		it('follows a dir given to the area', async () => {
			const context = await setup({ dir: 'rtl' });
			await openByKeyboard(context);
			await userEvent.keyboard('{ArrowDown}');

			await userEvent.keyboard('{ArrowLeft}');

			await expect.element(context.item('Text editor')).toHaveFocus();
		});

		async function openLong(style?: string) {
			const context = await setup({ items: manyOptions(60), style });
			await focusByTab(context.areaLocator());
			await userEvent.keyboard('{Shift>}{F10}{/Shift}');
			await expect.element(page.getByRole('menuitem', { name: 'Option 0' })).toHaveFocus();
			return context.menu().element();
		}

		it('fits a long menu in the viewport, scrolling it', async () => {
			const menu = await openLong();

			expect(rect(menu).bottom).toBeLessThanOrEqual(window.innerHeight);
			await userEvent.keyboard('{End}');
			await expect.element(page.getByRole('menuitem', { name: 'Option 59' })).toBeInViewport();
		});

		it('caps the menu at --ui-listbox-max-block-size', async () => {
			overrideToken('--ui-listbox-max-block-size', '5rem');

			expect(rect(await openLong('block-size: 2rem')).height).toBeCloseTo(80, 0);
		});

		it('caps the menu at --context-menu-max-block-size', async () => {
			const menu = await openLong('block-size: 2rem; --context-menu-max-block-size: 5rem');

			expect(rect(menu).height).toBeCloseTo(80, 0);
		});
	});

	describe('look', () => {
		it('highlights the focused item with the accent', async () => {
			const context = await setup();
			await openByKeyboard(context);
			overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');

			const background = (name: string) =>
				getComputedStyle(context.item(name).element()).backgroundColor;
			expect(background('Open')).toContain('oklch(0.5 0.2 140');
			expect(background('Rename')).toBe('rgba(0, 0, 0, 0)');
		});

		it('marks the focused item in forced colors mode', async () => {
			await forceColors();
			const context = await setup();
			await openByKeyboard(context);

			const highlight = systemColors('Highlight', 'HighlightText');
			const style = getComputedStyle(context.item('Open').element());
			expect([style.backgroundColor, style.color]).toEqual(highlight);
			expect(getComputedStyle(context.item('Rename').element()).backgroundColor).not.toBe(
				highlight[0]
			);
		});

		it('draws a focus ring in the accent color on the focused area', async () => {
			const context = await setup();
			overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
			await focusByTab(context.areaLocator());

			const style = getComputedStyle(context.areaElement());
			expect(style.outlineStyle).toBe('solid');
			expect(style.outlineColor).toBe('oklch(0.5 0.2 140)');
		});

		it('draws separators as a border in the border color', async () => {
			const context = await setup();
			overrideToken('--ui-color-border', 'oklch(60% 0.1 30)');
			await openByKeyboard(context);

			const style = getComputedStyle(context.menu().getByRole('separator').first().element());
			expect(style.borderTopStyle).toBe('solid');
			expect(style.borderTopColor).toBe('oklch(0.6 0.1 30)');
		});

		it('draws separators in the text color in forced colors mode', async () => {
			await forceColors();
			const context = await setup();
			await openByKeyboard(context);

			const separator = context.menu().getByRole('separator').first().element();
			expect(getComputedStyle(separator).borderTopColor).toBe(systemColors('CanvasText')[0]);
		});

		it('makes the menu at least --ui-menu-min-inline-size wide', async () => {
			overrideToken('--ui-menu-min-inline-size', '20rem');
			const context = await setup();
			await openByKeyboard(context);

			expect(rect(context.menu().element()).width).toBeCloseTo(320, 0);
		});

		it('dims disabled items', async () => {
			const context = await setup();
			await openByKeyboard(context);

			const style = getComputedStyle(context.item('Delete').element());
			expect(style.opacity).toBe('0.5');
			expect(style.cursor).toBe('not-allowed');
		});

		it('paints the menu with the background and shadow tokens', async () => {
			const context = await setup();
			overrideToken('--ui-color-bg', 'oklch(95% 0.02 250)');
			await openByKeyboard(context);

			const style = getComputedStyle(context.menu().element());
			expect(style.backgroundColor).toBe('oklch(0.95 0.02 250)');
			expect(style.boxShadow).not.toBe('none');
		});

		it('takes the surrounding font in its menu', async () => {
			const wrapper = fontWrapper();
			const context = await setup({}, wrapper);
			await rightClick(context);

			expect(fontOf(context.item('Open').element())).toEqual(fontOf(wrapper));
		});
	});

	it('renders items through the item snippet', async () => {
		const context = await setup({ boldItems: true });
		await rightClick(context);

		for (const each of [context.item('Open'), context.checkbox('Pinned'), context.radio('Red')]) {
			expect(getComputedStyle(each.element().querySelector('strong')!).fontWeight).toBe('700');
		}
		await expect.element(context.checkbox('Pinned')).toHaveAccessibleName('Pinned');
	});
});

describe('ContextMenu attributes', () => {
	it('merges a consumer class with its own and puts it and style on the area', async () => {
		const context = await setup({ class: ['wide', { hidden: false }], style: 'width: 30rem' });

		const area = context.areaElement();
		expect([...area.classList]).toEqual(expect.arrayContaining(['context-menu', 'wide']));
		expect(area.classList).not.toContain('hidden');
		expect(getComputedStyle(area).width).toBe('480px');
	});

	it('passes other attributes to the area', async () => {
		const context = await setup({ id: 'photo', role: 'region', 'aria-label': 'Photo' });

		expect(page.getByRole('region', { name: 'Photo' }).element()).toBe(context.areaElement());
		await expect.element(context.areaElement()).toHaveAttribute('id', 'photo');
	});

	it('binds ref to the area', async () => {
		let ref: HTMLDivElement | null | undefined;
		await render(ContextMenu, {
			label: 'File actions',
			items: fileActions,
			children: textSnippet('photo.jpg'),
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByText('photo.jpg').element().closest('.context-menu'));
	});

	/** A consumer handler that records whether the menu was open when it ran. */
	function consumerHandler(context: () => Setup) {
		const openWhenCalled: boolean[] = [];
		const handler = vi.fn((event: Event) => {
			openWhenCalled.push(context().menu().element().matches(':popover-open'));
			return event;
		});
		return { handler, openWhenCalled };
	}

	it('runs a consumer oncontextmenu before its own', async () => {
		// The handler runs only once the menu has rendered, by when `context` is set.
		const { handler, openWhenCalled } = consumerHandler(() => context);
		const context = await setup({ oncontextmenu: handler });

		await rightClick(context);

		expect(handler).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent));
		expect(openWhenCalled).toEqual([false]);
		await expect.element(context.item('Open')).toHaveFocus();
	});

	it('runs a consumer onkeydown before its own', async () => {
		// The handler runs only once the menu has rendered, by when `context` is set.
		const { handler, openWhenCalled } = consumerHandler(() => context);
		const context = await setup({ onkeydown: handler });
		await focusByTab(context.areaLocator());

		await userEvent.keyboard('{Shift>}{F10}{/Shift}');

		expect(handler).toHaveBeenCalledWith(expect.objectContaining({ key: 'F10', shiftKey: true }));
		const f10 = handler.mock.calls.findIndex(([event]) => (event as KeyboardEvent).key === 'F10');
		expect(openWhenCalled[f10]).toBe(false);
		await expect.element(context.item('Open')).toHaveFocus();
	});

	it('stays closed when a consumer oncontextmenu prevents the default', async () => {
		const oncontextmenu = vi.fn((event: Event) => {
			event.preventDefault();
		});
		const context = await setup({ oncontextmenu });

		await rightClick(context);

		expect(oncontextmenu).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent));
		await expectMenuClosed(context);
	});

	it('stays closed when a consumer onkeydown prevents the default', async () => {
		const onkeydown = vi.fn((event: Event) => {
			event.preventDefault();
		});
		const context = await setup({ onkeydown });
		await focusByTab(context.areaLocator());

		await userEvent.keyboard('{Shift>}{F10}{/Shift}');

		expect(onkeydown).toHaveBeenCalledWith(expect.objectContaining({ key: 'F10', shiftKey: true }));
		await expectMenuClosed(context);
	});

	it('runs a consumer onfocusout as well as its own', async () => {
		const onfocusout = vi.fn();
		const context = await setup({ onfocusout }, betweenButtons());
		await rightClick(context);
		const before = page.getByRole('button', { name: 'Before' });

		await before.click();

		expect(onfocusout).toHaveBeenCalledWith(
			expect.objectContaining({ relatedTarget: before.element() })
		);
		await expectMenuClosed(context);
	});

	it('passes through handlers it does not use', async () => {
		const onfocusin = vi.fn();
		const context = await setup({ onfocusin });

		await focusByTab(context.areaLocator());

		expect(onfocusin).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
	});

	it('does not submit its form when an item is picked', async () => {
		const { form, onsubmit } = formOnPage();
		const context = await setup({}, form);
		await openByKeyboard(context);

		await userEvent.keyboard('{Enter}');

		expect(context.onselect).toHaveBeenCalledExactlyOnceWith('open');
		expect(onsubmit).not.toHaveBeenCalled();
	});
});
