import { createAttachmentKey, type Attachment } from 'svelte/attachments';
import '../styles/tokens.css';
import './popup.css';
import { anchorName, positionArea, type PopupPlacement } from './popup.js';

/** The attributes `createPopup(...).anchor` puts on the anchor element. */
export type PopupAnchor = ReturnType<typeof createPopup>['anchor'];

export interface PopupTargetOptions extends PopupPlacement {
	open: boolean;
}

/**
 * Ties popups to an anchor element. Spread `anchor` on the anchor and `target(...)` on each popup:
 * both are plain attributes, so they render on the server and the popup starts closed.
 *
 * The popup opens in the top layer, so no ancestor's overflow or stacking clips it, and CSS anchor
 * positioning places it. The component still owns its look: border, padding and background, or
 * those of `surface.css`, which a popup that lists items opts into.
 *
 * @param id a unique ID, such as one from `$props.id()`
 */
export function createPopup(id: string) {
	const name = anchorName(id);

	return {
		anchor: { 'data-ui-popup-anchor': '', style: `--popup-anchor-name: ${name}` },

		target({ open, side = 'bottom', align = 'start', matchWidth }: PopupTargetOptions) {
			const toggle: Attachment<HTMLElement> = (node) => {
				// An update can land after the component unmounted, and a detached popover throws.
				if (node.isConnected) node.togglePopover(open);
			};

			return {
				popover: 'manual' as const,
				'data-ui-popup': '',
				'data-ui-popup-side': side,
				'data-ui-popup-width': matchWidth,
				style: `--popup-anchor: ${name}; --popup-area: ${positionArea(side, align)}`,
				[createAttachmentKey()]: toggle
			};
		}
	};
}
