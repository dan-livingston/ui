<!--
	An area that opens a menu of commands, checkbox items and radio items on a right-click,
	Shift+F10 or the Menu key, or a long press where the browser opens context menus that way,
	following the WAI-ARIA menu and menubar pattern:
	https://www.w3.org/WAI/ARIA/apg/patterns/menubar/

	The menu opens where the pointer pressed, or at the focused element when the keyboard opened it,
	with focus on its first item, and closes back to that element. The menu sits inside the area,
	so it inherits the area's direction and font; it opens in the top layer, so the area doesn't clip
	it. Disabled items stay focusable, as the APG recommends for menus, so keyboard users can find
	them; they just do nothing.
-->
<script lang="ts">
	import { flushSync } from 'svelte';
	import '../popup/surface.css';
	import '../styles/tokens.css';
	import { composed, type ElementEvent } from '../events/composed.js';
	import {
		hasSubmenu,
		menuEntries,
		menuSections,
		roles,
		type MenuContent,
		type MenuEntry
	} from '../menu/menu.js';
	import { createMenuTree } from '../menu/menu-tree.svelte.js';
	import { createPopup } from '../popup/create-popup.js';
	import {
		cornerOf,
		opensFromKeyboard,
		pointIn,
		pointInsets,
		type ContextMenuLabelledItem,
		type ContextMenuProps,
		type ViewportPoint
	} from './context-menu.js';

	let {
		label,
		items,
		checked = $bindable(),
		children,
		item: itemSnippet,
		tabindex = 0,
		onselect,
		oncheckedchange,
		class: className,
		style,
		ref = $bindable(),
		oncontextmenu: consumerOncontextmenu,
		onkeydown: consumerOnkeydown,
		onfocusout: consumerOnfocusout,
		...rest
	}: ContextMenuProps = $props();

	const id = $props.id();
	const itemId = (key: string) => `${id}-item-${key}`;
	const menuId = (key: string) => `${id}-menu-${key}`;
	const popupFor = (key: string) => createPopup(menuId(key));
	/** The key of the menu opened from no item, which takes its place from a point. */
	const top = '';

	let checkedValues = $derived(checked ?? []);
	let open = $state(false);
	/** The point's offsets from the viewport's block-start and inline-start edges. */
	let insets = $state({ block: 0, inline: 0 });

	let area: HTMLDivElement | undefined = $state();
	let point: HTMLSpanElement | undefined = $state();
	let menuElement: HTMLDivElement | undefined = $state();
	/** The element focus returns to when the menu closes. */
	let opener: HTMLElement | undefined;

	const tree = createMenuTree({
		root: () => area,
		directed: () => area,
		itemId,
		menuId,
		checked: () => checkedValues,
		commitChecked: (next) => {
			checked = next;
			oncheckedchange?.(next);
		},
		select: (value) => onselect?.(value),
		closeAll: () => close(true),
		isTop: (parent) => parent === top,
		closeTop: () => close(true),
		// No menu lies beside a context menu for the arrows to move to.
		arrowOut: () => {}
	});

	/** Opens the menu at `at`, a point in the viewport, focusing its first item. */
	function openAt(at: ViewportPoint) {
		if (!area || !point) return;
		const focused = (area.getRootNode() as Document | ShadowRoot).activeElement;
		// Focus returns to what had it inside the area, or else to the area, which can always take
		// it: the element the event came from may be text that can't.
		opener = focused instanceof HTMLElement && area.contains(focused) ? focused : area;
		insets = pointInsets(at, getComputedStyle(area).direction, viewport().width);
		flushSync();
		// The point is an anchor in the top layer, laid out against the viewport like the menu, so
		// no transformed or scrolling ancestor moves one away from the other.
		if (!point.matches(':popover-open')) point.showPopover();
		open = true;
		tree.openSubmenu(top, 'first');
	}

	/** Closes every menu, returning focus to where it opened from when `restoreFocus` is set. */
	function close(restoreFocus: boolean) {
		if (!open) return;
		open = false;
		tree.openPath = [];
		if (restoreFocus) opener?.focus();
		flushSync();
		if (point?.matches(':popover-open')) point.hidePopover();
	}

	const viewport = () => ({
		width: document.documentElement.clientWidth,
		height: document.documentElement.clientHeight
	});

	/** Opens at the inline-start corner of `element`, for a menu the keyboard asked for. */
	function openAtElement(element: HTMLElement) {
		const direction = getComputedStyle(area ?? element).direction;
		openAt(cornerOf(element.getBoundingClientRect(), direction, viewport()));
	}

	const inMenus = (target: EventTarget | null) =>
		target instanceof Node && Boolean(menuElement?.contains(target));

	function oncontextmenu(event: ElementEvent<MouseEvent, HTMLDivElement>) {
		event.preventDefault();
		if (inMenus(event.target)) return;
		const target = event.target as HTMLElement;
		const at = { x: event.clientX, y: event.clientY };
		// A context menu asked for by assistive technology or the keyboard may carry no point, or one
		// at the viewport's corner, away from the area.
		if (pointIn(at, event.currentTarget.getBoundingClientRect())) openAt(at);
		else openAtElement(target);
	}

	function onkeydown(event: ElementEvent<KeyboardEvent, HTMLDivElement>) {
		if (inMenus(event.target) || !opensFromKeyboard(event)) return;
		event.preventDefault();
		openAtElement(event.target as HTMLElement);
	}

	function onfocusout(event: ElementEvent<FocusEvent, HTMLDivElement>) {
		if (!inMenus(event.relatedTarget)) close(false);
	}
</script>

{#snippet content(item: ContextMenuLabelledItem)}
	{#if itemSnippet}
		{@render itemSnippet(item)}
	{:else}
		{item.label}
	{/if}
{/snippet}

{#snippet itemButton(entry: MenuEntry, submenu: boolean)}
	<button
		id={itemId(entry.key)}
		type="button"
		role={roles[entry.kind]}
		aria-checked={entry.kind === 'item' ? undefined : checkedValues.includes(entry.item.value)}
		aria-disabled={entry.item.disabled ? 'true' : undefined}
		aria-haspopup={submenu ? 'menu' : undefined}
		aria-expanded={submenu ? tree.openPath.includes(entry.key) : undefined}
		aria-controls={submenu ? menuId(entry.key) : undefined}
		tabindex="-1"
		data-ui-highlighted={tree.focusedEntry === entry.key ? '' : undefined}
		{...submenu ? popupFor(entry.key).anchor : {}}
		{...tree.itemHandlers(entry)}
	>
		<svg class="indicator" viewBox="0 0 16 16" aria-hidden="true">
			{#if entry.kind === 'checkbox'}
				<path d="M3.5 8.5l3 3 6-7" />
			{:else if entry.kind === 'radio'}
				<circle cx="8" cy="8" r="3" />
			{/if}
		</svg>
		<span class="label">{@render content(entry.item)}</span>
		{#if submenu}
			<svg class="arrow" viewBox="0 0 16 16" aria-hidden="true">
				<path d="M6 4l4 4-4 4" />
			</svg>
		{/if}
	</button>
{/snippet}

{#snippet menuItem(entry: MenuEntry)}
	{#if entry.kind === 'item' && hasSubmenu(entry.item)}
		<div role="none">
			{@render itemButton(entry, true)}
			{@render submenu(entry.item.items, entry.key)}
		</div>
	{:else}
		{@render itemButton(entry, false)}
	{/if}
{/snippet}

{#snippet sections(entries: readonly MenuContent[], key: string)}
	{#each menuSections(entries, key) as section, index (index)}
		{#if section.type === 'separator'}
			<div role="separator"></div>
		{:else if section.type === 'group'}
			<div role="group" aria-label={section.label}>
				{#each section.entries as entry (entry.key)}
					{@render menuItem(entry)}
				{/each}
			</div>
		{:else}
			{@render menuItem(section.entry)}
		{/if}
	{/each}
{/snippet}

{#snippet submenu(entries: readonly MenuContent[], key: string)}
	<div
		id={menuId(key)}
		role="menu"
		aria-labelledby={itemId(key)}
		{...popupFor(key).target({ open: tree.openPath.includes(key), side: 'end' })}
		data-ui-popup-surface
		{...tree.menuHandlers(key, () => menuEntries(entries, key))}
	>
		{@render sections(entries, key)}
	</div>
{/snippet}

<!-- The area takes focus so keyboard users can open its menu with Shift+F10 or the Menu key, as its
	keydown handler does; any role it plays in the page is the consumer's to give. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
	{...rest}
	bind:this={
		() => area,
		(element) => {
			area = element;
			ref = element;
		}
	}
	class={['context-menu', className]}
	{style}
	{tabindex}
	oncontextmenu={composed(consumerOncontextmenu, oncontextmenu)}
	onkeydown={composed(consumerOnkeydown, onkeydown)}
	onfocusout={composed(consumerOnfocusout, onfocusout)}
>
	{@render children()}
	<span
		{...popupFor(top).anchor}
		class="point"
		popover="manual"
		style:inset-block-start="{insets.block}px"
		style:inset-inline-start="{insets.inline}px"
		bind:this={point}
	></span>
	<div
		bind:this={menuElement}
		id={menuId(top)}
		role="menu"
		aria-label={label}
		{...popupFor(top).target({ open, side: 'bottom', flipAlign: true })}
		data-ui-popup-surface
		{...tree.menuHandlers(top, () => menuEntries(items, top))}
	>
		{@render sections(items, top)}
	</div>
</div>

<style>
	:where(.context-menu) {
		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: var(--ui-focus-ring-width);
		}
	}

	/* An empty spot in the top layer for the menu to open from. */
	:where(.point) {
		position: fixed;
		inset: auto;
		inline-size: 0;
		block-size: 0;
		margin: 0;
		padding: 0;
		border: 0;
		overflow: visible;
	}

	:where(button) {
		margin: 0;
		border: none;
		border-radius: var(--ui-radius-sm);
		font: inherit;
		text-align: start;
		cursor: default;

		/* A highlighted item takes its colors from surface.css's layer, which these would beat. */
		&:where(:not([data-ui-highlighted])) {
			background: transparent;
			color: inherit;
		}

		&:where([aria-disabled='true']) {
			opacity: var(--ui-opacity-disabled);
			cursor: not-allowed;
		}
	}

	:where([role='menu']) {
		min-inline-size: var(--ui-menu-min-inline-size);
		/* 100% is the space beside the point or item that the popup's position leaves it. */
		max-block-size: min(var(--context-menu-max-block-size, var(--ui-listbox-max-block-size)), 100%);
		color: var(--ui-color-fg);
		font: inherit;

		&:where(:popover-open) {
			display: grid;
		}
	}

	:where([role='group'], [role='menu'] > [role='none']) {
		display: grid;
	}

	:where([role='separator']) {
		margin-block: var(--ui-space-1);
		border-block-start: var(--ui-border-width) solid var(--ui-color-border);
	}

	:where([role='menu'] button) {
		display: grid;
		grid-template-columns: var(--ui-icon-size) 1fr var(--ui-icon-size);
		gap: var(--ui-space-2);
		align-items: center;
		padding: var(--ui-space-2);

		/* The highlight shows focus, whether the keyboard or the pointer moved it. */
		&:where(:focus) {
			outline: none;
		}
	}

	:where(.indicator, .arrow) {
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
	}

	/* Drawn like Menubar's, Listbox's and Checkbox's check. */
	:where(.indicator) {
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
		visibility: hidden;
	}

	:where([aria-checked='true'] > .indicator) {
		visibility: visible;
	}

	:where([role='menuitemradio'] > .indicator) {
		fill: currentColor;
	}

	:where(.label) {
		grid-column: 2;
	}

	:where(.arrow:dir(rtl)) {
		scale: -1 1;
	}
</style>
