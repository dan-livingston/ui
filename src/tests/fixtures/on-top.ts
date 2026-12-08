/** Whether `element` is what a user sees at its center: not clipped away or covered by another. */
export function isOnTop(element: Element): boolean {
	const { x, y, width, height } = element.getBoundingClientRect();
	return document.elementFromPoint(x + width / 2, y + height / 2) === element;
}
