<!--
	A row of items that open menus of commands, checkbox items and radio items, following the WAI-ARIA
	menubar pattern: https://www.w3.org/WAI/ARIA/apg/patterns/menubar/

	As in the APG's example, each menu follows the item that opens it, the two wrapped in an element
	with role none, so the menubar and menus own only items. Menus open in the top layer, so the
	wrapper doesn't clip or place them. Disabled items stay focusable, as the APG recommends for
	menus, so keyboard users can find them; they just do nothing.
-->
<script lang="ts">
	import '../popup/surface.css';
	import '../styles/tokens.css';
	import { composed, type ElementEvent } from '../events/composed.js';
	import { focusLeft } from '../focus/focusable.js';
	import { focusForKey } from '../list-navigation/focus-for-key.js';
	import {
		enabledItems,
		nextEnabledIndex,
		orientedIndex
	} from '../list-navigation/list-navigation.js';
	import { isPrintableKey, labelsOf, typeaheadIndex } from '../list-navigation/typeahead.js';
	import Menu from '../menu/Menu.svelte';
	import { hasSubmenu, heldForBrowser, menuIds, opens } from '../menu/menu.js';
	import { createMenuTree, fromMouse } from '../menu/menu-tree.svelte.js';
	import { createPopup } from '../popup/create-popup.js';
	import { menubarIndex, onMenubar, type MenubarProps } from './menubar.js';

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
	const ids = menuIds(id);

	const topSelector = ':scope > [role="none"] > [role="menuitem"]';

	let checkedValues = $derived(checked ?? []);
	// The tab stop follows focus along the menubar, and goes back to the first enabled item once
	// focus leaves, so Tab back in lands there, as the APG says.
	let focused: number | undefined = $state();
	let tabStop = $derived(focused ?? Math.max(nextEnabledIndex(items, -1, 1), 0));

	let root: HTMLDivElement | undefined = $state();

	const tree = createMenuTree({
		root: () => root,
		directed: () => root?.firstElementChild ?? undefined,
		...ids,
		checked: () => checkedValues,
		commitChecked: (next) => {
			checked = next;
			oncheckedchange?.(next);
		},
		select: (value) => onselect?.(value),
		closeAll,
		isTop: onMenubar,
		closeTop: (parent) => tree.closeSubmenu(parent),
		/** Moves along the menubar from the item the menu sits under, as the arrow points. */
		arrowOut: (entry, step) => {
			const from = menubarIndex(entry.key);
			moveTo(nextEnabledIndex(enabledItems(items.length), from, step), true);
		}
	});

	/** Closes every menu, first moving focus out of them to the menubar item keyed `key`. */
	function closeAll(key: string) {
		tree.focusItem(String(menubarIndex(key)));
		tree.openPath = [];
	}

	/** Moves focus along the menubar, opening the item's menu if one was open. */
	function moveTo(index: number, wasOpen: boolean) {
		const key = String(index);
		tree.focusItem(key);
		tree.openPath = wasOpen && opens(items[index]) ? [key] : [];
	}

	function pickTop(index: number) {
		const item = items[index];
		if (item.disabled) return;
		const key = String(index);
		if (hasSubmenu(item)) {
			tree.openPath = tree.openPath[0] === key ? [] : [key];
			return;
		}
		tree.openPath = [];
		onselect?.(item.value);
	}

	function onkeydown(event: ElementEvent<KeyboardEvent, HTMLDivElement>) {
		const menubar = event.currentTarget;
		const topItems = [...menubar.querySelectorAll<HTMLElement>(topSelector)];
		const index = topItems.indexOf(event.target as HTMLElement);
		if (index === -1) return;
		const key = String(index);
		const wasOpen = tree.openPath.length > 0;
		if (heldForBrowser(event)) return;

		switch (event.key) {
			case 'Enter':
			case ' ':
				event.preventDefault();
				if (opens(items[index])) tree.openSubmenu(key, 'first');
				else pickTop(index);
				return;
			case 'ArrowDown':
			case 'ArrowUp':
				if (!opens(items[index])) return;
				event.preventDefault();
				tree.openSubmenu(key, event.key === 'ArrowDown' ? 'first' : 'last');
				return;
			case 'Escape':
				if (!wasOpen) return;
				event.preventDefault();
				tree.openPath = [];
				return;
		}

		const direction = getComputedStyle(menubar).direction;
		const to = focusForKey(event, topSelector, (from, key) =>
			isPrintableKey(event)
				? typeaheadIndex(labelsOf(items), key, from)
				: orientedIndex(enabledItems(items.length), from, key, 'horizontal', direction)
		);
		if (to !== undefined) moveTo(to, wasOpen);
	}

	/** While a menu is open, pointing at another menubar item opens its menu instead. */
	function onTopPointermove(event: PointerEvent, index: number) {
		const key = String(index);
		if (!fromMouse(event) || tree.openPath.length === 0 || tree.openPath[0] === key) return;
		moveTo(index, true);
	}
</script>

<div
	bind:this={root}
	class={['menubar', className]}
	{style}
	style:--menu-max-block-size="var(--menubar-max-block-size, var(--ui-listbox-max-block-size))"
	onfocusout={(event) => {
		if (!focusLeft(event, event.currentTarget)) return;
		tree.openPath = [];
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
					id={ids.itemId(key)}
					type="button"
					role="menuitem"
					aria-disabled={item.disabled ? 'true' : undefined}
					aria-haspopup={submenu ? 'menu' : undefined}
					aria-expanded={submenu ? tree.openPath[0] === key : undefined}
					aria-controls={submenu ? ids.menuId(key) : undefined}
					tabindex={index === tabStop ? 0 : -1}
					data-ui-highlighted={submenu && tree.openPath[0] === key ? '' : undefined}
					{...submenu ? createPopup(ids.menuId(key)).anchor : {}}
					onclick={(event) => {
						// Safari on macOS doesn't focus a button it clicks, and the menubar's keys need focus:
						// https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button#clicking_and_focus
						event.currentTarget.focus();
						pickTop(index);
					}}
					onpointermove={(event) => onTopPointermove(event, index)}
					onfocus={() => (focused = index)}
				>
					{#if itemSnippet}
						{@render itemSnippet(item)}
					{:else}
						{item.label}
					{/if}
				</button>
				{#if hasSubmenu(item)}
					<Menu
						{tree}
						{ids}
						{key}
						entries={item.items}
						checked={checkedValues}
						open={tree.openPath.includes(key)}
						placement={{ side: 'bottom' }}
						item={itemSnippet}
						aria-labelledby={ids.itemId(key)}
					/>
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
</style>
