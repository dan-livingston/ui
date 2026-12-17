import type { ClassValue, HTMLInputAttributes } from 'svelte/elements';

/** Attributes Checkbox sets on its input itself; consumers can't override them. */
type OwnedInputAttribute =
	'type' | 'role' | 'aria-checked' | 'aria-invalid' | 'children' | `bind:${string}`;

interface CheckboxOwnProps {
	label: string;
	/**
	 * Hides the label from sight, leaving only the box, while it still names the checkbox for
	 * assistive technology. Suits a checkbox whose surroundings say what it's for, such as one per
	 * row of a list.
	 */
	labelHidden?: boolean;
	checked?: boolean;
	/**
	 * Shows the checkbox as partly checked, as a checkbox over a group whose options are only some
	 * of them checked is. Toggling the checkbox clears it.
	 */
	indeterminate?: boolean;
	/** What the form submits under `name` while the checkbox is checked. It submits nothing while unchecked. */
	value?: string;
	name?: string;
	form?: string;
	/** The checkbox must be checked for the form to submit. */
	required?: boolean;
	description?: string;
	/** Marks the checkbox invalid and shows this message. It doesn't block submission. */
	error?: string;
	disabled?: boolean;
	onchange?: (checked: boolean) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLInputElement | null;
}

/** Every other attribute goes to the input, the element that takes focus. */
export interface CheckboxProps
	extends
		CheckboxOwnProps,
		Omit<HTMLInputAttributes, OwnedInputAttribute | keyof CheckboxOwnProps> {}
