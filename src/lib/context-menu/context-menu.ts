import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';
import type { LabelledItem } from '../list-navigation/list-navigation.js';
import { clamp } from '../range/range.js';

/**
 * An item that runs a command, reported through `onselect`, or, with `items`, opens a submenu of
 * them instead.
 */
export interface ContextMenuItem extends LabelledItem {
	type?: 'item';
	items?: ContextMenuEntry[];
}

/** An item that turns its value on or off in `checked`. */
export interface ContextMenuCheckbox extends LabelledItem {
	type: 'checkbox';
}

/** One choice of a radio group: picking it puts its value in `checked` in place of the others'. */
export interface ContextMenuRadio extends LabelledItem {}

/** A set of radio items, of which one at a time is checked. */
export interface ContextMenuRadioGroup {
	type: 'radio-group';
	/** Names the group for assistive technology. */
	label?: string;
	items: ContextMenuRadio[];
}

/** A line between groups of items. */
export interface ContextMenuSeparator {
	type: 'separator';
}

/** Anything the menu holds. */
export type ContextMenuEntry =
	ContextMenuItem | ContextMenuCheckbox | ContextMenuRadioGroup | ContextMenuSeparator;

/** An item a user can focus and pick, as the `item` snippet receives it. */
export type ContextMenuLabelledItem = ContextMenuItem | ContextMenuCheckbox | ContextMenuRadio;

/** A point in the viewport, as `clientX` and `clientY` give it. */
export interface ViewportPoint {
	x: number;
	y: number;
}

/**
 * The offsets from the viewport's block-start and inline-start edges, in pixels, that put an
 * element at `point`: in right-to-left text the inline start is the right edge, `viewportWidth`
 * away from the left.
 */
export function pointInsets(point: ViewportPoint, direction: string, viewportWidth: number) {
	return {
		block: point.y,
		inline: direction === 'rtl' ? viewportWidth - point.x : point.x
	};
}

/**
 * Where a menu opened from the keyboard, or from a pointer event with no point over the area,
 * opens: below the inline-start corner of the focused element's `rect`, kept within the viewport,
 * so a tall element's menu doesn't open out of sight.
 */
export function cornerOf(
	rect: Pick<DOMRect, 'left' | 'right' | 'bottom'>,
	direction: string,
	viewport: { width: number; height: number }
): ViewportPoint {
	const x = direction === 'rtl' ? rect.right : rect.left;
	return {
		x: clamp(x, 0, viewport.width),
		y: clamp(rect.bottom, 0, viewport.height)
	};
}

/** Whether `point` lies on `rect`, edges included. */
export const pointIn = (
	point: ViewportPoint,
	rect: Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>
) => point.x >= rect.left && point.x <= rect.right && point.y >= rect.top && point.y <= rect.bottom;

/**
 * Whether `event` asks for a context menu from the keyboard: the Menu key, or Shift+F10, as on
 * Windows and in Linux desktops.
 */
export function opensFromKeyboard(
	event: Pick<KeyboardEvent, 'key' | 'shiftKey' | 'altKey' | 'ctrlKey' | 'metaKey'>
): boolean {
	if (event.altKey || event.ctrlKey || event.metaKey) return false;
	return event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey);
}

/** Attributes ContextMenu sets on its area itself; consumers can't override them. */
type OwnedContextMenuAttribute = 'children' | `bind:${string}`;

interface ContextMenuOwnProps {
	/**
	 * The menu's accessible name, such as "Actions for photo.jpg". A context menu opens from no
	 * element that could name it, so it's required.
	 */
	label: string;
	/** The menu's entries. Values must be unique across the whole menu, submenus included. */
	items: ContextMenuEntry[];
	/** The values of the checked checkbox and radio items. */
	checked?: string[];
	/**
	 * The area the menu opens over, on a right-click, Shift+F10 or the Menu key, and on a long press
	 * where the browser opens context menus that way, as Android's do but Safari on iOS doesn't.
	 */
	children: Snippet;
	/** Renders an item's content in place of its label. */
	item?: Snippet<[ContextMenuLabelledItem]>;
	/**
	 * The area's place in the tab order. It's focusable by default, so keyboard users can open the
	 * menu; pass `-1` when it holds focusable elements of its own, from which the menu opens just
	 * the same.
	 */
	tabindex?: number;
	/** Called with an item's value when the user picks an item with no submenu. */
	onselect?: (value: string) => void;
	oncheckedchange?: (checked: string[]) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLDivElement | null;
}

/** Every other attribute goes to the area. */
export interface ContextMenuProps
	extends
		ContextMenuOwnProps,
		Omit<HTMLAttributes<HTMLDivElement>, OwnedContextMenuAttribute | keyof ContextMenuOwnProps> {}
