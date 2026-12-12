/** A pointer event as Svelte hands it to a handler on an element. */
type PointerOn = PointerEvent & { currentTarget: EventTarget & Element };

/**
 * Starts a drag from a press of the primary button on the event's element, which then keeps
 * getting the pointer's moves until it's released, wherever it goes. Returns whether it started.
 */
export function startDrag(event: PointerOn, focusTarget: HTMLElement | null | undefined): boolean {
	if (event.button !== 0) return false;
	// The press's own focus change would move focus off `focusTarget`, and a drag would select
	// text, so cancel both and focus it by hand.
	event.preventDefault();
	focusTarget?.focus();
	event.currentTarget.setPointerCapture(event.pointerId);
	return true;
}

/** The box inside `element`'s border, in viewport coordinates, where a dragged thumb is positioned. */
export function innerBox(element: Element) {
	const box = element.getBoundingClientRect();
	const left = box.left + element.clientLeft;
	const top = box.top + element.clientTop;
	return { left, top, right: left + element.clientWidth, bottom: top + element.clientHeight };
}

/** Whether `event` is a move of a pointer a drag started with `startDrag` holds. */
export const isDragging = (event: PointerOn) =>
	event.currentTarget.hasPointerCapture(event.pointerId);
