import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';
import {
	navigatedIndex,
	toggledValue,
	type LabelledItem
} from '../list-navigation/list-navigation.js';

export interface AccordionItem extends LabelledItem {}

export type AccordionHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

const steps: ReadonlyMap<string, 1 | -1> = new Map([
	['ArrowDown', 1],
	['ArrowUp', -1]
]);

/**
 * The index of the header `key` moves focus to from the header at `from`, skipping disabled
 * headers and wrapping around the ends, or undefined when the key doesn't move focus.
 */
export function indexForKey(
	items: readonly AccordionItem[],
	from: number,
	key: string
): number | undefined {
	return navigatedIndex(items, from, key, steps);
}

/** Whether the expanded `item`'s header can't collapse it, because one panel must stay open. */
export function isLocked(
	item: AccordionItem,
	expanded: readonly string[],
	multiple: boolean,
	collapsible: boolean
): boolean {
	return !multiple && !collapsible && expanded.includes(item.value);
}

/**
 * The expanded values after activating `item`'s header, or undefined when that changes nothing.
 * Unless `multiple`, expanding an item collapses the others.
 */
export function toggled(
	items: readonly AccordionItem[],
	expanded: readonly string[],
	item: AccordionItem,
	multiple: boolean,
	collapsible: boolean
): string[] | undefined {
	if (item.disabled || isLocked(item, expanded, multiple, collapsible)) return undefined;
	if (!multiple && !expanded.includes(item.value)) return [item.value];
	return toggledValue(items, expanded, item);
}

/** Attributes Accordion sets on its root itself; consumers can't override them. */
type OwnedRootAttribute = 'children' | `bind:${string}`;

interface AccordionOwnProps {
	/** Item values must be unique. */
	items: AccordionItem[];
	/** The values of the expanded items. Unless `multiple`, only the first one counts. */
	value?: string[];
	/** Lets more than one panel be expanded at once. */
	multiple?: boolean;
	/**
	 * Lets the expanded panel be collapsed, leaving none expanded. When false, its header is marked
	 * `aria-disabled`. Applies only when `multiple` is false. Every panel starts collapsed unless
	 * `value` names one.
	 */
	collapsible?: boolean;
	/** The level of the heading each header button sits in, to fit the page's outline. */
	headingLevel?: AccordionHeadingLevel;
	/**
	 * Makes each panel a region landmark named by its header. Turn it off where many panels can be
	 * expanded at once, which would crowd the page's landmarks.
	 */
	regions?: boolean;
	/** Renders a header's content in place of its label. */
	header?: Snippet<[AccordionItem]>;
	panel: Snippet<[AccordionItem]>;
	onchange?: (value: string[]) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLDivElement | null;
}

/** Every other attribute goes to the root element. */
export interface AccordionProps
	extends
		AccordionOwnProps,
		Omit<HTMLAttributes<HTMLDivElement>, OwnedRootAttribute | keyof AccordionOwnProps> {}
