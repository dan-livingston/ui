import { tick } from 'svelte';
import { monthOf } from '../calendar/calendar.js';
import type { ElementEvent } from '../events/composed.js';
import { dismissOnBackdrop } from '../modal/backdrop.js';
import { createModal } from '../modal/modal.svelte.js';

/**
 * The modal dialog a date field opens a Calendar in, from a button beside the field. Attach
 * `modal.attach` to the dialog with `modal`'s and `backdrop`'s handlers, render the calendar
 * while `open`, binding its `ref` to `grid`, showing `month`, and with `ongridclick` and
 * `ongridkeydown` as its handlers. Create it while the component initializes.
 *
 * Calendar selects on click, Enter and Space too, but only reports a change of its own value: the
 * field decides in `choose` what a date chosen these ways does, returning whether it could be
 * chosen.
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

	readonly #choose: (date: string) => boolean;

	constructor(choose: (date: string) => boolean) {
		this.#choose = choose;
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

	ongridclick = (event: MouseEvent) => {
		const date = (event.target as HTMLElement).closest<HTMLElement>('[data-date]')?.dataset.date;
		if (date) this.#choose(date);
	};

	ongridkeydown = (event: KeyboardEvent) => {
		if (event.altKey || event.ctrlKey || event.metaKey) return;
		if (event.key !== 'Enter' && event.key !== ' ') return;
		const date = (event.target as HTMLElement).dataset.date;
		if (date && this.#choose(date)) event.preventDefault();
	};

	/** Closes the dialog on a click on its backdrop. */
	readonly backdrop = dismissOnBackdrop(() => this.close());
}
