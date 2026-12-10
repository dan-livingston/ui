import type { ClassValue, HTMLInputAttributes } from 'svelte/elements';

/** Attributes Switch sets on its input itself; consumers can't override them. */
type OwnedInputAttribute =
	'type' | 'role' | 'aria-checked' | 'aria-invalid' | 'children' | `bind:${string}`;

interface SwitchOwnProps {
	label: string;
	checked?: boolean;
	/** What the form submits under `name` while the switch is on. Like a checkbox, it submits nothing while off. */
	value?: string;
	name?: string;
	form?: string;
	/** The switch must be on for the form to submit. */
	required?: boolean;
	description?: string;
	/** Marks the switch invalid and shows this message. It doesn't block submission. */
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
export interface SwitchProps
	extends SwitchOwnProps, Omit<HTMLInputAttributes, OwnedInputAttribute | keyof SwitchOwnProps> {}
