import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';
import type { ValuedItem } from '../list-navigation/list-navigation.js';

export interface WizardStep extends Omit<ValuedItem, 'disabled'> {
	/** Shown in the step list and as the heading that names the step's fields. */
	label: string;
}

export type WizardHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** What pressing Next does: submit the form, move to a step, or report a step's invalid fields. */
export type WizardMove =
	{ kind: 'submit' } | { kind: 'go'; index: number } | { kind: 'report'; index: number };

/**
 * What pressing Next on step `current` of `count` does, given which steps hold an invalid field.
 * Before the last step only the current one is checked; on the last every step is, from the
 * first, and the form submits only when none is invalid.
 */
export function nextMove(
	current: number,
	count: number,
	isInvalid: (index: number) => boolean
): WizardMove {
	const last = current === count - 1;
	const checked = last ? Array.from({ length: count }, (_, index) => index) : [current];
	const invalid = checked.find(isInvalid);
	if (invalid !== undefined) return { kind: 'report', index: invalid };
	return last ? { kind: 'submit' } : { kind: 'go', index: current + 1 };
}

/** Attributes Wizard sets on its root itself; consumers can't override them. */
type OwnedRootAttribute = 'children' | `bind:${string}`;

interface WizardOwnProps {
	/** Step values must be unique. */
	steps: WizardStep[];
	/** The current step's value. Defaults to the first step. */
	value?: string;
	/** The level of each step's heading, to fit the page's outline. */
	headingLevel?: WizardHeadingLevel;
	previousLabel: string;
	nextLabel: string;
	/** The label of the last step's button, which submits the form around the wizard. */
	finishLabel: string;
	/**
	 * Read after each step's heading, from its position from 1 and the number of steps, such as
	 * "step 2 of 3", so a screen reader tells the user where they are as focus moves to a step.
	 * Not shown.
	 */
	stepLabel: (position: number, count: number) => string;
	/**
	 * Read after the label of each step before the current one, such as "completed", so assistive
	 * technology tells finished steps from those still to come, as the check beside them shows.
	 * Not shown.
	 */
	completedLabel: string;
	/** A step's fields. Each step stays rendered while hidden, so its fields submit with the form. */
	panel: Snippet<[WizardStep]>;
	onchange?: (value: string) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	ref?: HTMLDivElement | null;
}

/** Every other attribute goes to the root element. */
export interface WizardProps
	extends
		WizardOwnProps,
		Omit<HTMLAttributes<HTMLDivElement>, OwnedRootAttribute | keyof WizardOwnProps> {}
