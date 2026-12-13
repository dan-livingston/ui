import type { ClassValue, HTMLInputAttributes } from 'svelte/elements';

/** The kinds of single-line text a text field takes, each an `<input>` type that holds a string. */
export type TextFieldType = 'text' | 'email' | 'password' | 'search' | 'tel' | 'url';

/** Attributes TextField sets on its input itself; consumers can't override them. */
type OwnedInputAttribute = 'role' | 'value' | 'aria-invalid' | 'children' | `bind:${string}`;

interface TextFieldOwnProps {
	label: string;
	value?: string;
	type?: TextFieldType;
	name?: string;
	form?: string;
	required?: boolean;
	description?: string;
	/** Marks the field invalid and shows this message. It doesn't block submission. */
	error?: string;
	disabled?: boolean;
	/**
	 * Called with the new value on every edit, not only once the field loses focus as a native
	 * `change` event is, and when a form reset restores the value.
	 */
	onchange?: (value: string) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLInputElement | null;
}

/** Every other attribute goes to the input, the element that takes focus. */
export interface TextFieldProps
	extends
		TextFieldOwnProps,
		Omit<HTMLInputAttributes, OwnedInputAttribute | keyof TextFieldOwnProps> {}
