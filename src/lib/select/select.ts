import type { Snippet } from 'svelte';
import type { ClassValue, HTMLButtonAttributes } from 'svelte/elements';
import { nextEnabledIndex } from '../list-navigation/list-navigation.js';

export interface SelectOption {
	value: string;
	label: string;
	disabled?: boolean;
}

/** How many options Page Up and Page Down move past. */
const pageSize = 10;

/** The next enabled option from `from` in the direction of `step`, staying put at either end. */
function stepIndex(options: readonly SelectOption[], from: number, step: 1 | -1): number {
	for (let index = from + step; index >= 0 && index < options.length; index += step) {
		if (!options[index].disabled) return index;
	}
	return from;
}

/**
 * The index of the option `key` moves the highlight to from the option at `from`, skipping
 * disabled options without wrapping, or undefined when the key doesn't move it.
 */
export function indexForKey(
	options: readonly SelectOption[],
	from: number,
	key: string
): number | undefined {
	switch (key) {
		case 'ArrowDown':
			return stepIndex(options, from, 1);
		case 'ArrowUp':
			return stepIndex(options, from, -1);
		case 'Home':
			return nextEnabledIndex(options, -1, 1);
		case 'End':
			return nextEnabledIndex(options, -1, -1);
		case 'PageDown':
		case 'PageUp': {
			const step = key === 'PageDown' ? 1 : -1;
			let index = from;
			for (let moved = 0; moved < pageSize; moved++) index = stepIndex(options, index, step);
			return index;
		}
		default:
			return undefined;
	}
}

/**
 * The index of the option typing `query` highlights, starting from the option at `from`, or -1 when
 * no enabled option's label starts with it. Repeating one character cycles through the options
 * that start with it, as a native select does; a longer query stays on the current option while it
 * still matches.
 */
export function typeaheadIndex(
	options: readonly SelectOption[],
	query: string,
	from: number
): number {
	if (query === '') return -1;
	const normalized = query.toLocaleLowerCase();
	const repeated = [...normalized].every((character) => character === normalized[0]);
	const search = repeated ? normalized[0] : normalized;
	const start = repeated ? from + 1 : Math.max(from, 0);
	const count = options.length;

	for (let offset = 0; offset < count; offset++) {
		const option = options[(start + offset) % count];
		if (!option.disabled && option.label.toLocaleLowerCase().startsWith(search)) {
			return (start + offset) % count;
		}
	}
	return -1;
}

/** Whether `event` is a key that types a character, which typeahead searches with. */
export function isPrintableKey(event: KeyboardEvent): boolean {
	return [...event.key].length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
}

/** Attributes Select sets on its button itself; consumers can't override them. */
type OwnedButtonAttribute =
	| 'type'
	| 'role'
	| 'aria-haspopup'
	| 'aria-expanded'
	| 'aria-controls'
	| 'aria-activedescendant'
	| 'aria-invalid'
	| 'aria-required'
	| 'children'
	| `bind:${string}`;

interface SelectOwnProps {
	label: string;
	/** Option values must be unique. */
	options: SelectOption[];
	value?: string;
	name?: string;
	form?: string;
	/** Blocks submission until an option is selected, showing the browser's message as the error. */
	required?: boolean;
	description?: string;
	/** Marks the field invalid and shows this message. It doesn't block submission. */
	error?: string;
	/** Shown in the button while no option is selected. */
	placeholder?: string;
	disabled?: boolean;
	option?: Snippet<[SelectOption]>;
	onchange?: (value: string | undefined) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLButtonElement | null;
}

/** Every other attribute goes to the button. */
export interface SelectProps
	extends SelectOwnProps, Omit<HTMLButtonAttributes, OwnedButtonAttribute | keyof SelectOwnProps> {}
