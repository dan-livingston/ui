import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { MenuButton, type MenuButtonProps } from '#lib';
import MenuButtonFixture from '../fixtures/MenuButtonFixture.svelte';
import {
	expectAccentFocusRing,
	expectAccentHighlight,
	overrideAccent
} from '../fixtures/accent.js';
import { addToBody, betweenButtons, shadowTarget } from '../fixtures/add-to-body.js';
import { consumerHandler } from '../fixtures/consumer-handler.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { fileActions } from '../fixtures/file-actions.js';
import { focusByTab, loseWindowFocus } from '../fixtures/focus.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import { formOnPage } from '../fixtures/form.js';
import { keyDefaultAllowed } from '../fixtures/key-default.js';
import { manyOptions } from '../fixtures/many-options.js';
import { capRect, labelText, labelTextRect, rect } from '../fixtures/rect.js';
import { expectTextSizedIcon } from '../fixtures/svg.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { textSnippet } from '../fixtures/text-snippet.js';
import { overrideToken } from '../fixtures/tokens.js';

type FixtureProps = ComponentProps<typeof MenuButtonFixture>;

async function setup(props: Partial<FixtureProps> = {}, target?: HTMLElement) {
	const onselect = vi.fn();
	const oncheckedchange = vi.fn();
	const result = await render(MenuButtonFixture, {
		target,
		props: { onselect, oncheckedchange, ...props }
	});
	const button = page.getByRole('button', { name: 'Actions' });
	// Items in a closed menu are hidden, and tests check their state there too.
	const includeHidden = true;
	const item = (name: string) => page.getByRole('menuitem', { name, exact: true, includeHidden });
	const checkbox = (name: string) => page.getByRole('menuitemcheckbox', { name, includeHidden });
	const radio = (name: string) => page.getByRole('menuitemradio', { name, includeHidden });
	const menu = (name = 'Actions') => page.getByRole('menu', { name, exact: true, includeHidden });
	const root = () => button.element().closest<HTMLDivElement>('.menu-button')!;
	return { ...result, button, item, checkbox, radio, menu, root, onselect, oncheckedchange };
}

type Setup = Awaited<ReturnType<typeof setup>>;

/** Tabs to the button and opens the menu with Enter, focusing its first item. */
async function openByKeyboard(context: Setup) {
	await focusByTab(context.button);
	await userEvent.keyboard('{Enter}');
	await expect.element(context.item('Open')).toHaveFocus();
}

async function expectClosed(context: Setup) {
	await expect.element(context.menu()).not.toBeVisible();
	await expect.element(context.button).toHaveAttribute('aria-expanded', 'false');
}

describe('MenuButton', () => {
	describe('structure', () => {
		it('renders a button that does not submit, marked as opening the menu it controls', async () => {
			const context = await setup();

			expect(context.button.element().tagName).toBe('BUTTON');
			await expect.element(context.button).toHaveAttribute('type', 'button');
			await expect.element(context.button).toHaveAttribute('aria-haspopup', 'menu');
			await expect.element(context.button).toHaveAttribute('aria-expanded', 'false');
			await expect
				.element(context.button)
				.toHaveAttribute('aria-controls', context.menu().element().id);
			await expect.element(context.menu()).not.toBeVisible();
		});

		it('names the menu after the button', async () => {
			const context = await setup();

			await expect
				.element(context.menu())
				.toHaveAttribute('aria-labelledby', context.button.element().id);
		});

		it('names the menu after an icon-only button’s aria-label', async () => {
			await setup({ iconOnly: true, 'aria-label': 'More actions' });

			const button = page.getByRole('button', { name: 'More actions' });
			await expect.element(button).toBeVisible();
			await expect
				.element(page.getByRole('menu', { name: 'More actions', includeHidden: true }))
				.toBeInTheDocument();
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

	describe('opening', () => {
		it('opens below the button on a click, focusing its first item', async () => {
			const context = await setup();

			await context.button.click();

			await expect.element(context.menu()).toBeVisible();
			await expect.element(context.button).toHaveAttribute('aria-expanded', 'true');
			await expect.element(context.item('Open')).toHaveFocus();
			const button = rect(context.button.element());
			const menu = rect(context.menu().element());
			expect(menu.left).toBeCloseTo(button.left, 0);
			expect(menu.top).toBeGreaterThanOrEqual(button.bottom);
		});

		it('opens on a click that does not focus the button', async () => {
			const context = await setup();

			// Safari on macOS doesn't focus a button it clicks.
			(context.button.element() as HTMLButtonElement).click();

			await expect.element(context.item('Open')).toHaveFocus();
		});

		it.each(['{Enter}', '[Space]', '{ArrowDown}'])(
			'%s opens the menu at its first item',
			async (key) => {
				const context = await setup();
				await focusByTab(context.button);

				await userEvent.keyboard(key);

				await expect.element(context.menu()).toBeVisible();
				await expect.element(context.item('Open')).toHaveFocus();
			}
		);

		it('Up Arrow opens the menu at its last item', async () => {
			const context = await setup();
			await focusByTab(context.button);

			await userEvent.keyboard('{ArrowUp}');

			await expect.element(context.item('Delete')).toHaveFocus();
		});

		it('keeps the menu open after Space lets go', async () => {
			const context = await setup();
			await focusByTab(context.button);

			await userEvent.keyboard('[Space]');

			expect(context.onselect).not.toHaveBeenCalled();
			await expect.element(context.menu()).toBeVisible();
			await expect.element(context.item('Open')).toHaveFocus();
		});

		it.each(['{ArrowDown}', '{ArrowUp}'])('keeps the page from scrolling on %s', async (key) => {
			const context = await setup();
			await focusByTab(context.button);
			const allowed = keyDefaultAllowed();

			await userEvent.keyboard(key);

			expect(allowed()).toBe(false);
		});

		it('leaves an arrow held with Alt to the browser', async () => {
			const context = await setup();
			await focusByTab(context.button);
			const allowed = keyDefaultAllowed();

			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');

			expect(allowed()).toBe(true);
			await expectClosed(context);
		});

		it('closes on a second click, keeping focus on the button', async () => {
			const context = await setup();
			await context.button.click();
			await expect.element(context.item('Open')).toHaveFocus();

			await context.button.click();

			await expectClosed(context);
			await expect.element(context.button).toHaveFocus();
		});

		it('closes on a click that does not focus the button', async () => {
			const context = await setup();
			await context.button.click();
			await expect.element(context.item('Open')).toHaveFocus();
			const button = context.button.element() as HTMLButtonElement;
			const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true });

			// Safari on macOS doesn't focus a button it presses: the press must keep focus in the menu,
			// or it would move to the body and close the menu, and the click would open it again.
			button.dispatchEvent(press);
			button.click();

			expect(press.defaultPrevented).toBe(true);
			await expectClosed(context);
			await expect.element(context.button).toHaveFocus();
		});

		it('lets a press on the closed button focus it', async () => {
			const context = await setup();
			const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true });

			// A dispatched press has no default action of its own, so its flag shows what a real one does.
			context.button.element().dispatchEvent(press);

			expect(press.defaultPrevented).toBe(false);
		});

		it('closes with Escape, returning focus to the button', async () => {
			const context = await setup();
			await openByKeyboard(context);

			await userEvent.keyboard('{Escape}');

			await expectClosed(context);
			await expect.element(context.button).toHaveFocus();
		});

		it('closes when focus leaves for the page', async () => {
			const context = await setup({}, betweenButtons());
			await context.button.click();

			await page.getByRole('button', { name: 'Before' }).click();

			await expectClosed(context);
			await expect.element(page.getByRole('button', { name: 'Before' })).toHaveFocus();
		});

		it('stays open when the window loses focus', async () => {
			const context = await setup();
			await context.button.click();

			await loseWindowFocus();

			await expect.element(context.menu()).toBeVisible();
			await expect.element(context.button).toHaveAttribute('aria-expanded', 'true');
		});

		it('closes on a click on a blank spot of the page, which takes no focus', async () => {
			const context = await setup();
			addToBody('<p>Outside</p>');
			await context.button.click();

			await page.getByText('Outside').click();

			await expectClosed(context);
		});

		it('keeps Escape from closing a dialog around the open menu', async () => {
			const dialog = addToBody('<dialog aria-label="Files"></dialog>') as HTMLDialogElement;
			dialog.showModal();
			const context = await setup({}, dialog);
			await context.button.click();

			await userEvent.keyboard('{Escape}');

			await expectClosed(context);
			expect(dialog.open).toBe(true);
		});

		it('does not open while disabled, and leaves the tab order', async () => {
			const context = await setup({ disabled: true }, betweenButtons());

			await expect.element(context.button).toBeDisabled();
			await context.button.click({ force: true });
			await expectClosed(context);

			await page.getByRole('button', { name: 'Before' }).click();
			await userEvent.tab();
			await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
		});

		it('works inside a shadow root', async () => {
			const { shadow, target } = shadowTarget();
			const context = await setup({}, target);
			const focused = () => shadow.activeElement;

			await context.button.click();
			await expect.poll(focused).toBe(context.item('Open').element());
			await userEvent.keyboard('{Escape}');

			await expect.poll(focused).toBe(context.button.element());
		});
	});

	describe('menu keyboard', () => {
		it.each([
			['{ArrowDown}', 'Open with'],
			['{ArrowUp}', 'Delete'],
			['{End}', 'Delete'],
			['{End}{ArrowDown}', 'Open'],
			['{ArrowDown}{Home}', 'Open']
		])('%s moves to %s, wrapping and reaching disabled items', async (keys, to) => {
			const context = await setup();
			await openByKeyboard(context);

			await userEvent.keyboard(keys);

			await expect.element(context.item(to)).toHaveFocus();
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

		it.each(['{Enter}', '[Space]'])('%s picks an item, closing the menu', async (key) => {
			const context = await setup();
			await openByKeyboard(context);

			await userEvent.keyboard(`{ArrowDown}{ArrowDown}${key}`);

			expect(context.onselect).toHaveBeenCalledExactlyOnceWith('rename');
			await expectClosed(context);
			await expect.element(context.button).toHaveFocus();
		});

		it.each(['{Enter}', '[Space]'])('%s does nothing on a disabled item', async (key) => {
			const context = await setup();
			await openByKeyboard(context);
			await userEvent.keyboard('{End}');

			await userEvent.keyboard(key);

			expect(context.onselect).not.toHaveBeenCalled();
			await expect.element(context.item('Delete')).toHaveFocus();
		});

		it('leaves with Tab from the menu, closing it', async () => {
			const context = await setup({}, betweenButtons());
			await context.button.click();

			await userEvent.tab();

			await expectClosed(context);
			await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
		});

		it('leaves with Shift+Tab from the menu, closing it', async () => {
			const context = await setup({}, betweenButtons());
			await context.button.click();

			await userEvent.tab({ shift: true });

			await expectClosed(context);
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
			await expectClosed(context);
			await expect.element(context.menu('Open with')).not.toBeVisible();
			await expect.element(context.button).toHaveFocus();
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
			await expectClosed(context);
			await expect.element(context.button).toHaveFocus();
		});

		it('checks a radio item with Space in place of the rest of its group, keeping the menu open', async () => {
			const context = await setup({ checked: ['red'] });
			await openByKeyboard(context);
			await userEvent.keyboard('b');
			await expect.element(context.radio('Blue')).toHaveFocus();

			await userEvent.keyboard('[Space]');

			expect(context.oncheckedchange).toHaveBeenCalledExactlyOnceWith(['blue']);
			await expect.element(context.radio('Blue')).toHaveAttribute('aria-checked', 'true');
			await expect.element(context.radio('Red')).toHaveAttribute('aria-checked', 'false');
			await expect.element(context.menu()).toBeVisible();
			await expect.element(context.radio('Blue')).toHaveFocus();
		});

		it('checks a radio item in place of the rest of its group on a click', async () => {
			const context = await setup({ checked: ['pinned', 'red'] });
			await context.button.click();

			await context.radio('Blue').click();

			expect(context.oncheckedchange).toHaveBeenCalledExactlyOnceWith(['pinned', 'blue']);
			await expectClosed(context);
		});

		it('does not report picking the radio item already checked', async () => {
			const context = await setup({ checked: ['red'] });
			await context.button.click();

			await context.radio('Red').click();

			expect(context.oncheckedchange).not.toHaveBeenCalled();
		});

		it('does not check a disabled radio item', async () => {
			const context = await setup();
			await context.button.click();

			await context.radio('Green').click({ force: true });

			expect(context.oncheckedchange).not.toHaveBeenCalled();
			await expect.element(context.radio('Green')).toHaveAttribute('aria-checked', 'false');
		});

		it('writes the checked values back through bind:checked', async () => {
			let bound: string[] | undefined;
			await render(MenuButtonFixture, {
				get checked() {
					return bound;
				},
				set checked(next) {
					bound = next;
				}
			});
			await page.getByRole('button', { name: 'Actions' }).click();

			await page.getByRole('menuitemcheckbox', { name: 'Pinned' }).click();

			expect(bound).toEqual(['pinned']);
		});

		it('shows checked values set by the parent without reporting them', async () => {
			const context = await setup();

			await context.rerender({ checked: ['pinned'] });
			await context.button.click();

			await expect.element(context.checkbox('Pinned')).toHaveAttribute('aria-checked', 'true');
			expect(context.oncheckedchange).not.toHaveBeenCalled();
		});

		it('shows a mark only beside checked items', async () => {
			const context = await setup({ checked: ['pinned', 'blue'] });
			await context.button.click();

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
			await context.button.click();

			await context.item('Rename').click();

			expect(context.onselect).toHaveBeenCalledExactlyOnceWith('rename');
			await expectClosed(context);
			await expect.element(context.button).toHaveFocus();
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
			await context.button.click();

			await context.item('Delete').click({ force: true });

			expect(context.onselect).not.toHaveBeenCalled();
			await expect.element(context.menu()).toBeVisible();
		});

		it('focuses an item the pointer rests on, opening its submenu', async () => {
			const context = await setup();
			await context.button.click();

			await userEvent.hover(context.item('Open with'));
			await expect.element(context.item('Open with')).toHaveFocus();
			await expect.element(context.menu('Open with')).toBeVisible();

			await userEvent.hover(context.item('Image viewer'));
			await expect.element(context.item('Image viewer')).toHaveFocus();

			await userEvent.hover(context.item('Rename'));
			await expect.element(context.menu('Open with')).not.toBeVisible();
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
		it('stretches the button across a root the consumer sizes, the menu at least as wide', async () => {
			const context = await setup({ style: 'inline-size: 30rem' });
			await context.button.click();

			expect(rect(context.button.element()).width).toBeCloseTo(480, 0);
			expect(rect(context.menu().element()).width).toBeCloseTo(480, 0);
		});

		it('opens toward the start from a button at the viewport’s end', async () => {
			const context = await setup({
				style: 'display: block; inline-size: max-content; margin-inline-start: auto'
			});
			await context.button.click();

			const button = rect(context.button.element());
			expect(rect(context.menu().element()).right).toBeCloseTo(button.right, 0);
		});

		it('opens above a button near the viewport’s bottom', async () => {
			const context = await setup({ style: 'margin-block-start: calc(100vh - 3rem)' });
			await context.button.click();

			const button = rect(context.button.element());
			expect(rect(context.menu().element()).bottom).toBeLessThanOrEqual(button.top);
		});

		it('opens from the button’s right edge, with submenus to the left and the arrows swapped, in right-to-left text', async () => {
			rightToLeftPage();
			const context = await setup();
			await openByKeyboard(context);
			expect(rect(context.menu().element()).right).toBeCloseTo(
				rect(context.button.element()).right,
				0
			);
			await userEvent.keyboard('{ArrowDown}');

			await userEvent.keyboard('{ArrowLeft}');
			await expect.element(context.item('Text editor')).toHaveFocus();
			const item = rect(context.item('Open with').element());
			expect(rect(context.menu('Open with').element()).right).toBeLessThanOrEqual(item.left);

			await userEvent.keyboard('{ArrowRight}');
			await expect.element(context.item('Open with')).toHaveFocus();
			await expect.element(context.menu('Open with')).not.toBeVisible();
		});

		it('puts the chevron after the label, mirrored in right-to-left text', async () => {
			const context = await setup();
			const label = () => labelTextRect(context.button.element());
			const chevron = () => rect(context.button.element().querySelector('svg')!);
			expect(chevron().left).toBeGreaterThanOrEqual(label().right);

			rightToLeftPage();

			await expect.poll(() => chevron().right).toBeLessThanOrEqual(label().left);
		});

		it.each([
			['its own font', undefined],
			['a surrounding font', fontWrapper]
		])(
			"in %s, centres the chevron on the label's cap height, as tall and stroked like the label",
			async (_, wrapper) => {
				const context = await setup({}, wrapper?.());
				const cap = capRect(labelText(context.button.element()));
				const chevron = context.button.element().querySelector('svg')!;

				expectTextSizedIcon(chevron, cap);
			}
		);

		async function openLong(style?: string) {
			const context = await setup({ items: manyOptions(60), style });
			await context.button.click();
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

			expect(rect(await openLong()).height).toBeCloseTo(80, 0);
		});

		it('caps the menu at --menu-button-max-block-size', async () => {
			const menu = await openLong('--menu-button-max-block-size: 5rem');

			expect(rect(menu).height).toBeCloseTo(80, 0);
		});
	});

	describe('look', () => {
		it('highlights the focused item with the accent', async () => {
			const context = await setup();
			await openByKeyboard(context);
			overrideAccent();

			expectAccentHighlight(context.item('Open').element(), context.item('Rename').element());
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

		it('draws a focus ring in the accent color on the focused button', async () => {
			const context = await setup();
			overrideAccent();
			await focusByTab(context.button);

			expectAccentFocusRing(context.button.element());
		});

		it('draws the button with the border and background tokens', async () => {
			overrideToken('--ui-color-border', 'oklch(60% 0.1 30)');
			overrideToken('--ui-color-bg', 'oklch(95% 0.02 250)');
			const context = await setup();

			const style = getComputedStyle(context.button.element());
			expect(style.borderTopColor).toBe('oklch(0.6 0.1 30)');
			expect(style.backgroundColor).toBe('oklch(0.95 0.02 250)');
		});

		it('dims the disabled button', async () => {
			const context = await setup({ disabled: true });

			const style = getComputedStyle(context.button.element());
			expect(style.opacity).toBe('0.5');
			expect(style.cursor).toBe('not-allowed');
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

		it('takes the surrounding font in its button and menu', async () => {
			const wrapper = fontWrapper();
			const context = await setup({}, wrapper);
			await context.button.click();

			expect(fontOf(context.button.element())).toEqual(fontOf(wrapper));
			expect(fontOf(context.item('Open').element())).toEqual(fontOf(wrapper));
		});
	});

	it('renders items through the item snippet', async () => {
		const context = await setup({ boldItems: true });
		await context.button.click();

		for (const each of [context.item('Open'), context.checkbox('Pinned'), context.radio('Red')]) {
			expect(getComputedStyle(each.element().querySelector('strong')!).fontWeight).toBe('700');
		}
		await expect.element(context.checkbox('Pinned')).toHaveAccessibleName('Pinned');
	});
});

describe('MenuButton attributes', () => {
	it('merges a consumer class with its own and puts it and style on the root', async () => {
		const context = await setup({ class: ['wide', { hidden: false }], style: 'width: 30rem' });

		const root = context.root();
		expect([...root.classList]).toEqual(expect.arrayContaining(['menu-button', 'wide']));
		expect(root.classList).not.toContain('hidden');
		expect(getComputedStyle(root).width).toBe('480px');
		expect(context.button.element().getAttribute('style')).not.toContain('width');
	});

	it('passes other attributes to the button', async () => {
		const context = await setup({ title: 'File actions', 'aria-describedby': 'hint' });

		await expect.element(context.button).toHaveAttribute('title', 'File actions');
		await expect.element(context.button).toHaveAttribute('aria-describedby', 'hint');
	});

	it('uses a consumer id on the button, naming the menu through it', async () => {
		const context = await setup({ id: 'actions' });

		await expect.element(context.button).toHaveAttribute('id', 'actions');
		await expect.element(context.menu()).toHaveAttribute('aria-labelledby', 'actions');
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<MenuButtonProps>[] = [
			// @ts-expect-error `type` is owned.
			{ type: 'submit' },
			// @ts-expect-error `aria-haspopup` is owned.
			{ 'aria-haspopup': 'false' },
			// @ts-expect-error `aria-expanded` is owned.
			{ 'aria-expanded': true },
			// @ts-expect-error `aria-controls` is owned.
			{ 'aria-controls': 'elsewhere' },
			// @ts-expect-error `aria-pressed` is owned.
			{ 'aria-pressed': true },
			// @ts-expect-error `aria-disabled` is owned.
			{ 'aria-disabled': true }
		];
		const context = await setup(Object.assign({}, ...owned) as Partial<MenuButtonProps>);

		await expect.element(context.button).toHaveAttribute('type', 'button');
		await expect.element(context.button).toHaveAttribute('aria-haspopup', 'menu');
		await expect.element(context.button).toHaveAttribute('aria-expanded', 'false');
		await expect
			.element(context.button)
			.toHaveAttribute('aria-controls', context.menu().element().id);
		await expect.element(context.button).not.toHaveAttribute('aria-pressed');
		await expect.element(context.button).not.toHaveAttribute('aria-disabled');
		await expect.element(context.button).toBeEnabled();
	});

	it('binds ref to the button', async () => {
		let ref: HTMLButtonElement | null | undefined;
		await render(MenuButton, {
			items: fileActions,
			children: textSnippet('Actions'),
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('button', { name: 'Actions' }).element());
	});

	it('runs a consumer onclick before its own', async () => {
		// The handler runs only once the menu has rendered, by when `context` is set.
		const { handler, openWhenCalled } = consumerHandler(() => context.menu().element());
		const context = await setup({ onclick: handler });

		await context.button.click();

		expect(handler).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent));
		expect(openWhenCalled).toEqual([false]);
		await expect.element(context.item('Open')).toHaveFocus();
	});

	it('runs a consumer onkeydown before its own', async () => {
		// The handler runs only once the menu has rendered, by when `context` is set.
		const { handler, openWhenCalled } = consumerHandler(() => context.menu().element());
		const context = await setup({ onkeydown: handler });
		await focusByTab(context.button);

		await userEvent.keyboard('{ArrowDown}');

		expect(handler).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ key: 'ArrowDown' }));
		expect(openWhenCalled).toEqual([false]);
		await expect.element(context.item('Open')).toHaveFocus();
	});

	it('stays closed when a consumer onclick prevents the default', async () => {
		const onclick = vi.fn((event: Event) => {
			event.preventDefault();
		});
		const context = await setup({ onclick });

		await context.button.click();

		expect(onclick).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent));
		await expectClosed(context);
	});

	it('stays closed when a consumer onkeydown prevents the default', async () => {
		const onkeydown = vi.fn((event: Event) => {
			event.preventDefault();
		});
		const context = await setup({ onkeydown });
		await focusByTab(context.button);

		await userEvent.keyboard('{ArrowDown}');

		expect(onkeydown).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({ key: 'ArrowDown' })
		);
		await expectClosed(context);
	});

	it('passes through handlers it does not use', async () => {
		const onfocus = vi.fn();
		const context = await setup({ onfocus });

		await focusByTab(context.button);

		expect(onfocus).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
	});

	it('does not submit its form when the button or an item is clicked', async () => {
		const { form, onsubmit } = formOnPage();
		const context = await setup({}, form);

		await context.button.click();
		await context.item('Open').click();

		expect(context.onselect).toHaveBeenCalledExactlyOnceWith('open');
		expect(onsubmit).not.toHaveBeenCalled();
	});
});

// Firefox misplaces a top-layer popup whose direction differs from the page's:
// https://bugzilla.mozilla.org/show_bug.cgi?id=2019601
it.skipIf(server.browser === 'firefox')(
	'opens from the button’s right edge when only the button’s subtree is right to left',
	async () => {
		const wrapper = addToBody('<div dir="rtl"></div>') as HTMLElement;
		const context = await setup({}, wrapper);

		await context.button.click();

		expect(rect(context.menu().element()).right).toBeCloseTo(
			rect(context.button.element()).right,
			0
		);
	}
);
