import type { ElementEvent } from '../events/composed.js';
import { pointIn } from '../geometry/point.js';

type DialogMouseEvent = ElementEvent<MouseEvent, HTMLDialogElement>;

// A click on a modal dialog's backdrop reaches the dialog itself, as does one on its padding, so
// only the point tells them apart.
const onBackdrop = (event: DialogMouseEvent) =>
	event.target === event.currentTarget &&
	!pointIn({ x: event.clientX, y: event.clientY }, event.currentTarget.getBoundingClientRect());

/**
 * Closes a modal `<dialog>` with `close` on a click on its backdrop: use `onpointerdown` and
 * `onclick` as the dialog's handlers. A press that starts inside the dialog, such as one selecting
 * its text, and is released over the backdrop clicks the dialog too, so only a click pressed on the
 * backdrop as well closes it. A click with no press, as from assistive technology, never does.
 */
export function dismissOnBackdrop(close: () => void) {
	let pressedBackdrop = false;
	return {
		onpointerdown: (event: ElementEvent<PointerEvent, HTMLDialogElement>) => {
			pressedBackdrop = onBackdrop(event);
		},
		onclick: (event: DialogMouseEvent) => {
			if (pressedBackdrop && onBackdrop(event)) close();
			pressedBackdrop = false;
		}
	};
}
