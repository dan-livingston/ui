import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';

/**
 * The tone of a badge: `neutral` for a plain label, `accent` for one that stands out, and
 * `success`, `warning` and `danger` for a status that is good, needs attention, or is bad.
 */
export type BadgeVariant = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

/**
 * Attributes Badge sets on its element itself; consumers can't override them. `data-variant` is
 * owned too, but `data-*` attributes can't be left out of a type, so `variant` sets it.
 */
type OwnedBadgeAttribute = `bind:${string}`;

interface BadgeOwnProps {
	/** The label. It carries the badge's meaning, so the tone is never the only cue. */
	children: Snippet;
	variant?: BadgeVariant;
	class?: ClassValue;
	ref?: HTMLSpanElement | null;
}

/** Every other attribute goes to the badge's `<span>`. */
export interface BadgeProps
	extends
		BadgeOwnProps,
		Omit<HTMLAttributes<HTMLSpanElement>, OwnedBadgeAttribute | keyof BadgeOwnProps> {}
