<!--
	A menu of commands, checkbox items and radio items, with the submenus its items open, for the
	components that open menus through createMenuTree: Menubar, ContextMenu and MenuButton. It
	follows the menus of the WAI-ARIA menu and menubar pattern:
	https://www.w3.org/WAI/ARIA/apg/patterns/menubar/

	As in the APG's example, each submenu follows the item that opens it, the two wrapped in an
	element with role none, so menus own only items. Menus open in the top layer, so the wrapper
	doesn't clip or place them. The component around it sets `--menu-max-block-size` to its own knob.
-->
<script lang="ts">
	import '../popup/surface.css';
	import '../styles/tokens.css';
	import { createPopup } from '../popup/create-popup.js';
	import Separator from '../separator/Separator.svelte';
	import Menu from './Menu.svelte';
	import {
		hasSubmenu,
		menuEntries,
		menuSections,
		roles,
		type MenuEntry,
		type MenuProps
	} from './menu.js';

	let {
		tree,
		ids,
		key,
		entries,
		checked,
		open,
		placement,
		item: itemSnippet,
		'aria-label': label,
		'aria-labelledby': labelledBy,
		ref = $bindable()
	}: MenuProps = $props();

	const popupFor = (key: string) => createPopup(ids.menuId(key));
</script>

{#snippet itemButton(entry: MenuEntry, submenu: boolean)}
	<button
		id={ids.itemId(entry.key)}
		type="button"
		role={roles[entry.kind]}
		aria-checked={entry.kind === 'item' ? undefined : checked.includes(entry.item.value)}
		aria-disabled={entry.item.disabled ? 'true' : undefined}
		aria-haspopup={submenu ? 'menu' : undefined}
		aria-expanded={submenu ? tree.openPath.includes(entry.key) : undefined}
		aria-controls={submenu ? ids.menuId(entry.key) : undefined}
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
		<span class="label">
			{#if itemSnippet}
				{@render itemSnippet(entry.item)}
			{:else}
				{entry.item.label}
			{/if}
		</span>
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
			<Menu
				{tree}
				{ids}
				key={entry.key}
				entries={entry.item.items}
				{checked}
				open={tree.openPath.includes(entry.key)}
				placement={{ side: 'end' }}
				item={itemSnippet}
				aria-labelledby={ids.itemId(entry.key)}
			/>
		</div>
	{:else}
		{@render itemButton(entry, false)}
	{/if}
{/snippet}

<div
	bind:this={ref}
	id={ids.menuId(key)}
	role="menu"
	aria-label={label}
	aria-labelledby={labelledBy}
	{...popupFor(key).target({ open, ...placement })}
	data-ui-popup-surface
	{...tree.menuHandlers(key, () => menuEntries(entries, key))}
>
	{#each menuSections(entries, key) as section, index (index)}
		{#if section.type === 'separator'}
			<Separator style="margin-block: var(--ui-space-1)" />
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

<style>
	:where([role='menu']) {
		min-inline-size: var(--ui-menu-min-inline-size);
		/* 100% is the space beside the anchor that the popup's position leaves it. */
		max-block-size: min(var(--menu-max-block-size), 100%);
		color: var(--ui-color-fg);
		font: inherit;

		&:where(:popover-open) {
			display: grid;
		}

		/* Beats popup.css's own rule, which sets the same property. */
		&:where([data-ui-popup-width='min']) {
			min-inline-size: max(var(--ui-menu-min-inline-size), anchor-size(inline));
		}
	}

	:where([role='group'], [role='none']) {
		display: grid;
	}

	:where(button) {
		display: grid;
		grid-template-columns: var(--ui-icon-size) 1fr var(--ui-icon-size);
		gap: var(--ui-space-2);
		align-items: center;
		margin: 0;
		padding: var(--ui-space-2);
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

		/* The highlight shows focus, whether the keyboard or the pointer moved it. */
		&:where(:focus) {
			outline: none;
		}

		&:where([aria-disabled='true']) {
			opacity: var(--ui-opacity-disabled);
			cursor: not-allowed;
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
