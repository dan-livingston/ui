import { createRawSnippet, type ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Command, type CommandItem, type CommandProps } from '#lib';
import CommandFixture from '../fixtures/CommandFixture.svelte';
import { expectAccentHighlight, overrideAccent } from '../fixtures/accent.js';
import { addToBody } from '../fixtures/add-to-body.js';
import {
	hoverClippedOption,
	hoverOption,
	scrollUnderPointerSettled
} from '../fixtures/option-pointer.js';
import { commands, startsWith } from '../fixtures/commands.js';
import { pressWhileComposing } from '../fixtures/composition.js';
import { textsOf } from '../fixtures/element-texts.js';
import { expectFieldFocusRing, expectFieldFrame, expectFieldLayout } from '../fixtures/field.js';
import { formOnPage, inputOf } from '../fixtures/form.js';
import { manyOptions } from '../fixtures/many-options.js';
import { expectScrolledIntoView } from '../fixtures/rect.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { expectOptionLook, overrideToken } from '../fixtures/tokens.js';

async function setup(props: Partial<ComponentProps<typeof Command>> = {}) {
	const onselect = vi.fn();
	const result = await render(Command, { label: 'Command', items: commands, onselect, ...props });
	const input = page.getByRole('combobox', { name: 'Command' });
	return { ...result, input, onselect };
}

const optionNames = () => textsOf(page.getByRole('option').elements());

const option = (name: string) => page.getByRole('option', { name, exact: true });

/** The item `onselect` was called with, found by value in `commands`. */
const command = (value: string) =>
	commands
		.flatMap((entry) => (entry.type === 'group' ? entry.items : [entry]))
		.find((item) => item.value === value);

async function expectActive(name: string) {
	const active = option(name);
	await expect.element(active).toHaveAttribute('aria-selected', 'true');
	await expect
		.element(page.getByRole('combobox'))
		.toHaveAttribute('aria-activedescendant', active.element().id);
	expect(
		page.getByRole('listbox').element().querySelectorAll('[aria-selected="true"]')
	).toHaveLength(1);
}

describe('Command', () => {
	it('lays out and frames its control as every field does, whatever a consumer passes', async () => {
		// A consumer's attribute can't take the frame away.
		const { input } = await setup({ 'data-ui-field-input': null });

		expectFieldLayout(input.element().closest('.command')!);
		expectFieldFrame(input.element());
	});

	it('draws the focus ring every field does for keyboard focus', async () => {
		const { input } = await setup();

		await expectFieldFocusRing(input);
	});

	it('pads, rounds and fades its items as every listbox does', async () => {
		await setup();

		expectOptionLook(option('Copy').element(), option('Cut').element());
	});

	it('lists every item below the input, the first one active', async () => {
		const { input } = await setup();

		await expect
			.poll(optionNames)
			.toEqual(['New file', 'Open file', 'Copy', 'Cut', 'Paste', 'Zoom in', 'Zoom out']);
		await expect.element(input).toHaveAttribute('aria-expanded', 'true');
		await expect.element(page.getByRole('listbox', { name: 'Command' })).toBeVisible();
		await expectActive('New file');
	});

	it('exposes the list as the listbox of an autocompleting input', async () => {
		const { input } = await setup();

		const listbox = page.getByRole('listbox', { name: 'Command' });
		await expect.element(input).toHaveAttribute('aria-controls', listbox.element().id);
		await expect.element(input).toHaveAttribute('aria-autocomplete', 'list');
		await expect.element(input).toHaveAttribute('autocomplete', 'off');
	});

	it('names each group by its visible heading', async () => {
		await setup();

		const edit = page.getByRole('group', { name: 'Edit' });
		await expect.element(edit).toBeVisible();
		expect(textsOf(edit.getByRole('option').elements())).toEqual(['Copy', 'Cut', 'Paste']);
		const heading = page.getByText('View', { exact: true });
		await expect.element(heading).toBeVisible();
		// The group's name already carries the heading, so a screen reader mustn't read it again.
		await expect.element(heading).toHaveAttribute('aria-hidden', 'true');
	});

	it('filters the items as the user types, making the first match active', async () => {
		const { input } = await setup();

		await input.fill('zoom');

		await expect.poll(optionNames).toEqual(['Zoom in', 'Zoom out']);
		await expectActive('Zoom in');
		await expect.element(page.getByRole('group', { name: 'Edit' })).not.toBeInTheDocument();
	});

	it('finds an item by one of its keywords', async () => {
		const { input } = await setup();

		await input.fill('browse');

		await expect.poll(optionNames).toEqual(['Open file']);
	});

	it('uses a custom filter', async () => {
		const { input } = await setup({ filter: startsWith });

		await input.fill('C');

		await expect.poll(optionNames).toEqual(['Copy', 'Cut']);
	});

	it('moves the active item with the arrow keys, skipping disabled ones and wrapping', async () => {
		const { input } = await setup();
		await input.click();

		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		await expectActive('Copy');

		await userEvent.keyboard('{ArrowDown}');
		await expectActive('Paste');

		await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
		await expectActive('New file');

		await userEvent.keyboard('{ArrowUp}');
		await expectActive('Zoom out');
	});

	it.each([
		['Home', 0],
		['End', 4],
		['ArrowLeft', 1],
		['ArrowRight', 3]
	])('leaves %s to move the caret, keeping the active item', async (key, caret) => {
		const { input } = await setup();
		await input.fill('copy');
		await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');

		await userEvent.keyboard(`{${key}}`);

		expect(inputOf(input).selectionStart).toBe(caret);
		await expectActive('Copy');
	});

	it.each(['ArrowDown', 'ArrowUp'])('keeps the caret where it is on %s', async (key) => {
		const { input } = await setup();
		await input.fill('pa');
		await userEvent.keyboard('{ArrowLeft}');

		await userEvent.keyboard(`{${key}}`);

		expect(inputOf(input).selectionStart).toBe(1);
	});

	it('runs the active item on Enter', async () => {
		const { input, onselect } = await setup();
		await input.click();

		await userEvent.keyboard('{ArrowDown}{Enter}');

		expect(onselect).toHaveBeenCalledExactlyOnceWith(command('open-file'));
	});

	it('runs the best match on Enter straight after typing', async () => {
		const { input, onselect } = await setup();

		await input.fill('paste');
		await userEvent.keyboard('{Enter}');

		expect(onselect).toHaveBeenCalledExactlyOnceWith(command('paste'));
	});

	it('runs nothing on Enter when nothing matches', async () => {
		const { input, onselect } = await setup();

		await input.fill('xyz');
		await userEvent.keyboard('{Enter}');

		expect(onselect).not.toHaveBeenCalled();
	});

	it('runs nothing while every item is disabled', async () => {
		const { input, onselect } = await setup({
			items: [{ value: 'cut', label: 'Cut', disabled: true }]
		});
		await input.click();

		await userEvent.keyboard('{ArrowDown}{Enter}');

		await expect.element(input).not.toHaveAttribute('aria-activedescendant');
		await expect.element(option('Cut')).toHaveAttribute('aria-selected', 'false');
		expect(onselect).not.toHaveBeenCalled();
	});

	it('does not run an item on the Enter that ends an input method’s composition', async () => {
		const { input, onselect } = await setup();
		await input.click();

		const enter = pressWhileComposing(input, 'Enter');

		expect(enter.defaultPrevented).toBe(false);
		expect(onselect).not.toHaveBeenCalled();
	});

	it('does not move on the arrow keys of an input method’s composition', async () => {
		const { input } = await setup();
		await input.click();

		const down = pressWhileComposing(input, 'ArrowDown');

		expect(down.defaultPrevented).toBe(false);
		await expectActive('New file');
	});

	it('runs an item on click without taking focus from the input', async () => {
		const { input, onselect } = await setup();
		await input.click();

		await option('Copy').click();

		expect(onselect).toHaveBeenCalledExactlyOnceWith(command('copy'));
		await expect.element(input).toHaveFocus();
	});

	it('ignores clicks on disabled items', async () => {
		const { input, onselect } = await setup();
		await input.click();

		await option('Cut').click({ force: true });

		expect(onselect).not.toHaveBeenCalled();
		await expectActive('New file');
	});

	it('makes the item under the pointer active, but not a disabled one', async () => {
		const { input } = await setup();
		await input.click();

		await hoverOption(option('Paste'));
		await expectActive('Paste');

		await hoverOption(option('Cut'));
		await expectActive('Paste');
	});

	it('keeps the active item when the items change around it', async () => {
		const { input, rerender } = await setup();
		await input.click();
		await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
		await expectActive('Paste');

		await rerender({ items: commands.slice(2) });

		await expectActive('Paste');
	});

	it('makes the first item active again once the active one is gone', async () => {
		const { input, rerender } = await setup();
		await input.click();
		await userEvent.keyboard('{ArrowDown}');
		await expectActive('Open file');

		await rerender({ items: commands.slice(2) });

		await expectActive('Copy');
	});

	it('empties the input on Escape, showing every item again', async () => {
		const { input } = await setup();
		await input.fill('zoom');
		await userEvent.keyboard('{ArrowDown}');
		await expectActive('Zoom out');

		await userEvent.keyboard('{Escape}');

		await expect.element(input).toHaveValue('');
		await expect.poll(optionNames).toHaveLength(7);
		await expectActive('New file');
	});

	it('keeps a dialog around it open while it empties, and lets the next Escape close it', async () => {
		await render(CommandFixture, { label: 'Command', items: commands, inDialog: true });
		const dialog = page.getByRole('dialog', { name: 'Commands' });
		const input = page.getByRole('combobox', { name: 'Command' });
		await input.fill('zoom');

		await userEvent.keyboard('{Escape}');

		await expect.element(input).toHaveValue('');
		await expect.element(dialog).toBeVisible();

		await userEvent.keyboard('{Escape}');

		await expect.element(dialog).not.toBeInTheDocument();
	});

	it('shows a query set by the parent, and writes typing back through bind:query', async () => {
		let bound = 'zoom';
		await render(Command, {
			label: 'Command',
			items: commands,
			get query() {
				return bound;
			},
			set query(next) {
				bound = next;
			}
		});
		const input = page.getByRole('combobox', { name: 'Command' });
		await expect.element(input).toHaveValue('zoom');
		await expect.poll(optionNames).toEqual(['Zoom in', 'Zoom out']);

		await input.fill('copy');

		expect(bound).toBe('copy');
	});

	it('hides the list and collapses when nothing matches', async () => {
		const { input } = await setup();

		await input.fill('xyz');

		await expect.element(input).toHaveAttribute('aria-expanded', 'false');
		await expect.element(input).not.toHaveAttribute('aria-activedescendant');
		await expect.element(page.getByRole('listbox', { includeHidden: true })).not.toBeVisible();
	});

	it('renders the empty snippet in a live region when nothing matches', async () => {
		const { input } = await setup({
			empty: createRawSnippet((query: () => string) => ({
				render: () => `<span>Nothing for ${query()}</span>`
			}))
		});
		const status = page.getByRole('status');
		await expect.element(status).toBeInTheDocument();
		await expect.element(status).toHaveTextContent('');

		await input.fill('xyz');

		await expect.element(status).toHaveTextContent('Nothing for xyz');
	});

	it('renders items with the item snippet', async () => {
		await setup({
			items: [{ value: 'copy', label: 'Copy' }],
			item: createRawSnippet((item: () => CommandItem) => ({
				render: () => `<span>${item().label} (${item().value})</span>`
			}))
		});

		await expect.element(option('Copy (copy)')).toBeVisible();
	});

	it('scrolls the active item into view as the keyboard moves it', async () => {
		const { input } = await setup({ items: manyOptions(50) });
		const listbox = page.getByRole('listbox').element();
		await input.click();

		await userEvent.keyboard('{ArrowUp}');

		await expectActive('Option 49');
		await expect.poll(() => listbox.scrollTop).toBeGreaterThan(0);
		expectScrolledIntoView(option('Option 49').element(), listbox);
	});

	it.each([
		['the user types', '{Backspace}n'],
		['Escape empties the input', '{Escape}']
	])('scrolls back to the first match as %s', async (_, keys) => {
		const { input } = await setup({ items: manyOptions(50) });
		const listbox = page.getByRole('listbox').element();
		await input.fill('Option');
		await userEvent.keyboard('{ArrowUp}');
		await expect.poll(() => listbox.scrollTop).toBeGreaterThan(0);
		// The pointer makes the last move, so the keys must scroll on their own account, not the arrow's.
		await hoverOption(option('Option 48'));
		await expectActive('Option 48');

		await userEvent.keyboard(keys);

		await expectActive('Option 0');
		expectScrolledIntoView(option('Option 0').element(), listbox);
	});

	it('does not scroll an item the pointer makes active into view', async () => {
		// A height no whole number of items fills, so one item is cut off at the bottom.
		const { input } = await setup({
			items: manyOptions(50),
			style: '--command-max-block-size: 10.3rem'
		});
		const listbox = page.getByRole('listbox').element();
		await input.click();
		await userEvent.keyboard('{ArrowUp}');
		await expect.poll(() => listbox.scrollTop).toBeGreaterThan(0);
		await userEvent.keyboard('{ArrowDown}');
		await expectActive('Option 0');
		const scrolled = listbox.scrollTop;

		const clipped = await hoverClippedOption(page.getByRole('listbox'));

		await expect.element(clipped).toHaveAttribute('aria-selected', 'true');
		expect(listbox.scrollTop).toBe(scrolled);
	});

	it('keeps the active item the keys move while the list scrolls under a resting pointer', async () => {
		const { input } = await setup({
			items: manyOptions(50),
			style: '--command-max-block-size: 10.3rem'
		});
		await input.click();
		await hoverOption(option('Option 1'));

		await userEvent.keyboard('{ArrowDown>8}');
		await scrollUnderPointerSettled();

		await expectActive('Option 9');
	});

	it('does not scroll the page to itself when it first renders', async () => {
		await setup({ style: 'margin-block-start: 200vh' });

		expect(window.scrollY).toBe(0);
	});

	it('does not submit a form around it on Enter', async () => {
		const { form, onsubmit } = formOnPage();
		const onselect = vi.fn();
		await render(Command, { target: form, props: { label: 'Command', items: commands, onselect } });
		const input = page.getByRole('combobox', { name: 'Command' });

		await input.fill('copy');
		await userEvent.keyboard('{Enter}');
		await input.fill('xyz');
		await userEvent.keyboard('{Enter}');

		expect(onselect).toHaveBeenCalledExactlyOnceWith(command('copy'));
		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('tints the active item with the accent', async () => {
		overrideAccent();
		await setup();

		expectAccentHighlight(option('New file').element(), option('Open file').element());
	});

	it('marks the active item with the system highlight colors in forced colors mode', async () => {
		await forceColors();
		await setup();

		const [active, inactive] = page
			.getByRole('option')
			.all()
			.map((item) => item.element());
		await expect.element(active).toHaveAttribute('aria-selected', 'true');
		const highlight = systemColors('Highlight', 'HighlightText');
		const style = getComputedStyle(active);
		expect([style.backgroundColor, style.color]).toEqual(highlight);
		expect(getComputedStyle(inactive).backgroundColor).not.toBe(highlight[0]);
	});

	it('caps the list at --ui-listbox-max-block-size', async () => {
		await setup({ items: manyOptions(50) });
		overrideToken('--ui-listbox-max-block-size', '5rem');

		expect(page.getByRole('listbox').element().getBoundingClientRect().height).toBeCloseTo(80, 0);
	});

	it('caps the list at --command-max-block-size', async () => {
		await setup({ items: manyOptions(50), style: '--command-max-block-size: 6rem' });

		expect(page.getByRole('listbox').element().getBoundingClientRect().height).toBeCloseTo(96, 0);
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const { input } = await setup();
		const radius = () => getComputedStyle(input.element()).borderTopLeftRadius;
		expect(radius()).toBe('6px');

		overrideToken('--ui-radius-md', '12px');

		expect(radius()).toBe('12px');
	});
});

describe('Command attributes', () => {
	const input = () => page.getByRole('combobox', { name: 'Command' }).element();
	const root = () => input().closest('.command');

	it('puts class and style on the root, alongside its own class', async () => {
		const { input } = await setup({ class: ['wide', { hidden: false }], style: 'width: 30rem' });

		expect(root()).toContainElement(input.element());
		expect(root()).toHaveClass('command', 'wide');
		expect(root()).not.toHaveClass('hidden');
		expect(getComputedStyle(root()!).width).toBe('480px');
		await expect.element(input).not.toHaveClass('wide');
		await expect.element(input).not.toHaveAttribute('style');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.block { display: block; min-width: 0 }</style>');
		await setup({ class: 'block' });

		expect(getComputedStyle(root()!).display).toBe('block');
		expect(getComputedStyle(root()!).minWidth).toBe('0px');
	});

	it('passes other attributes to the input', async () => {
		const { input } = await setup({ 'data-testid': 'palette', title: 'Run a command' });

		await expect.element(input).toHaveAttribute('data-testid', 'palette');
		await expect.element(input).toHaveAttribute('title', 'Run a command');
		expect(root()).not.toHaveAttribute('data-testid');
	});

	it('shows a placeholder in the input', async () => {
		const { input } = await setup({ placeholder: 'Type a command…' });

		await expect.element(input).toHaveAttribute('placeholder', 'Type a command…');
	});

	it('binds ref to the input', async () => {
		let ref: HTMLInputElement | null | undefined;
		await render(Command, {
			label: 'Command',
			items: commands,
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('combobox', { name: 'Command' }).element());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<CommandProps>[] = [
			// @ts-expect-error `type` is owned.
			{ type: 'password' },
			// @ts-expect-error `role` is owned.
			{ role: 'textbox' },
			// @ts-expect-error `autocomplete` is owned.
			{ autocomplete: 'on' },
			// @ts-expect-error `value` is owned.
			{ value: 'elsewhere' },
			// @ts-expect-error `aria-autocomplete` is owned.
			{ 'aria-autocomplete': 'none' },
			// @ts-expect-error `aria-expanded` is owned.
			{ 'aria-expanded': 'false' },
			// @ts-expect-error `aria-controls` is owned.
			{ 'aria-controls': 'elsewhere' },
			// @ts-expect-error `aria-activedescendant` is owned.
			{ 'aria-activedescendant': 'elsewhere' },
			// @ts-expect-error `name` is owned: the palette submits nothing.
			{ name: 'query' },
			// @ts-expect-error `form` is owned.
			{ form: 'elsewhere' },
			// @ts-expect-error `disabled` is owned: the palette has no disabled state.
			{ disabled: true }
		];
		const { input } = await setup(Object.assign({}, ...owned) as Partial<CommandProps>);

		await expect.element(input).toHaveAttribute('role', 'combobox');
		await expect.element(input).toHaveAttribute('type', 'text');
		await expect.element(input).toHaveAttribute('autocomplete', 'off');
		await expect.element(input).toHaveAttribute('aria-autocomplete', 'list');
		await expect.element(input).toHaveAttribute('aria-expanded', 'true');
		await expect.element(input).toHaveValue('');
		await expect.element(input).not.toHaveAttribute('name');
		await expect.element(input).not.toHaveAttribute('form');
		await expect.element(input).toBeEnabled();
		await expectActive('New file');
		const listbox = page.getByRole('listbox');
		await expect.element(input).toHaveAttribute('aria-controls', listbox.element().id);
	});

	it('uses a consumer id for the input, keeping the label linked', async () => {
		const { input } = await setup({ id: 'palette' });

		await expect.element(input).toHaveAttribute('id', 'palette');
		await expect.element(input).toHaveAccessibleName('Command');
	});

	it('runs a consumer onkeydown before its own', async () => {
		const activeWhenCalled: (string | null)[] = [];
		const onkeydown = vi.fn((event: KeyboardEvent) => {
			activeWhenCalled.push(
				(event.currentTarget as HTMLInputElement).ariaActiveDescendantElement?.id ?? null
			);
		});
		const { input } = await setup({ onkeydown });
		await input.click();

		await userEvent.keyboard('{ArrowDown}');

		expect(onkeydown).toHaveBeenCalledExactlyOnceWith(expect.any(KeyboardEvent));
		expect(activeWhenCalled).toEqual([option('New file').element().id]);
		await expectActive('Open file');
	});

	it('skips its own key handling when a consumer onkeydown prevents the default', async () => {
		const onkeydown = vi.fn((event: KeyboardEvent) => {
			event.preventDefault();
		});
		const { input, onselect } = await setup({ onkeydown });
		await input.click();

		await userEvent.keyboard('{ArrowDown}{Enter}');

		await expectActive('New file');
		expect(onselect).not.toHaveBeenCalled();
	});

	it('runs a consumer oninput alongside its own', async () => {
		const oninput = vi.fn();
		const { input } = await setup({ oninput });

		await input.fill('zoom');

		expect(oninput).toHaveBeenCalledExactlyOnceWith(expect.any(Event));
		await expect.poll(optionNames).toEqual(['Zoom in', 'Zoom out']);
	});

	it('passes through handlers it does not use', async () => {
		const onfocus = vi.fn();
		const { input } = await setup({ onfocus });

		await input.click();

		expect(onfocus).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
	});
});
