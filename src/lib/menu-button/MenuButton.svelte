<!--
	A button that opens a menu of commands, checkbox items and radio items, following the WAI-ARIA
	menu button pattern: https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/

	As in the APG's example, a click, Enter, Space or Down Arrow opens the menu with focus on its
	first item, and Up Arrow on its last; picking an item or Escape closes it back to the button. The
	menu follows the button, which names it, and opens in the top layer, so no ancestor clips it.
	Disabled items stay focusable, as the APG recommends for menus, so keyboard users can find them;
	they just do nothing.
-->
<script lang="ts">
	import { flushSync } from 'svelte';
	import '../styles/tokens.css';
	import Button from '../button/Button.svelte';
	import { composed, type ElementEvent } from '../events/composed.js';
	import { focusLeft } from '../focus/focusable.js';
	import Menu from '../menu/Menu.svelte';
	import { heldForBrowser, menuIds } from '../menu/menu.js';
	import { createMenuTree } from '../menu/menu-tree.svelte.js';
	import { createPopup } from '../popup/create-popup.js';
	import type { MenuButtonProps } from './menu-button.js';

	let {
		children,
		items,
		checked = $bindable(),
		item: itemSnippet,
		disabled = false,
		onselect,
		oncheckedchange,
		class: className,
		style,
		ref = $bindable(),
		id: idProp,
		onmousedown: consumerOnmousedown,
		onclick: consumerOnclick,
		onkeydown: consumerOnkeydown,
		...rest
	}: MenuButtonProps = $props();

	const id = $props.id();
	const ids = menuIds(id);
	/** The key of the menu the button opens, which no item opens. */
	const top = '';

	let buttonId = $derived(idProp ?? `${id}-button`);
	let checkedValues = $derived(checked ?? []);
	let open = $state(false);
	let root: HTMLDivElement | undefined = $state();

	const tree = createMenuTree({
		root: () => root,
		directed: () => root,
		...ids,
		checked: () => checkedValues,
		commitChecked: (next) => {
			checked = next;
			oncheckedchange?.(next);
		},
		select: (value) => onselect?.(value),
		closeAll: () => close(true),
		isTop: (parent) => parent === top,
		closeTop: () => close(true),
		// No menu lies beside the button's for the arrows to move to.
		arrowOut: () => {}
	});

	function show(focus: 'first' | 'last') {
		open = true;
		tree.openSubmenu(top, focus);
	}

	/** Closes every menu, returning focus to the button when `restoreFocus` is set. */
	function close(restoreFocus: boolean) {
		if (!open) return;
		open = false;
		tree.openPath = [];
		if (restoreFocus) ref?.focus();
		// Hides the menu before Tab's default action runs: Firefox sends that Tab to the body when the
		// menu it leaves hides afterwards. That's Firefox's behaviour; no bug is filed for it.
		flushSync();
	}

	// Safari on macOS doesn't focus a button it presses, so the press would move focus from the open
	// menu to the body, closing it, and the click would open it again. Keeping focus in the menu
	// lets the click close it: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button#clicking_and_focus
	function onmousedown(event: MouseEvent) {
		if (open) event.preventDefault();
	}

	function onclick() {
		if (open) close(true);
		else show('first');
	}

	function onkeydown(event: ElementEvent<KeyboardEvent, HTMLButtonElement>) {
		if (heldForBrowser(event)) return;
		switch (event.key) {
			// Opening here, not on the click these keys make, keeps Space's keyup from landing on the
			// item that takes focus.
			case 'Enter':
			case ' ':
			case 'ArrowDown':
				event.preventDefault();
				show('first');
				return;
			case 'ArrowUp':
				event.preventDefault();
				show('last');
				return;
		}
	}
</script>

<div
	bind:this={root}
	class={['menu-button', className]}
	{style}
	style:--menu-max-block-size="var(--menu-button-max-block-size, var(--ui-listbox-max-block-size))"
	onfocusout={(event) => {
		if (focusLeft(event, event.currentTarget)) close(false);
	}}
>
	<Button
		{...rest}
		bind:ref
		id={buttonId}
		type="button"
		aria-haspopup="menu"
		aria-expanded={open}
		aria-controls={ids.menuId(top)}
		{disabled}
		{...createPopup(ids.menuId(top)).anchor}
		onmousedown={composed(consumerOnmousedown, onmousedown)}
		onclick={composed(consumerOnclick, onclick)}
		onkeydown={composed(consumerOnkeydown, onkeydown)}
	>
		{@render children()}
		<!--
			The chevron sits inline in a line of its own, which the button centres as it does a text
			label's, so the chevron rests on the label's baseline.
		-->
		<span class="chevron-line">
			<svg class="chevron" viewBox="0 0 20 20" aria-hidden="true">
				<path d="M1.3 5.65 10 14.35l8.7-8.7" />
			</svg>
		</span>
	</Button>
	<Menu
		{tree}
		{ids}
		key={top}
		entries={items}
		checked={checkedValues}
		{open}
		placement={{ side: 'bottom', matchWidth: 'min', flipAlign: true }}
		item={itemSnippet}
		aria-labelledby={buttonId}
	/>
</div>

<style>
	/* A grid stretches the button across a root the consumer sizes. */
	:where(.menu-button) {
		display: inline-grid;
	}

	:where(.chevron-line) {
		flex: none;
	}

	/*
		The chevron's ink spans its viewBox's width, 20 units to the text's cap height, centred on the
		cap height, and its 2.6-unit stroke stays near a regular stem's, as Pagination's arrows do.
	*/
	:where(.chevron) {
		inline-size: 1cap;
		block-size: 1cap;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
</style>
