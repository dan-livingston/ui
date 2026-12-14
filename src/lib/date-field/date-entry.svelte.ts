import { inRange } from '../calendar/calendar.js';
import { TextEntry } from '../forms/text-entry.svelte.js';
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
 * The text of a field the user types a date into, in `dates`' form, taking a typed date only
 * within `min` and `max`.
 */
export class DateEntry extends TextEntry<string> {
	constructor(source: DateEntrySource) {
		super({
			get value() {
				return source.value;
			},
			format: (date) => source.dates.format(date),
			parse: (text) => {
				const date = source.dates.parse(text);
				return date && inRange(date, source.min, source.max) ? date : undefined;
			},
			commit: (next) => source.commit(next)
		});
	}
}
