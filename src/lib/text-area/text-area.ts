import type { ClassValue, HTMLTextareaAttributes } from 'svelte/elements';

/** Attributes TextArea sets on its textarea itself; consumers can't override them. */
type OwnedTextareaAttribute = 'role' | 'value' | 'aria-invalid' | 'children' | `bind:${string}`;

interface TextAreaOwnProps {
	label: string;
	value?: string;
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
	ref?: HTMLTextAreaElement | null;
}

/** Every other attribute, such as `rows`, goes to the textarea, the element that takes focus. */
export interface TextAreaProps
	extends
		TextAreaOwnProps,
		Omit<HTMLTextareaAttributes, OwnedTextareaAttribute | keyof TextAreaOwnProps> {}

/**
 * The text a server render puts inside `<textarea>` for `value`. The HTML parser drops a line break
 * straight after the start tag, and Svelte adds one back only for a static value, so a value that
 * starts with one gets a second. Remove this once Svelte does it for a dynamic value too
 * (https://github.com/sveltejs/svelte/pull/19594): TextArea's server test then sees a third.
 */
export const serverText = (value: string) => (/^\r?\n/.test(value) ? `\n${value}` : value);
