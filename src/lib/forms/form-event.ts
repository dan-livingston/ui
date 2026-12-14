import type { Attachment } from 'svelte/attachments';

/** A control whose `form` property names the form it belongs to. */
export type FormControl = HTMLInputElement | HTMLTextAreaElement | HTMLButtonElement;

/**
 * Calls `handle` with the control and the event each time `type` fires on the control's form, in
 * the capture phase, before the form's own listeners.
 *
 * Listening on the document (or shadow root) rather than the form follows a `form` attribute that
 * changes or names a form rendered later. Neither `reset` nor `submit` crosses shadow boundaries.
 */
export function onFormEvent<T extends FormControl>(
	type: 'reset' | 'submit',
	handle: (control: T, event: Event) => void
): Attachment<T> {
	return (control) => {
		const root = control.getRootNode();
		const listener = (event: Event) => {
			if (event.target === control.form) handle(control, event);
		};

		root.addEventListener(type, listener, true);
		return () => root.removeEventListener(type, listener, true);
	};
}
