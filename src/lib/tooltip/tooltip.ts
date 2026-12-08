import type { Attachment } from 'svelte/attachments';
import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';
import type { PopupAnchor } from '../popup/create-popup.js';
import type { PopupAlign, PopupSide } from '../popup/popup.js';

export type TooltipSide = PopupSide;
export type TooltipAlign = PopupAlign;

/**
 * What the trigger needs: spread it on the element the tooltip describes, before any `style` or
 * `aria-describedby` of your own, which would replace the ones here.
 */
export interface TooltipTrigger extends PopupAnchor {
	'aria-describedby'?: string;
	[key: symbol]: Attachment<HTMLElement>;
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
	/** Renders the trigger, which must be focusable, given the attributes to spread on it. */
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
