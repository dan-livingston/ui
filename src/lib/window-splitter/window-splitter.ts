import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';
import { arrowSteps, type Orientation } from '../list-navigation/list-navigation.js';
import { clamp, validBounds, validStep, type Bounds } from '../range/range.js';

/**
 * The splitter's own orientation, as ARIA describes a separator's: a vertical splitter stands
 * between panes side by side, a horizontal one between panes stacked one above the other.
 */
export type WindowSplitterOrientation = Orientation;

/** Attributes WindowSplitter sets on its splitter itself; consumers can't override them. */
type OwnedSplitterAttribute =
	| 'role'
	| 'tabindex'
	| 'aria-valuenow'
	| 'aria-valuemin'
	| 'aria-valuemax'
	| 'aria-orientation'
	| 'aria-controls'
	| 'aria-label'
	| 'children'
	| `bind:${string}`;

interface WindowSplitterOwnProps {
	/**
	 * Names the splitter, and should name the primary pane, as the splitter is announced as that
	 * pane's size. Where the primary pane has a visible heading, a consumer `aria-labelledby`
	 * pointing to it takes over.
	 */
	label: string;
	/** The pane at the start: on the inline start side of a vertical splitter, above a horizontal one. */
	primary: Snippet;
	secondary: Snippet;
	/**
	 * The primary pane's share of the space beside the splitter, as a percentage. Kept within `min`
	 * and `max`; without one, the panes start equal.
	 */
	value?: number;
	/**
	 * The primary pane's smallest share, as a percentage. Enter collapses the pane to it, so leave
	 * it at 0 for a pane that collapses away entirely.
	 */
	min?: number;
	/** The primary pane's largest share, as a percentage. One below `min` is raised to `min`. */
	max?: number;
	/** How far, in percentage points, the arrow keys move the splitter. */
	step?: number;
	orientation?: WindowSplitterOrientation;
	onchange?: (value: number) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLDivElement | null;
}

/** Every other attribute goes to the splitter, the element that takes focus. */
export interface WindowSplitterProps
	extends
		WindowSplitterOwnProps,
		Omit<HTMLAttributes<HTMLDivElement>, OwnedSplitterAttribute | keyof WindowSplitterOwnProps> {}

/**
 * The range the primary pane's share moves through, made valid: a bound that isn't a finite number
 * falls back to its default, both are kept within 0 to 100, and `max` is raised to `min`.
 */
export function splitterRange(low: number, high: number): Bounds {
	const { min, max } = validBounds(low, high);
	return { min: clamp(min, 0, 100), max: clamp(max, 0, 100) };
}

/** `value` kept within `range`; one that isn't a finite number splits the space equally. */
export function splitterValue(value: number | undefined, range: Bounds): number {
	return clamp(Number.isFinite(value) ? value! : 50, range.min, range.max);
}

/** `value` with floating-point noise, such as 0.1 + 0.2 = 0.30000000000000004, dropped. */
const tidy = (value: number) => Number(value.toFixed(10));

interface KeyContext {
	range: Bounds;
	step: number;
	orientation: WindowSplitterOrientation;
	/**
	 * The splitter's computed `direction`. In right-to-left text the primary pane is on the right,
	 * so Left Arrow, which moves a vertical splitter left, grows it.
	 */
	direction: string;
}

/**
 * The value `key` moves the splitter to from `value`, or undefined when the key doesn't move it.
 * The arrows move the splitter on screen, along its own axis only: Left and Right for a vertical
 * splitter, Up and Down for a horizontal one. Home and End give the primary pane its smallest and
 * largest share.
 */
export function valueForKey(
	key: string,
	value: number,
	{ range, step, orientation, direction }: KeyContext
): number | undefined {
	// The splitter moves across its own line: a vertical one along the horizontal axis.
	const axis = orientation === 'vertical' ? 'horizontal' : 'vertical';
	const sign = arrowSteps(axis, direction).get(key);
	if (sign !== undefined) {
		return clamp(tidy(value + sign * validStep(step, 5)), range.min, range.max);
	}
	switch (key) {
		case 'Home':
			return range.min;
		case 'End':
			return range.max;
		default:
			return undefined;
	}
}

/**
 * Where Enter moves the splitter from `value`: a pane larger than its smallest share collapses to
 * it, and a collapsed one returns to `restore`, the position it collapsed from. A pane that
 * started collapsed, with no position to return to, opens to an equal split, kept within `range`.
 */
export function toggleCollapse(value: number, restore: number | undefined, range: Bounds): number {
	if (value !== range.min) return range.min;
	return restore === undefined
		? splitterValue(undefined, range)
		: clamp(restore, range.min, range.max);
}

/**
 * Where Enter will return a collapsed pane to once the splitter moves to `next` from `from`: a
 * move that collapses the pane, landing on its smallest share from elsewhere, remembers where it
 * came from. Any other move keeps `restore`.
 */
export function nextRestore(
	next: number,
	from: number,
	restore: number | undefined,
	range: Bounds
): number | undefined {
	return next === range.min && from !== range.min ? from : restore;
}

/**
 * The value that gives the primary pane `size` pixels out of the `available` pixels the two panes
 * share, to a tenth of a percent, within `range`.
 */
export function valueForSize(size: number, available: number, range: Bounds): number {
	const percent = available > 0 ? (size / available) * 100 : range.min;
	return clamp(Math.round(percent * 10) / 10, range.min, range.max);
}
