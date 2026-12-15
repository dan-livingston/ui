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
	import '../styles/tokens.css';
	import { composed, type ElementEvent } from '../events/composed.js';
	import { focusedIn } from '../focus/focusable.js';
	import Menu from '../menu/Menu.svelte';
	import { menuIds } from '../menu/menu.js';
	import { createMenuTree } from '../menu/menu-tree.svelte.js';
	import { createPopup } from '../popup/create-popup.js';
	import { pointIn, type ViewportPoint } from '../geometry/point.js';
	import {
		cornerOf,
		opensFromKeyboard,
		pointInsets,
		type ContextMenuProps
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
	const ids = menuIds(id);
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
		// No menu lies beside a context menu for the arrows to move to.
		arrowOut: () => {}
	});

	/** Opens the menu at `at`, a point in the viewport, focusing its first item. */
	function openAt(at: ViewportPoint) {
		if (!area || !point) return;
		// Focus returns to what had it inside the area, or else to the area, which can always take
		// it: the element the event came from may be text that can't.
		opener = focusedIn(area) ?? area;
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
	style:--menu-max-block-size="var(--context-menu-max-block-size, var(--ui-listbox-max-block-size))"
	{tabindex}
	oncontextmenu={composed(consumerOncontextmenu, oncontextmenu)}
	onkeydown={composed(consumerOnkeydown, onkeydown)}
	onfocusout={composed(consumerOnfocusout, onfocusout)}
>
	{@render children()}
	<span
		{...createPopup(ids.menuId(top)).anchor}
		class="point"
		popover="manual"
		style:inset-block-start="{insets.block}px"
		style:inset-inline-start="{insets.inline}px"
		bind:this={point}
	></span>
	<Menu
		bind:ref={menuElement}
		{tree}
		{ids}
		key={top}
		entries={items}
		checked={checkedValues}
		{open}
		placement={{ side: 'bottom', flipAlign: true }}
		item={itemSnippet}
		aria-label={label}
	/>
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
</style>
