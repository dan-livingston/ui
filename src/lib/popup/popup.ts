export type PopupSide = 'top' | 'bottom' | 'start' | 'end';
export type PopupAlign = 'start' | 'center' | 'end';
/** `exact` sizes the popup to the anchor's inline size; `min` lets it grow larger. */
export type PopupWidth = 'exact' | 'min';

export interface PopupPlacement {
	side?: PopupSide;
	align?: PopupAlign;
	matchWidth?: PopupWidth;
}

const sideAreas: Record<PopupSide, string> = {
	top: 'block-start',
	bottom: 'block-end',
	start: 'inline-start',
	end: 'inline-end'
};

const crossAxis = (side: PopupSide) => (side === 'top' || side === 'bottom' ? 'inline' : 'block');

/** The `position-area` that puts a popup on `side` of its anchor, aligned to `align`. */
export function positionArea(side: PopupSide, align: PopupAlign): string {
	const axis = crossAxis(side);
	const cross = { start: `span-${axis}-end`, center: 'center', end: `span-${axis}-start` }[align];
	return `${sideAreas[side]} ${cross}`;
}

/** A dashed ident for `anchor-name`, built from an element ID that may hold characters idents can't. */
export function anchorName(id: string): string {
	return `--ui-popup-${id.replace(/[^\w-]/g, '_')}`;
}
