import type { Snippet } from 'svelte';
import type { ClassValue, HTMLInputAttributes } from 'svelte/elements';
import type { LabelledItem } from '../list-navigation/list-navigation.js';
import { textContains } from '../list-navigation/text-match.js';

export interface ComboboxOption extends LabelledItem {}

export type ComboboxFilter = (option: ComboboxOption, query: string) => boolean;

export const labelContains: ComboboxFilter = (option, query) => textContains(option.label, query);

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
	| 'aria-required'
	| 'children'
	| `bind:${string}`;

interface ComboboxOwnProps {
	label: string;
	/** Option values must be unique. */
	options: ComboboxOption[];
	/** The values of the selected options. Unless `multiple`, only the first one counts. */
	value?: string[];
	/**
	 * Lets more than one option be selected at once. Picking an option toggles it and keeps the list
	 * open, and the input holds only the query, with the selected options listed below it.
	 */
	multiple?: boolean;
	/**
	 * Names the button that removes a selected option from a `multiple` combobox, given the option's
	 * label, such as "Remove Bug". Without it, options are removed only from the list.
	 */
	removeButtonLabel?: (label: string) => string;
	name?: string;
	form?: string;
	/**
	 * Blocks submission until an option is selected. A `multiple` combobox, whose input holds only
	 * the query, shows the browser's message as the error.
	 */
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
	onchange?: (value: string[]) => void;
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
