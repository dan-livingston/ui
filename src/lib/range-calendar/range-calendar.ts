import type { ClassValue, HTMLTableAttributes } from 'svelte/elements';
import type { CalendarWeekday } from '../calendar/calendar.js';
import type { DateRange } from '../date-range-picker/date-range-picker.js';

/** Attributes RangeCalendar sets on its grid itself; consumers can't override them. */
type OwnedGridAttribute = 'role' | 'aria-disabled' | 'children' | `bind:${string}`;

interface RangeCalendarOwnProps {
	label: string;
	/** Describes the range's first date to assistive technology, such as "Check-in". */
	startLabel?: string;
	/** Describes the range's last date to assistive technology, such as "Check-out". */
	endLabel?: string;
	/** The accessible name of the button that shows the previous month. */
	previousMonthLabel: string;
	/** The accessible name of the button that shows the next month. */
	nextMonthLabel: string;
	/** The accessible name of a button that shows the same month a year earlier. Without it, there's no such button. */
	previousYearLabel?: string;
	/** The accessible name of a button that shows the same month a year later. Without it, there's no such button. */
	nextYearLabel?: string;
	/**
	 * Text the calendar shows and announces once the first date is chosen, asking for the second,
	 * such as "Now choose the check-out date". Without it, nothing does.
	 */
	endPrompt?: string;
	/**
	 * The selected range, its dates as `YYYY-MM-DD`, the form a native date input's value takes. It
	 * changes once the user has chosen both dates. The component replaces the object rather than
	 * changing it.
	 */
	value?: DateRange;
	/**
	 * The month shown, as `YYYY-MM`. It starts at the month of the range's first date, or else the
	 * current month, which on the server may differ from the browser's: pass `month` or `value`
	 * when rendering on the server.
	 */
	month?: string;
	/** The earliest date that can be selected, as `YYYY-MM-DD`. */
	min?: string;
	/** The latest date that can be selected, as `YYYY-MM-DD`. */
	max?: string;
	/** The BCP 47 language tag that names the months and days, such as `fr` or `ar-EG`. */
	locale?: string;
	/** The day each week starts on, from 0 for Sunday to 6 for Saturday. */
	firstDayOfWeek?: CalendarWeekday;
	startName?: string;
	endName?: string;
	form?: string;
	/** Blocks submission until both dates are selected, showing the browser's message as the error. */
	required?: boolean;
	description?: string;
	/** Marks the field invalid and shows this message. It doesn't block submission. */
	error?: string;
	disabled?: boolean;
	onchange?: (value: DateRange) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLTableElement | null;
}

/** Every other attribute goes to the grid of dates. */
export interface RangeCalendarProps
	extends
		RangeCalendarOwnProps,
		Omit<HTMLTableAttributes, OwnedGridAttribute | keyof RangeCalendarOwnProps> {}
