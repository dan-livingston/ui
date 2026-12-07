import type { Snippet } from 'svelte';
import type { ClassValue, HTMLInputAttributes } from 'svelte/elements';

export interface ComboboxOption {
	value: string;
	label: string;
	disabled?: boolean;
}

export type ComboboxFilter = (option: ComboboxOption, query: string) => boolean;

export const labelContains: ComboboxFilter = (option, query) =>
	option.label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());

/**
 * Returns the index of the next enabled option after `from` in the direction of `step`,
 * wrapping around the ends, or -1 if every option is disabled.
 * Pass `from` = -1 to start from the edge that `step` points away from.
 */
export function nextEnabledIndex(
	options: readonly ComboboxOption[],
	from: number,
	step: 1 | -1
): number {
	const count = options.length;
	const start = from === -1 && step === -1 ? count : from;

	for (let offset = 1; offset <= count; offset++) {
		const index = (((start + step * offset) % count) + count) % count;
		if (!options[index].disabled) return index;
	}

	return -1;
}

/** Attributes Combobox sets on its input itself; consumers can't override them. */
type OwnedInputAttribute =
	| 'type'
	| 'role'
	| 'autocomplete'
	| 'value'
	| 'aria-autocomplete'
	| 'aria-expanded'
	| 'aria-controls'
	| 'aria-activedescendant'
	| 'aria-invalid'
	| 'children'
	| `bind:${string}`;

interface ComboboxOwnProps {
	label: string;
	/** Option values must be unique. */
	options: ComboboxOption[];
	value?: string;
	name?: string;
	form?: string;
	required?: boolean;
	description?: string;
	/** Marks the field invalid and shows this message. It doesn't block submission. */
	error?: string;
	placeholder?: string;
	disabled?: boolean;
	filter?: ComboboxFilter;
	option?: Snippet<[ComboboxOption]>;
	/** Shown when the query matches no options; receives the query. */
	empty?: Snippet<[string]>;
	onchange?: (value: string | undefined) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLInputElement | null;
}

/** Every other attribute goes to the input. */
export interface ComboboxProps
	extends
		ComboboxOwnProps,
		Omit<HTMLInputAttributes, OwnedInputAttribute | keyof ComboboxOwnProps> {}
