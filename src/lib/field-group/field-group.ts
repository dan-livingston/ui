import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';

/**
 * How the fields sit: `stack`, one under another, or `columns`, side by side in columns at least
 * a field's minimum width that wrap to fit the space.
 */
export type FieldGroupLayout = 'stack' | 'columns';

/**
 * The root is a `<fieldset>` with a legend and a `<div>` without one, so this names either for the
 * API reference.
 */
type HTMLFieldGroupAttributes = HTMLAttributes<HTMLElement>;

/** Attributes FieldGroup sets on its element itself; consumers can't override them. */
type OwnedFieldGroupAttribute = `bind:${string}`;

interface FieldGroupOwnProps {
	/**
	 * The fields, each a grid item. A field spans the whole row in the `columns` layout with
	 * `style="grid-column: 1 / -1"`, as a description's TextArea might.
	 */
	children: Snippet;
	layout?: FieldGroupLayout;
	/**
	 * Names the group. With a legend, the group is a `<fieldset>`, which a screen reader announces
	 * by it as focus enters; without, a `<div>` with no role.
	 */
	legend?: string;
	/** A row of buttons after the fields, such as Cancel and Submit, at the end of the line. */
	actions?: Snippet;
	class?: ClassValue;
	ref?: HTMLElement | null;
}

/** Every other attribute goes to the group's element. */
export interface FieldGroupProps
	extends
		FieldGroupOwnProps,
		Omit<HTMLFieldGroupAttributes, OwnedFieldGroupAttribute | keyof FieldGroupOwnProps> {}
