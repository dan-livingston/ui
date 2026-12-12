import type { ClassValue, HTMLInputAttributes } from 'svelte/elements';
import type { CalendarWeekday } from '../calendar/calendar.js';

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
