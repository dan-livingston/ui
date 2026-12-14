import type { ClassValue, HTMLInputAttributes } from 'svelte/elements';

/** Attributes PasswordField sets on its input itself; consumers can't override them. */
type OwnedInputAttribute =
	| 'type'
	| 'role'
	| 'value'
	| 'aria-invalid'
	| 'spellcheck'
	| 'autocapitalize'
	| 'autocorrect'
	| 'children'
	| `bind:${string}`;

interface PasswordFieldOwnProps {
	label: string;
	value?: string;
	/**
	 * Whether the password shows as plain text. The show button toggles it. Submitting the form hides
	 * it again, so the browser offers to save it as a password, and so does resetting the form.
	 */
	visible?: boolean;
	/**
	 * Names the toggle button that shows and hides the password, such as "Show password". Without it
	 * there's no button.
	 */
	showLabel?: string;
	/**
	 * Tells password managers what the field holds: `current-password` to sign in, `new-password` to
	 * set one, so they can fill it in or suggest a strong one.
	 */
	autocomplete?: HTMLInputAttributes['autocomplete'];
	name?: string;
	form?: string;
	required?: boolean;
	description?: string;
	/** Marks the field invalid and shows this message. It doesn't block submission. */
	error?: string;
	disabled?: boolean;
	/** Called with the new value on every edit, and when a form reset restores the value. */
	onchange?: (value: string) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLInputElement | null;
}

/** Every other attribute goes to the input, the element that takes focus. */
export interface PasswordFieldProps
	extends
		PasswordFieldOwnProps,
		Omit<HTMLInputAttributes, OwnedInputAttribute | keyof PasswordFieldOwnProps> {}
