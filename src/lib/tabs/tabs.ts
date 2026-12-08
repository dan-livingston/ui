import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';
import { nextEnabledIndex } from '../list-navigation/list-navigation.js';

export interface TabsItem {
	value: string;
	label: string;
	disabled?: boolean;
}

export type TabsOrientation = 'horizontal' | 'vertical';

/**
 * `automatic` selects a tab as soon as the arrow keys focus it; `manual` waits for Enter or Space,
 * for panels that are slow to show.
 */
export type TabsActivation = 'automatic' | 'manual';

/**
 * The index of the tab `value` names, or of the first enabled tab when it names none or a disabled
 * one; -1 when every tab is disabled.
 */
export function selectedIndex(tabs: readonly TabsItem[], value: string | undefined): number {
	const index = tabs.findIndex((tab) => tab.value === value && !tab.disabled);
	return index === -1 ? nextEnabledIndex(tabs, -1, 1) : index;
}

const steps: Record<TabsOrientation, ReadonlyMap<string, 1 | -1>> = {
	horizontal: new Map([
		['ArrowRight', 1],
		['ArrowLeft', -1]
	]),
	vertical: new Map([
		['ArrowDown', 1],
		['ArrowUp', -1]
	])
};

/**
 * The index of the tab `key` moves focus to from the tab at `from`, skipping disabled tabs and
 * wrapping around the ends, or undefined when the key doesn't move focus. In a horizontal tablist
 * the arrow pointing toward the end of the line moves forward, so `direction` swaps them in
 * right-to-left text.
 */
export function indexForKey(
	tabs: readonly TabsItem[],
	from: number,
	key: string,
	orientation: TabsOrientation,
	direction: string
): number | undefined {
	if (key === 'Home') return nextEnabledIndex(tabs, -1, 1);
	if (key === 'End') return nextEnabledIndex(tabs, -1, -1);
	const step = steps[orientation].get(key);
	if (step === undefined) return undefined;
	const mirrored = orientation === 'horizontal' && direction === 'rtl';
	return nextEnabledIndex(tabs, from, mirrored ? (-step as 1 | -1) : step);
}

/** Attributes Tabs sets on its tablist itself; consumers can't override them. */
type OwnedTablistAttribute =
	'role' | 'aria-orientation' | 'aria-label' | 'children' | `bind:${string}`;

interface TabsOwnProps {
	/**
	 * The tablist's accessible name. Leave it out when the tablist has a visible label, and pass
	 * that label's ID as `aria-labelledby` instead.
	 */
	label?: string;
	/** Tab values must be unique. */
	tabs: TabsItem[];
	/** The selected tab's value. Defaults to the first enabled tab. */
	value?: string;
	orientation?: TabsOrientation;
	activation?: TabsActivation;
	/** Renders a tab's content in place of its label. */
	tab?: Snippet<[TabsItem]>;
	panel: Snippet<[TabsItem]>;
	onchange?: (value: string) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLDivElement | null;
}

/** Every other attribute goes to the tablist. */
export interface TabsProps
	extends
		TabsOwnProps,
		Omit<HTMLAttributes<HTMLDivElement>, OwnedTablistAttribute | keyof TabsOwnProps> {}
