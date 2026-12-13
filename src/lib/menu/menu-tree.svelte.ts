import { flushSync } from 'svelte';
import type { ElementEvent } from '../events/composed.js';
import { focusForKey } from '../list-navigation/focus-for-key.js';
import { arrowSteps, enabledItems, orientedIndex } from '../list-navigation/list-navigation.js';
import { isPrintableKey, typeaheadIndex } from '../list-navigation/typeahead.js';
import {
	checkedAfter,
	hasSubmenu,
	heldForBrowser,
	labelsOf,
	openPathTo,
	opens,
	parentKey,
	type MenuEntry
} from './menu.js';

/** What a component that opens menus tells `createMenuTree` about itself. */
export interface MenuTreeHost {
	/** An element of the component, through whose root node the menus' elements are found. */
	root(): Element | undefined;
	/** The element whose direction, which a consumer's `dir` reaches, steers the arrow keys. */
	directed(): Element | undefined;
	itemId(key: string): string;
	menuId(key: string): string;
	checked(): readonly string[];
	/** Writes changed `checked` values and reports them. */
	commitChecked(next: string[]): void;
	/** Reports picking an item with no submenu. */
	select(value: string): void;
	/** Closes every menu, first moving focus out of them; `key` is the item it leaves from. */
	closeAll(key: string): void;
	/** Whether the item keyed `parent` opens a top menu, one no other menu holds. */
	isTop(parent: string): boolean;
	/** Escape in the top menu opened from the item keyed `parent`. */
	closeTop(parent: string): void;
	/**
	 * A horizontal arrow that leaves the menus: the one pointing toward the end on an item with no
	 * submenu (`1`), or the one pointing toward the start in a top menu (`-1`).
	 */
	arrowOut(entry: MenuEntry, step: 1 | -1): void;
}

export type MenuTree = ReturnType<typeof createMenuTree>;

/** A menu's own items: in it, in a radio group, or beside their submenu, not in that submenu. */
export const itemSelector = [':scope', ':scope > [role="group"]', ':scope > [role="none"]']
	.map((parent) => `${parent} > [role^="menuitem"]`)
	.join(', ');

/** Whether `target` is in `menu` itself, rather than in a submenu nested inside it. */
export const inMenu = (target: EventTarget | null, menu: Element) =>
	(target as Element).closest('[role="menu"]') === menu;

/**
 * Whether a mouse pointed at the element. Handlers listen for moving, not entering: browsers report
 * a pointer entering an element that appears under it, as a menu opened from the keyboard can, and
 * that mustn't move focus out from under the keyboard. A finger dragging through a long menu
 * doesn't point either.
 */
export const fromMouse = (event: PointerEvent) => event.pointerType === 'mouse';

/**
 * The open submenus, the focused item and the keys and pointer moves inside menus, following the
 * WAI-ARIA menu pattern, for a component whose menus each open from an item or from the component
 * itself. Call it while the component initializes.
 */
export function createMenuTree(host: MenuTreeHost) {
	/** The keys of the items whose submenus are open, from the outermost inward. */
	let openPath: string[] = $state([]);
	/** The key of the menu item with focus, which is highlighted whether the keyboard or the pointer moved it. */
	let focusedEntry: string | undefined = $state();

	function element(elementId: string) {
		const tree = host.root()?.getRootNode() as Document | ShadowRoot | undefined;
		return tree?.getElementById(elementId) ?? undefined;
	}

	function focusItem(key: string) {
		flushSync();
		element(host.itemId(key))?.focus();
	}

	/** Opens the menu keyed `key`, closing any off its path, then focuses into it. */
	function openSubmenu(key: string, focus?: 'first' | 'last') {
		openPath = openPathTo(key);
		if (!focus) return;
		flushSync();
		const menuItems = [
			...(element(host.menuId(key))?.querySelectorAll<HTMLElement>(itemSelector) ?? [])
		];
		(focus === 'first' ? menuItems[0] : menuItems.at(-1))?.focus();
	}

	/** Closes the submenu of the item keyed `key`, and any inside it, returning focus to that item. */
	function closeSubmenu(key: string) {
		focusItem(key);
		openPath = openPathTo(key).slice(0, -1);
	}

	function pick(entry: MenuEntry, closeAfter: boolean) {
		if (entry.item.disabled) return;
		if (entry.kind === 'item') {
			if (hasSubmenu(entry.item)) {
				openSubmenu(entry.key, 'first');
				return;
			}
			host.closeAll(entry.key);
			host.select(entry.item.value);
			return;
		}
		if (closeAfter) host.closeAll(entry.key);
		const next = checkedAfter(host.checked(), entry);
		if (next !== undefined) host.commitChecked(next);
	}

	function onkeydown(
		event: ElementEvent<KeyboardEvent, HTMLElement>,
		entries: readonly MenuEntry[]
	) {
		const menu = event.currentTarget;
		// A key in a submenu bubbles up through the menus around it, which find no item of theirs.
		const index = [...menu.querySelectorAll(itemSelector)].indexOf(event.target as Element);
		if (index === -1) return;
		if (heldForBrowser(event)) return;
		const entry = entries[index];
		const parent = parentKey(entry);
		const direction = getComputedStyle(host.directed() ?? menu).direction;
		const step = arrowSteps('horizontal', direction).get(event.key);

		switch (event.key) {
			case 'Enter':
			case ' ':
				event.preventDefault();
				pick(entry, event.key === 'Enter');
				return;
			case 'Escape':
				event.preventDefault();
				if (host.isTop(parent)) host.closeTop(parent);
				else closeSubmenu(parent);
				return;
			case 'Tab':
				// Focus leaves from where the menus opened, so Shift+Tab reaches what comes before it.
				host.closeAll(entry.key);
				return;
		}

		if (step === 1) {
			event.preventDefault();
			if (entry.kind !== 'item' || !hasSubmenu(entry.item)) host.arrowOut(entry, 1);
			else if (!entry.item.disabled) openSubmenu(entry.key, 'first');
			return;
		}

		if (step === -1) {
			event.preventDefault();
			if (host.isTop(parent)) host.arrowOut(entry, -1);
			else closeSubmenu(parent);
			return;
		}

		focusForKey(event, itemSelector, (from, key) =>
			isPrintableKey(event)
				? typeaheadIndex(labelsOf(entries.map((each) => each.item)), key, from)
				: orientedIndex(enabledItems(entries.length), from, key, 'vertical', direction)
		);
	}

	/** Pointing at a menu item focuses it, and opens its submenu if it has one. */
	function onpointermove(event: PointerEvent, entry: MenuEntry) {
		const target = event.currentTarget as HTMLElement;
		if (!fromMouse(event)) return;
		if (target !== document.activeElement) target.focus();
		if (entry.kind === 'item' && opens(entry.item) && !openPath.includes(entry.key)) {
			openSubmenu(entry.key);
		}
	}

	return {
		get openPath() {
			return openPath;
		},
		set openPath(path: string[]) {
			openPath = path;
		},
		get focusedEntry() {
			return focusedEntry;
		},
		focusItem,
		openSubmenu,
		closeSubmenu,
		onkeydown,
		/** The handlers of a menu keyed `key`, holding `entries`. */
		menuHandlers: (key: string, entries: () => readonly MenuEntry[]) => ({
			onkeydown: (event: ElementEvent<KeyboardEvent, HTMLElement>) => onkeydown(event, entries()),
			onfocusin: (event: ElementEvent<FocusEvent, HTMLElement>) => {
				if (inMenu(event.target, event.currentTarget)) openPath = openPathTo(key);
			},
			// Keeps focus on the item the pointer focused, so a click doesn't blur it first.
			onmousedown: (event: MouseEvent) => event.preventDefault()
		}),
		/** The handlers of the item of `entry`. */
		itemHandlers: (entry: MenuEntry) => ({
			onclick: () => pick(entry, true),
			onfocus: () => (focusedEntry = entry.key),
			onblur: () => {
				if (focusedEntry === entry.key) focusedEntry = undefined;
			},
			onpointermove: (event: PointerEvent) => onpointermove(event, entry)
		})
	};
}
