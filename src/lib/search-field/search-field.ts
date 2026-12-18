import type { ClassValue, HTMLInputAttributes } from 'svelte/elements';

/** Attributes SearchField sets on its input itself; consumers can't override them. */
type OwnedInputAttribute =
	'type' | 'role' | 'value' | 'aria-invalid' | 'children' | `bind:${string}`;

interface SearchFieldOwnProps {
	label: string;
	/**
	 * Hides the label from sight while it still names the field for assistive technology. Suits a
	 * field whose place and search icon say what it searches, such as one in an app's header.
	 */
	labelHidden?: boolean;
	value?: string;
	/**
	 * Names the button that clears the field, shown while it holds text. Without it there's no
	 * button, and Escape alone clears the field.
	 */
	clearLabel?: string;
	name?: string;
	form?: string;
	required?: boolean;
	description?: string;
	/** Marks the field invalid and shows this message. It doesn't block submission. */
	error?: string;
	disabled?: boolean;
	readonly?: boolean;
	/** Labels the Enter key of a phone's keyboard, as a native search input's is: Search unless set. */
	enterkeyhint?: HTMLInputAttributes['enterkeyhint'];
	/**
	 * Called with the new value on every edit, when Escape or the clear button empties the field,
	 * and when a form reset restores the value.
	 */
	onchange?: (value: string) => void;
	/** Called with the value when the user presses Enter. In a form, Enter submits it as well. */
	onsearch?: (value: string) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLInputElement | null;
}

/** Every other attribute goes to the input, the element that takes focus. */
export interface SearchFieldProps
	extends
		SearchFieldOwnProps,
		Omit<HTMLInputAttributes, OwnedInputAttribute | keyof SearchFieldOwnProps> {}
