import type { Snippet } from 'svelte';
import type { ClassValue, HTMLDialogAttributes } from 'svelte/elements';

/** How many of the dialog's tabbable elements come before focus, and how many after it. */
export interface FocusPosition {
	before: number;
	after: number;
}

/** An element that can take focus from Tab, as `tabOrder` sees it. */
export interface TabCandidate {
	tabIndex: number;
	/** A named radio button's `name`; a group of them is one tab stop. */
	radioGroup?: string;
	checked?: boolean;
}

/**
 * The tab stops among `candidates`, given in document order, in the order Tab visits them: positive
 * `tabindex` first, ascending, then the rest. A radio group is one stop, at its checked radio or,
 * with none checked, its first.
 */
export function tabOrder<T extends TabCandidate>(candidates: T[]): T[] {
	const stops = candidates.filter((candidate) => {
		if (candidate.radioGroup === undefined) return true;
		const group = candidates.filter((other) => other.radioGroup === candidate.radioGroup);
		return (group.find((radio) => radio.checked) ?? group[0]) === candidate;
	});
	const positive = stops
		.filter((stop) => stop.tabIndex > 0)
		.sort((a, b) => a.tabIndex - b.tabIndex);
	return [...positive, ...stops.filter((stop) => stop.tabIndex <= 0)];
}

/**
 * Where Tab moves focus so it cycles within the dialog: the index of the tab stop to focus, or `null`
 * to keep focus where it is because there are none. The dialog moves every Tab itself rather than
 * leaving the ones that stay inside to the browser, since WebKit's own order can differ and leave
 * the dialog: it puts unnamed radios in one group and skips `<video controls>`.
 */
export function nextTabStop(
	{ before, after }: FocusPosition,
	count: number,
	backward: boolean
): number | null {
	if (count === 0) return null;
	if (backward) return before === 0 ? count - 1 : before - 1;
	return after === 0 ? 0 : count - after;
}

/**
 * Attributes Dialog sets on its element itself; consumers can't override them. `open` is its own
 * prop, which opens the dialog as a modal rather than in place, and `role` stays the native
 * `dialog`: an alert dialog is a pattern of its own.
 */
type OwnedDialogAttribute =
	'role' | 'aria-modal' | 'aria-labelledby' | 'children' | `bind:${string}`;

interface DialogOwnProps {
	/** The dialog's title, which also gives it its accessible name. */
	heading: Snippet;
	/** The dialog's content. */
	children: Snippet;
	/** Shown under the heading and linked to the dialog as its accessible description. */
	description?: string;
	/** The accessible name of a close button in the dialog's corner. Without it, there's no such button. */
	closeLabel?: string;
	/** Whether the dialog is shown, as a modal: the rest of the page is inert until it closes. */
	open?: boolean;
	onopenchange?: (open: boolean) => void;
	class?: ClassValue;
	ref?: HTMLDialogElement | null;
}

/** Every other attribute goes to the dialog. */
export interface DialogProps
	extends DialogOwnProps, Omit<HTMLDialogAttributes, OwnedDialogAttribute | keyof DialogOwnProps> {}
