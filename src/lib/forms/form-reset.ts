import type { Attachment } from 'svelte/attachments';

/** A control whose `form` property names the form it belongs to. */
type FormControl = HTMLInputElement | HTMLButtonElement;

/**
 * Calls `restore` once the control's form has reset, unless the reset was cancelled.
 *
 * Listening on the document (or shadow root) rather than the form follows a `form` attribute that
 * changes or names a form rendered later. `reset` doesn't cross shadow boundaries.
 */
export function restoreOnReset<T extends FormControl>(
	restore: (control: T) => void
): Attachment<T> {
	return (control) => {
		const root = control.getRootNode();
		const onreset = (event: Event) => {
			if (event.target !== control.form) return;
			// `reset` fires before the form clears its fields, so restore once it has.
			setTimeout(() => {
				if (!event.defaultPrevented) restore(control);
			});
		};

		root.addEventListener('reset', onreset, true);
		return () => root.removeEventListener('reset', onreset, true);
	};
}
