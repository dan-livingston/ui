/** A point in the viewport, as `clientX` and `clientY` give it. */
export interface ViewportPoint {
	x: number;
	y: number;
}

/** Whether `point` lies on `rect`, edges included. */
export const pointIn = (
	point: ViewportPoint,
	rect: Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>
) => point.x >= rect.left && point.x <= rect.right && point.y >= rect.top && point.y <= rect.bottom;
