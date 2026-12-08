/** The center of `element`'s box, in viewport coordinates. */
export function centerOf(element: Element): { x: number; y: number } {
	const { x, y, width, height } = element.getBoundingClientRect();
	return { x: x + width / 2, y: y + height / 2 };
}

/** Whether `element` is what a user sees at its center: not clipped away or covered by another. */
export function isOnTop(element: Element): boolean {
	const { x, y } = centerOf(element);
	return document.elementFromPoint(x, y) === element;
}
