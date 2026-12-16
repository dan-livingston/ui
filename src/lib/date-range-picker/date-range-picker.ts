import type { ClassValue, HTMLAttributes } from 'svelte/elements';
import { clampDate, type CalendarRange, type CalendarWeekday } from '../calendar/calendar.js';
import { parseFullDate } from '../date-field/date-text.js';

/** A range of dates, each as `YYYY-MM-DD`, either of which may be missing while the user enters it. */
export interface DateRange {
	start?: string;
	end?: string;
}

/** The two `YYYY-MM-DD` dates in order, earlier first. */
export const ordered = (a: string, b: string): Required<DateRange> =>
	a <= b ? { start: a, end: b } : { start: b, end: a };

/** Whether two ranges hold the same dates. */
export const sameRange = (a: DateRange | undefined, b: DateRange | undefined) =>
	a?.start === b?.start && a?.end === b?.end;

/** The range's dates that name a date, a field missing where its date names none. */
export const validDates = (range: DateRange | undefined): DateRange => ({
	start: parseFullDate(range?.start) ? range?.start : undefined,
	end: parseFullDate(range?.end) ? range?.end : undefined
});

/**
 * The dates the calendar shows selected: while the user has chosen only the first date, `anchor`,
 * from it to `pointed`, the date hovered or focused, kept within `min` and `max`, or to itself
 * without one; else the range's dates that name one, in order, or the one alone.
 */
export function rangeToShow(
	value: DateRange | undefined,
	{ anchor, pointed, min, max }: RangeInProgress = {}
): CalendarRange | undefined {
	if (anchor) return ordered(anchor, clampDate(pointed ?? anchor, min, max));
	const { start, end } = validDates(value);
	if (start && end) return ordered(start, end);
	const only = start ?? end;
	return only ? { start: only, end: only } : undefined;
}

interface RangeInProgress {
	anchor?: string;
	pointed?: string;
	min?: string;
	max?: string;
}

/** Attributes DateRangePicker sets on its group itself; consumers can't override them. */
type OwnedGroupAttribute = 'role' | 'children' | `bind:${string}`;

interface DateRangePickerOwnProps {
	/** Names the range as a whole: the group of its two fields, and the calendar's dialog. */
	label: string;
	startLabel: string;
	endLabel: string;
	/** The accessible name of the button beside the fields that opens the calendar. */
	buttonLabel: string;
	/**
	 * Builds the button's accessible name while the range has both dates, from each in full, such as
	 * "Thursday, March 12, 2026", into "Change dates, Thursday, March 12, 2026 to Sunday, March 15,
	 * 2026". Without it, the button keeps `buttonLabel`.
	 */
	changeButtonLabel?: (start: string, end: string) => string;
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
	/**
	 * Text the calendar shows and announces once the first date is chosen, asking for the second,
	 * such as "Now choose the check-out date". Without it, nothing does.
	 */
	endPrompt?: string;
	/**
	 * The selected range, its dates as `YYYY-MM-DD`, the form a native date input's value takes. The
	 * component replaces the object rather than changing it.
	 */
	value?: DateRange;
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
	 * The BCP 47 language tag whose numeric form the fields show and read dates in, and which names
	 * the calendar's months and days, such as `fr` or `ar-EG`.
	 */
	locale?: string;
	/** The day the calendar's weeks start on, from 0 for Sunday to 6 for Saturday. */
	firstDayOfWeek?: CalendarWeekday;
	startName?: string;
	endName?: string;
	form?: string;
	/** Blocks submission until both dates are entered or selected. */
	required?: boolean;
	description?: string;
	/** Marks both fields invalid and shows this message. It doesn't block submission. */
	error?: string;
	disabled?: boolean;
	onchange?: (value: DateRange) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLDivElement | null;
}

/** Every other attribute goes to the group around the two fields. */
export interface DateRangePickerProps
	extends
		DateRangePickerOwnProps,
		Omit<HTMLAttributes<HTMLDivElement>, OwnedGroupAttribute | keyof DateRangePickerOwnProps> {}
