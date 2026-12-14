import type { Attachment } from 'svelte/attachments';
import { onFormEvent, type FormControl } from './form-event.js';

/** Calls `restore` once the control's form has reset, unless the reset was cancelled. */
export function restoreOnReset<T extends FormControl>(
	restore: (control: T) => void
): Attachment<T> {
	return onFormEvent<T>('reset', (control, event) => {
		// `reset` fires before the form clears its fields, so restore once it has.
		setTimeout(() => {
			if (!event.defaultPrevented) restore(control);
		});
	});
}
