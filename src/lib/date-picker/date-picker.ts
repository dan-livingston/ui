import type { ClassValue, HTMLInputAttributes } from 'svelte/elements';
import { isoDate, parseDate, type CalendarWeekday } from '../calendar/calendar.js';

/** The date a `YYYY-MM-DD` string names, or undefined if it names none, a month included. */
export const parseFullDate = (text: string | undefined) =>
	text?.length === 10 ? parseDate(text) : undefined;

type DateField = 'year' | 'month' | 'day';

const fieldLengths: Record<DateField, number> = { year: 4, month: 2, day: 2 };

/**
 * Writes and reads dates as typed text in `locale`'s numeric form, such as `03/12/2026` in `en-US`,
 * `12.03.2026` in `de` or `٢٠٢٦/٠٣/١٢` in `ar-EG`: the fields in the locale's order, separated as
 * it separates them, in its digits.
 */
export function dateText(locale: string) {
	// 2001-02-03 has a different number in each field, which tells them apart.
	const parts = new Intl.DateTimeFormat(locale, {
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		calendar: 'gregory',
		timeZone: 'UTC'
	}).formatToParts(new Date(Date.UTC(2001, 1, 3)));
	const order = parts
		.map(({ type }) => type)
		.filter((type): type is DateField => type in fieldLengths);
	const numbers = Object.fromEntries(
		Object.entries(fieldLengths).map(([field, length]) => [
			field,
			new Intl.NumberFormat(locale, { minimumIntegerDigits: length, useGrouping: false })
		])
	) as Record<DateField, Intl.NumberFormat>;
	const digits = new Map(
		Array.from({ length: 10 }, (_, digit) => [numbers.day.format(digit).slice(-1), String(digit)])
	);
	const toAscii = (text: string) => [...text].map((char) => digits.get(char) ?? char).join('');

	/** The digit runs `runs`, read as the fields in `fieldOrder`, as a `YYYY-MM-DD` date, or undefined. */
	function dateFrom(runs: string[], fieldOrder: DateField[]): string | undefined {
		const fields = Object.fromEntries(fieldOrder.map((field, index) => [field, runs[index]]));
		if (fields.year.length !== 4 || fields.month.length > 2 || fields.day.length > 2) return;
		const iso = isoDate({
			year: Number(fields.year),
			month: Number(fields.month),
			day: Number(fields.day)
		});
		return parseDate(iso) && iso;
	}

	return {
		/** A `YYYY-MM-DD` date as text, or `""` for no date or one that isn't valid. */
		format(date: string | undefined): string {
			const parsed = parseFullDate(date);
			if (!parsed) return '';
			return parts
				.map(({ type, value }) =>
					type in fieldLengths
						? numbers[type as DateField].format(parsed[type as DateField])
						: value
				)
				.join('');
		},

		/**
		 * The `YYYY-MM-DD` date typed text names, or undefined if it names none. It takes the
		 * locale's order with any separators, a 4-digit year, the locale's digits or ASCII ones, and
		 * also `YYYY-MM-DD` itself.
		 */
		parse: (text: string): string | undefined => {
			const runs = toAscii(text).match(/\d+/g) ?? [];
			if (runs.length !== 3) return undefined;
			return dateFrom(runs, order) ?? dateFrom(runs, ['year', 'month', 'day']);
		}
	};
}

/** Attributes DatePicker sets on its input itself; consumers can't override them. */
type OwnedInputAttribute =
	'type' | 'value' | 'autocomplete' | 'aria-invalid' | 'children' | `bind:${string}`;

interface DatePickerOwnProps {
	label: string;
	/** The accessible name of the button beside the input that opens the calendar. */
	buttonLabel: string;
	/**
	 * Builds the button's accessible name while a date is selected, from the date in full, such as
	 * "Thursday, March 12, 2026", into "Change date, Thursday, March 12, 2026". Without it, the
	 * button keeps `buttonLabel`.
	 */
	changeButtonLabel?: (date: string) => string;
	/** The accessible name of the calendar's button that shows the previous month. */
	previousMonthLabel: string;
	/** The accessible name of the calendar's button that shows the next month. */
	nextMonthLabel: string;
	/** The accessible name of a calendar button that shows the same month a year earlier. Without it, there's no such button. */
	previousYearLabel?: string;
	/** The accessible name of a calendar button that shows the same month a year later. Without it, there's no such button. */
	nextYearLabel?: string;
	/** The text of a button that closes the calendar without a change. Without it, there's no such button. */
	closeLabel?: string;
	/** The selected date, as `YYYY-MM-DD`, the form a native date input's value takes. */
	value?: string;
	/**
	 * The earliest date the user can select or type, as `YYYY-MM-DD`. It doesn't check a `value`
	 * you pass, which submits as it is.
	 */
	min?: string;
	/**
	 * The latest date the user can select or type, as `YYYY-MM-DD`. It doesn't check a `value` you
	 * pass, which submits as it is.
	 */
	max?: string;
	/**
	 * The BCP 47 language tag whose numeric form the input shows and reads dates in, and which
	 * names the calendar's months and days, such as `fr` or `ar-EG`.
	 */
	locale?: string;
	/** The day the calendar's weeks start on, from 0 for Sunday to 6 for Saturday. */
	firstDayOfWeek?: CalendarWeekday;
	name?: string;
	form?: string;
	/** Blocks submission until a date is entered or selected. */
	required?: boolean;
	description?: string;
	/** Marks the field invalid and shows this message. It doesn't block submission. */
	error?: string;
	disabled?: boolean;
	onchange?: (value: string | undefined) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLInputElement | null;
}

/** Every other attribute goes to the input. */
export interface DatePickerProps
	extends
		DatePickerOwnProps,
		Omit<HTMLInputAttributes, OwnedInputAttribute | keyof DatePickerOwnProps> {}
