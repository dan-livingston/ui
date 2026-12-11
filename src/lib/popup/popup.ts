export type PopupSide = 'top' | 'bottom' | 'start' | 'end';
export type PopupAlign = 'start' | 'center' | 'end';
/** `exact` sizes the popup to the anchor's inline size; `min` lets it grow larger. */
export type PopupWidth = 'exact' | 'min';

export interface PopupPlacement {
	side?: PopupSide;
	align?: PopupAlign;
	matchWidth?: PopupWidth;
	/**
	 * Lets a popup above or below the anchor also swap its alignment when it doesn't fit along the
	 * anchor, as a menu opened at a point near the viewport's edge does.
	 */
	flipAlign?: boolean;
}

const sideAreas: Record<PopupSide, string> = {
	top: 'self-block-start',
	bottom: 'self-block-end',
	start: 'self-inline-start',
	end: 'self-inline-end'
};

const crossAxis = (side: PopupSide) => (side === 'top' || side === 'bottom' ? 'inline' : 'block');

/**
 * The `position-area` that puts a popup on `side` of its anchor, aligned to `align`.
 *
 * A popup in the top layer is laid out against the viewport, so plain logical keywords would
 * follow the page's direction; the `self-` ones follow the popup's own, inherited from its anchor's
 * subtree, so a popup inside `dir="rtl"` mirrors.
 */
export function positionArea(side: PopupSide, align: PopupAlign): string {
	const axis = crossAxis(side);
	const cross = {
		start: `span-self-${axis}-end`,
		center: 'center',
		end: `span-self-${axis}-start`
	}[align];
	return `${sideAreas[side]} ${cross}`;
}

/** A dashed ident for `anchor-name`, built from an element ID that may hold characters idents can't. */
export function anchorName(id: string): string {
	return `--ui-popup-${id.replace(/[^\w-]/g, '_')}`;
}
