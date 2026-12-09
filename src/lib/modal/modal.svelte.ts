import type { Attachment } from 'svelte/attachments';
import type { ElementEvent } from '../events/composed.js';
import { nextTabStop, tabOrder, type FocusPosition } from './tab-order.js';

/** The open state a modal follows, and writes back when it closes itself. */
export interface ModalState {
	open: boolean;
	onopenchange?: (open: boolean) => void;
}

const tabbableSelector =
	'a[href], area[href], button, input, select, textarea, iframe, summary, audio[controls], video[controls], [tabindex], [contenteditable]';

// Without a tabindex attribute, everything the selector matches is in the tab order, though the
// tabIndex property can say -1: for an editable region, as the HTML spec has it, and in WebKit for
// <video controls>.
const inTabOrder = (element: HTMLElement) =>
	!element.hasAttribute('tabindex') || element.tabIndex >= 0;

function tabStops(root: HTMLDialogElement) {
	const candidates = [...root.querySelectorAll<HTMLElement>(tabbableSelector)]
		.filter(
			(element) =>
				inTabOrder(element) &&
				!element.matches(':disabled') &&
				!element.closest('[inert]') &&
				element.checkVisibility({ visibilityProperty: true })
		)
		.map((element) => {
			const radio = element instanceof HTMLInputElement && element.type === 'radio';
			return {
				element,
				tabIndex: element.tabIndex,
				radioGroup: radio && element.name ? element.name : undefined,
				checked: radio && element.checked
			};
		});
	return tabOrder(candidates).map(({ element }) => element);
}

/** Where focus sits among the tab stops; off them, as on the dialog itself, by document position. */
function positionOf(focused: Node, stops: HTMLElement[]): FocusPosition {
	const index = stops.indexOf(focused as HTMLElement);
	if (index >= 0) return { before: index, after: stops.length - 1 - index };
	const after = stops.filter((stop) =>
		Boolean(focused.compareDocumentPosition(stop) & Node.DOCUMENT_POSITION_FOLLOWING)
	).length;
	return { before: stops.length - after, after };
}

/**
 * Drives a native `<dialog>` as a modal from `state.open`. Attach `attach` to the dialog and use
 * `onclose` and `onkeydown` as its handlers; `close` closes it as the user would.
 *
 * `showModal()` makes the rest of the page inert, moves focus inside, closes on Escape and returns
 * focus to where it was. Tab is moved here, so it cycles within the dialog rather than leaving for
 * the browser's own controls. Call it while the component initializes.
 */
export function createModal(state: ModalState) {
	// Its own handle on the element: a component's `ref` follows whatever the parent passes.
	let dialog = $state<HTMLDialogElement>();

	$effect(() => {
		if (!dialog) return;
		if (state.open && !dialog.open) dialog.showModal();
		else if (!state.open && dialog.open) dialog.close();
	});

	// Closes the element before reporting, so focus the consumer moves in onopenchange stays put
	// rather than giving way to the browser returning it to the opener.
	function close() {
		state.open = false;
		dialog?.close();
		state.onopenchange?.(false);
	}

	const attach: Attachment<HTMLDialogElement> = (node) => {
		dialog = node;
	};

	return {
		attach,
		close,

		// Escape and a form with method="dialog" close the dialog natively. The close event comes a
		// task later, so a dialog closed by its own prop, or opened again since, is already in step.
		onclose: () => {
			if (state.open && !dialog?.open) close();
		},

		onkeydown: (event: ElementEvent<KeyboardEvent, HTMLDialogElement>) => {
			if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) return;
			const stops = tabStops(event.currentTarget);
			const position = positionOf(event.target as Node, stops);
			const target = nextTabStop(position, stops.length, event.shiftKey);
			event.preventDefault();
			if (target !== null) stops[target].focus();
		}
	};
}
