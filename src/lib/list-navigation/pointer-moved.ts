/**
 * Whether a `pointermove` comes from the pointer moving. WebKit also fires one, with no movement,
 * when a list scrolls under a resting pointer, which would pull a highlight the keys just scrolled
 * to back under the pointer.
 */
export const pointerMoved = (event: Pick<PointerEvent, 'movementX' | 'movementY'>) =>
	event.movementX !== 0 || event.movementY !== 0;
