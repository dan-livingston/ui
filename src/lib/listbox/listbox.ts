import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';
import { toggledValue, valuesIn, type LabelledItem } from '../list-navigation/list-navigation.js';

export interface ListboxOption extends LabelledItem {}

/** `selected` with the `changed` options added when `on` and removed otherwise, in option order. */
function withOption(
	options: readonly ListboxOption[],
	selected: readonly string[],
	changed: readonly ListboxOption[],
	on: boolean
): string[] {
	const values = changed.map((option) => option.value);
	if (on) return valuesIn(options, [...selected, ...values], true);
	return selected.filter((value) => !values.includes(value));
}

/** `selected` with `option` toggled, or unchanged when it's disabled. */
export function toggledValues(
	options: readonly ListboxOption[],
	selected: readonly string[],
	option: ListboxOption
): string[] {
	return option.disabled ? [...selected] : toggledValue(options, selected, option);
}

/** `selected` with every enabled option from index `from` to `to`, either way round, added. */
export function rangeValues(
	options: readonly ListboxOption[],
	selected: readonly string[],
	from: number,
	to: number
): string[] {
	const range = options.slice(Math.min(from, to), Math.max(from, to) + 1);
	return withOption(
		options,
		selected,
		range.filter((option) => !option.disabled),
		true
	);
}

/**
 * `selected` with every enabled option added, or, when every one already is, removed. A disabled
 * option keeps its state either way.
 */
export function allToggledValues(
	options: readonly ListboxOption[],
	selected: readonly string[]
): string[] {
	const enabled = options.filter((option) => !option.disabled);
	const all = enabled.every((option) => selected.includes(option.value));
	return withOption(options, selected, enabled, !all);
}

/** Whether two lists of values hold the same values in the same order. */
export const sameValues = (a: readonly string[], b: readonly string[]) =>
	a.length === b.length && a.every((value, index) => value === b[index]);

/** Attributes Listbox sets on its list itself; consumers can't override them. */
type OwnedListAttribute =
	| 'role'
	| 'tabindex'
	| 'aria-multiselectable'
	| 'aria-activedescendant'
	| 'aria-disabled'
	| 'aria-invalid'
	| 'aria-required'
	| 'children'
	| `bind:${string}`;

interface ListboxOwnProps {
	label: string;
	/** Option values must be unique. */
	options: ListboxOption[];
	/** The values of the selected options. Unless `multiple`, only the first one counts. */
	value?: string[];
	/**
	 * Lets more than one option be selected at once. Space toggles the focused option, and the
	 * arrow keys move focus without changing the selection.
	 */
	multiple?: boolean;
	name?: string;
	form?: string;
	/** Blocks submission until an option is selected, showing the browser's message as the error. */
	required?: boolean;
	description?: string;
	/** Marks the field invalid and shows this message. It doesn't block submission. */
	error?: string;
	disabled?: boolean;
	option?: Snippet<[ListboxOption]>;
	onchange?: (value: string[]) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLUListElement | null;
}

/** Every other attribute goes to the list, the element that takes focus. */
export interface ListboxProps
	extends
		ListboxOwnProps,
		Omit<HTMLAttributes<HTMLUListElement>, OwnedListAttribute | keyof ListboxOwnProps> {}
