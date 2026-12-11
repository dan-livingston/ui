<!--
	A row of items that open menus of commands, checkbox items and radio items, following the WAI-ARIA
	menubar pattern: https://www.w3.org/WAI/ARIA/apg/patterns/menubar/

	As in the APG's example, each menu follows the item that opens it, the two wrapped in an element
	with role none, so the menubar and menus own only items. Menus open in the top layer, so the
	wrapper doesn't clip or place them. Disabled items stay focusable, as the APG recommends for
	menus, so keyboard users can find them; they just do nothing.
-->
<script lang="ts">
	import { flushSync } from 'svelte';
	import '../popup/surface.css';
	import '../styles/tokens.css';
	import { composed, type ElementEvent } from '../events/composed.js';
	import { focusForKey } from '../list-navigation/focus-for-key.js';
	import {
		arrowSteps,
		navigatedIndex,
		nextEnabledIndex,
		orientedIndex
	} from '../list-navigation/list-navigation.js';
	import { isPrintableKey, typeaheadIndex } from '../list-navigation/typeahead.js';
	import { createPopup } from '../popup/create-popup.js';
	import {
		checkedAfter,
		hasSubmenu,
		heldForBrowser,
		menubarIndex,
		menuEntries,
		menuSections,
		onMenubar,
		openPathTo,
		parentKey,
		type MenuEntry,
		type MenubarItem,
		type MenubarLabelledItem,
		type MenubarMenuEntry,
		type MenubarProps
	} from './menubar.js';

	let {
		label,
		items,
		checked = $bindable(),
		item: itemSnippet,
		onselect,
		oncheckedchange,
		class: className,
		style,
		ref = $bindable(),
		onkeydown: consumerOnkeydown,
		...rest
	}: MenubarProps = $props();

	const id = $props.id();
	const itemId = (key: string) => `${id}-item-${key}`;
	const menuId = (key: string) => `${id}-menu-${key}`;
	const popupFor = (key: string) => createPopup(menuId(key));

	const topSelector = ':scope > [role="none"] > [role="menuitem"]';
	/** A menu's own items: in it, in a radio group, or beside their submenu, not in that submenu. */
	const itemSelector = [':scope', ':scope > [role="group"]', ':scope > [role="none"]']
		.map((parent) => `${parent} > [role^="menuitem"]`)
		.join(', ');
	/** Whether `target` is in `menu` itself, rather than in a submenu nested inside it. */
	const inMenu = (target: EventTarget | null, menu: Element) =>
		(target as Element).closest('[role="menu"]') === menu;
	const roles = { item: 'menuitem', checkbox: 'menuitemcheckbox', radio: 'menuitemradio' } as const;

	let checkedValues = $derived(checked ?? []);
	/** The keys of the items whose submenus are open, from the menubar inward. */
	let openPath: string[] = $state([]);
	// The tab stop follows focus along the menubar, and goes back to the first enabled item once
	// focus leaves, so Tab back in lands there, as the APG says.
	let focused: number | undefined = $state();
	let tabStop = $derived(focused ?? Math.max(nextEnabledIndex(items, -1, 1), 0));
	/** The key of the menu item with focus, which is highlighted whether the keyboard or the pointer moved it. */
	let focusedEntry: string | undefined = $state();

	// Every item counts for the arrow keys and typeahead, disabled ones included, so a keyboard user
	// can find each one.
	const anyItems = (count: number) => Array.from({ length: count }, () => ({}));
	const labelsOf = (list: readonly { label: string }[]) => list.map(({ label }) => ({ label }));
	const opens = (item: MenubarItem) => hasSubmenu(item) && !item.disabled;

	let root: HTMLDivElement | undefined = $state();

	function element(elementId: string) {
		const tree = root?.getRootNode() as Document | ShadowRoot | undefined;
		return tree?.getElementById(elementId) ?? undefined;
	}

	function focusItem(key: string) {
		flushSync();
		element(itemId(key))?.focus();
	}

	/** Opens the submenu of the item keyed `key`, closing any off its path, then focuses into it. */
	function openSubmenu(key: string, focus?: 'first' | 'last') {
		openPath = openPathTo(key);
		if (!focus) return;
		flushSync();
		const menuItems = [
			...(element(menuId(key))?.querySelectorAll<HTMLElement>(itemSelector) ?? [])
		];
		(focus === 'first' ? menuItems[0] : menuItems.at(-1))?.focus();
	}

	/** Closes every menu, first moving focus out of them to the menubar item keyed `key`. */
	function closeAll(key: string) {
		focusItem(String(menubarIndex(key)));
		openPath = [];
	}

	/** Closes the submenu of the item keyed `key`, and any inside it, returning focus to that item. */
	function closeSubmenu(key: string) {
		focusItem(key);
		openPath = openPathTo(key).slice(0, -1);
	}

	/** Moves focus along the menubar, opening the item's menu if one was open. */
	function moveTo(index: number, wasOpen: boolean) {
		const key = String(index);
		focusItem(key);
		openPath = wasOpen && opens(items[index]) ? [key] : [];
	}

	function pick(entry: MenuEntry, closeAfter: boolean) {
		if (entry.item.disabled) return;
		if (entry.kind === 'item') {
			if (hasSubmenu(entry.item)) {
				openSubmenu(entry.key, 'first');
				return;
			}
			closeAll(entry.key);
			onselect?.(entry.item.value);
			return;
		}
		if (closeAfter) closeAll(entry.key);
		const next = checkedAfter(checkedValues, entry);
		if (next === undefined) return;
		checked = next;
		oncheckedchange?.(next);
	}

	function pickTop(index: number) {
		const item = items[index];
		if (item.disabled) return;
		const key = String(index);
		if (hasSubmenu(item)) {
			openPath = openPath[0] === key ? [] : [key];
			return;
		}
		openPath = [];
		onselect?.(item.value);
	}

	function onkeydown(event: ElementEvent<KeyboardEvent, HTMLDivElement>) {
		const menubar = event.currentTarget;
		const topItems = [...menubar.querySelectorAll<HTMLElement>(topSelector)];
		const index = topItems.indexOf(event.target as HTMLElement);
		if (index === -1) return;
		const key = String(index);
		const wasOpen = openPath.length > 0;
		if (heldForBrowser(event)) return;

		switch (event.key) {
			case 'Enter':
			case ' ':
				event.preventDefault();
				if (opens(items[index])) openSubmenu(key, 'first');
				else pickTop(index);
				return;
			case 'ArrowDown':
			case 'ArrowUp':
				if (!opens(items[index])) return;
				event.preventDefault();
				openSubmenu(key, event.key === 'ArrowDown' ? 'first' : 'last');
				return;
			case 'Escape':
				if (!wasOpen) return;
				event.preventDefault();
				openPath = [];
				return;
		}

		const direction = getComputedStyle(menubar).direction;
		const to = focusForKey(event, topSelector, (from, key) =>
			isPrintableKey(event)
				? typeaheadIndex(labelsOf(items), key, from)
				: orientedIndex(anyItems(items.length), from, key, 'horizontal', direction)
		);
		if (to !== undefined) moveTo(to, wasOpen);
	}

	function onMenuKeydown(
		event: ElementEvent<KeyboardEvent, HTMLDivElement>,
		entries: readonly MenuEntry[]
	) {
		const menu = event.currentTarget;
		// A key in a submenu bubbles up through the menus around it, which find no item of theirs.
		const index = [...menu.querySelectorAll(itemSelector)].indexOf(event.target as Element);
		if (index === -1) return;
		if (heldForBrowser(event)) return;
		const entry = entries[index];
		const parent = parentKey(entry);
		// The menubar's direction, which a consumer's `dir` reaches, steers the keys in its menus too.
		const direction = getComputedStyle(root?.firstElementChild ?? menu).direction;
		const along = arrowSteps('horizontal', direction);
		const step = along.get(event.key);
		/** Moves along the menubar from the item this menu sits under, as the key points. */
		const moveAlong = () => {
			const from = menubarIndex(entry.key);
			moveTo(navigatedIndex(anyItems(items.length), from, event.key, along) ?? from, true);
		};

		switch (event.key) {
			case 'Enter':
			case ' ':
				event.preventDefault();
				pick(entry, event.key === 'Enter');
				return;
			case 'Escape':
				event.preventDefault();
				closeSubmenu(parent);
				return;
			case 'Tab':
				// Focus leaves from the menubar item, so Shift+Tab reaches what comes before the menubar.
				closeAll(entry.key);
				return;
		}

		if (step === 1) {
			event.preventDefault();
			if (entry.kind !== 'item' || !hasSubmenu(entry.item)) moveAlong();
			else if (!entry.item.disabled) openSubmenu(entry.key, 'first');
			return;
		}

		if (step === -1) {
			event.preventDefault();
			if (onMenubar(parent)) moveAlong();
			else closeSubmenu(parent);
			return;
		}

		focusForKey(event, itemSelector, (from, key) =>
			isPrintableKey(event)
				? typeaheadIndex(labelsOf(entries.map((each) => each.item)), key, from)
				: orientedIndex(anyItems(entries.length), from, key, 'vertical', direction)
		);
	}

	/**
	 * Whether a mouse pointed at the element. Handlers listen for moving, not entering: browsers report a pointer entering
	 * an element that appears under it, as a menu opened from the keyboard can, and that mustn't move
	 * focus out from under the keyboard. A finger dragging through a long menu doesn't point either.
	 */
	const fromMouse = (event: PointerEvent) => event.pointerType === 'mouse';

	/** While a menu is open, pointing at another menubar item opens its menu instead. */
	function onTopPointermove(event: PointerEvent, index: number) {
		const key = String(index);
		if (!fromMouse(event) || openPath.length === 0 || openPath[0] === key) return;
		moveTo(index, true);
	}

	/** Pointing at a menu item focuses it, and opens its submenu if it has one. */
	function onEntryPointermove(event: PointerEvent, entry: MenuEntry) {
		const target = event.currentTarget as HTMLElement;
		if (!fromMouse(event)) return;
		if (target !== document.activeElement) target.focus();
		if (entry.kind === 'item' && opens(entry.item) && !openPath.includes(entry.key)) {
			openSubmenu(entry.key);
		}
	}
</script>

{#snippet content(item: MenubarLabelledItem)}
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
		aria-expanded={submenu ? openPath.includes(entry.key) : undefined}
		aria-controls={submenu ? menuId(entry.key) : undefined}
		tabindex="-1"
		data-ui-highlighted={focusedEntry === entry.key ? '' : undefined}
		{...submenu ? popupFor(entry.key).anchor : {}}
		onclick={() => pick(entry, true)}
		onfocus={() => (focusedEntry = entry.key)}
		onblur={() => {
			if (focusedEntry === entry.key) focusedEntry = undefined;
		}}
		onpointermove={(event) => onEntryPointermove(event, entry)}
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
			{@render menu(entry.item.items, entry.key)}
		</div>
	{:else}
		{@render itemButton(entry, false)}
	{/if}
{/snippet}

{#snippet menu(entries: readonly MenubarMenuEntry[], key: string)}
	<!-- Preventing mousedown keeps focus on the item the pointer focused, so a click doesn't blur it first. -->
	<div
		id={menuId(key)}
		role="menu"
		aria-labelledby={itemId(key)}
		{...popupFor(key).target({
			open: openPath.includes(key),
			side: onMenubar(key) ? 'bottom' : 'end'
		})}
		data-ui-popup-surface
		onkeydown={(event) => onMenuKeydown(event, menuEntries(entries, key))}
		onfocusin={(event) => {
			if (inMenu(event.target, event.currentTarget)) openPath = openPathTo(key);
		}}
		onmousedown={(event) => event.preventDefault()}
	>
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
	</div>
{/snippet}

<div
	bind:this={root}
	class={['menubar', className]}
	{style}
	onfocusout={(event) => {
		if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
		openPath = [];
		focused = undefined;
	}}
>
	<div
		{...rest}
		bind:this={ref}
		role="menubar"
		aria-label={label}
		onkeydown={composed(consumerOnkeydown, onkeydown)}
	>
		{#each items as item, index (item.value)}
			{@const key = String(index)}
			{@const submenu = hasSubmenu(item)}
			<div role="none">
				<button
					id={itemId(key)}
					type="button"
					role="menuitem"
					aria-disabled={item.disabled ? 'true' : undefined}
					aria-haspopup={submenu ? 'menu' : undefined}
					aria-expanded={submenu ? openPath[0] === key : undefined}
					aria-controls={submenu ? menuId(key) : undefined}
					tabindex={index === tabStop ? 0 : -1}
					data-ui-highlighted={submenu && openPath[0] === key ? '' : undefined}
					{...submenu ? popupFor(key).anchor : {}}
					onclick={(event) => {
						// Safari on macOS doesn't focus a button it clicks, and the menubar's keys need focus:
						// https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button#clicking_and_focus
						event.currentTarget.focus();
						pickTop(index);
					}}
					onpointermove={(event) => onTopPointermove(event, index)}
					onfocus={() => (focused = index)}
				>
					{@render content(item)}
				</button>
				{#if hasSubmenu(item)}
					{@render menu(item.items, key)}
				{/if}
			</div>
		{/each}
	</div>
</div>

<style>
	:where(.menubar) {
		color: var(--ui-color-fg);
		font: inherit;
	}

	:where([role='menubar']) {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-1);
		padding: var(--ui-space-1);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: var(--ui-color-bg);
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

	:where([role='menubar'] > [role='none'] > button) {
		padding-block: var(--ui-space-1);
		padding-inline: var(--ui-space-3);

		&:where(:hover:not([aria-disabled='true'], [data-ui-highlighted])) {
			background: color-mix(in oklch, var(--ui-color-accent) 10%, transparent);
		}

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: calc(-1 * var(--ui-focus-ring-width));
		}
	}

	:where([role='menu']) {
		min-inline-size: 10rem;
		/* 100% is the space beside the item that the popup's position leaves it. */
		max-block-size: min(var(--menubar-max-block-size, var(--ui-listbox-max-block-size)), 100%);
		color: var(--ui-color-fg);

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

	/* Drawn like Listbox's and Checkbox's check. */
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
