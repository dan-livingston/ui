import type { Attachment } from 'svelte/attachments';
import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';
import type { PopupAnchor } from '../popup/create-popup.js';
import type { PopupAlign, PopupSide } from '../popup/popup.js';

export type TooltipSide = PopupSide;
export type TooltipAlign = PopupAlign;

/** The attributes the element the tooltip describes needs. */
export interface TooltipTriggerAttributes extends PopupAnchor {
	'aria-describedby'?: string;
	[key: symbol]: Attachment<HTMLElement>;
}

/** Attributes of your own for the trigger that the tooltip's need to merge with. */
export interface TooltipTriggerOwn {
	'aria-describedby'?: string;
	style?: string;
}

/**
 * Returns the trigger's attributes, with any `aria-describedby` and `style` of your own merged in
 * after the tooltip's. Spread the result on the trigger: `{...trigger({ style: 'margin: 0' })}`.
 */
export type TooltipTrigger = (own?: TooltipTriggerOwn) => TooltipTriggerAttributes;

/** Joins inline styles, skipping empty ones, so later declarations win. */
export const joinStyles = (...styles: (string | undefined)[]) => styles.filter(Boolean).join('; ');

/** `attributes` with the consumer's own `aria-describedby` IDs and `style` appended. */
export function mergeTrigger(
	attributes: TooltipTriggerAttributes,
	own: TooltipTriggerOwn = {}
): TooltipTriggerAttributes {
	const describedBy = [attributes['aria-describedby'], own['aria-describedby']]
		.filter(Boolean)
		.join(' ');
	return {
		...attributes,
		'aria-describedby': describedBy || undefined,
		style: joinStyles(attributes.style, own.style)
	};
}

/**
 * Attributes Tooltip sets on its element itself; consumers can't override them. A tooltip never
 * takes focus, so it drops `tabindex` and `contenteditable` too.
 */
type OwnedTooltipAttribute =
	'role' | 'popover' | 'tabindex' | 'contenteditable' | 'children' | `bind:${string}`;

interface TooltipOwnProps {
	/** The tooltip's content, which becomes the trigger's accessible description. Empty renders no tooltip. */
	text: string;
	/** Renders the trigger, which must be focusable, spreading `trigger()` on it. */
	children: Snippet<[TooltipTrigger]>;
	side?: TooltipSide;
	align?: TooltipAlign;
	/** Milliseconds the pointer rests on the trigger before the tooltip shows. Focus shows it at once. */
	delay?: number;
	class?: ClassValue;
	/** Applied to the tooltip, after the styles that position it. */
	style?: string;
	ref?: HTMLSpanElement | null;
}

/** Every other attribute goes to the tooltip. */
export interface TooltipProps
	extends
		TooltipOwnProps,
		Omit<HTMLAttributes<HTMLSpanElement>, OwnedTooltipAttribute | keyof TooltipOwnProps> {}
