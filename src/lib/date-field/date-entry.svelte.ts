import { inRange } from '../calendar/calendar.js';
import type { ElementEvent } from '../events/composed.js';
import type { dateText } from './date-text.js';

/** What a `DateEntry` reads from the component around it, through getters. */
export interface DateEntrySource {
	/** The `YYYY-MM-DD` date the field holds. */
	readonly value: string | undefined;
	/** The form dates are written and read in. */
	readonly dates: ReturnType<typeof dateText>;
	/** The earliest date the field takes. */
	readonly min: string | undefined;
	/** The latest date the field takes. */
	readonly max: string | undefined;
	/** Sets the field's value, as the user changed it. */
	commit(next: string | undefined): void;
}

/**
 * The text of a field the user types a date into. It shows the value in `dates`' form, follows
 * what the user types, and takes the date the text names, within `min` and `max`, when `apply` is
 * called, reverting text that names none.
 */
export class DateEntry {
	readonly #source: DateEntrySource;

	/** The text the field shows. */
	text = $derived.by(() => this.#source.dates.format(this.#source.value));

	constructor(source: DateEntrySource) {
		this.#source = source;
	}

	/** Whether the text differs from the value, written out, as after the user typed. */
	get unfinished(): boolean {
		return this.text !== this.#source.dates.format(this.#source.value);
	}

	/** Takes the text as the value if it names a date in range, clearing it if empty, else reverts it. */
	apply = () => {
		// Untouched text leaves the value alone, even one that names no date and so shows none.
		if (!this.unfinished) return;
		const { dates, min, max } = this.#source;
		if (this.text.trim() === '') this.#source.commit(undefined);
		else {
			const date = dates.parse(this.text);
			if (date && inRange(date, min, max)) this.#source.commit(date);
		}
		this.showValue();
	};

	/** Drops any text the user typed, showing the value. */
	showValue = () => {
		this.text = this.#source.dates.format(this.#source.value);
	};

	oninput = (event: ElementEvent<Event, HTMLInputElement>) => {
		this.text = event.currentTarget.value;
	};

	onkeydown = (event: KeyboardEvent) => {
		// Unfinished text would submit a value the field doesn't show.
		if (event.key === 'Enter' && this.unfinished) {
			event.preventDefault();
			this.apply();
		}
	};
}
