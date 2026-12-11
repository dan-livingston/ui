import type { Snippet } from 'svelte';
import type { ClassValue, HTMLButtonAttributes } from 'svelte/elements';
import type { LabelledItem } from '../list-navigation/list-navigation.js';

export interface SelectOption extends LabelledItem {}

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
