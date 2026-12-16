import { tick } from 'svelte';
import { monthOf } from '../calendar/calendar.js';
import type { ElementEvent } from '../events/composed.js';
import { dismissOnBackdrop } from '../modal/backdrop.js';
import { createModal } from '../modal/modal.svelte.js';

/**
 * The modal dialog a date field opens a calendar in, from a button beside the field. Attach
 * `modal.attach` to the dialog with `modal`'s and `backdrop`'s handlers, and render the calendar
 * while `open`, binding its `ref` to `grid` and showing `month`. The field learns a date was
 * chosen, to `close` the dialog, through the calendar's context: `afterChoose` in
 * `setCalendarContext`. Create it while the component initializes.
 *
 * The dialog's markup and styles repeat in DatePicker and DateRangePicker rather than living in a
 * component, which a third field to share them would warrant.
 */
export class CalendarDialog {
	open = $state(false);
	/**
	 * The month the calendar opens on, set as it opens. Internal, not bindable: it resets on each
	 * opening, so a binding would have nothing lasting to report.
	 */
	month: string | undefined = $state();
	grid: HTMLTableElement | null | undefined = $state();

	readonly modal: ReturnType<typeof createModal>;

	constructor() {
		const isOpen = () => this.open;
		const setOpen = (next: boolean) => {
			this.open = next;
		};
		this.modal = createModal({
			get open() {
				return isOpen();
			},
			set open(next) {
				setOpen(next);
			}
		});
	}

	/** Closes the dialog as the user would, returning focus to the button that opened it. */
	close = () => {
		this.modal.close();
	};

	/** Opens the dialog from its button with focus on `focusDate`, in its month. */
	show = async (event: ElementEvent<MouseEvent, HTMLButtonElement>, focusDate: string) => {
		// Closing returns focus to what had it on opening, and a click focuses no button in Safari.
		event.currentTarget.focus();
		this.month = monthOf(focusDate);
		this.open = true;
		await tick();
		this.grid?.querySelector<HTMLElement>(`[data-date="${focusDate}"]`)?.focus();
	};

	/** Closes the dialog on a click on its backdrop. */
	readonly backdrop = dismissOnBackdrop(() => this.close());
}
