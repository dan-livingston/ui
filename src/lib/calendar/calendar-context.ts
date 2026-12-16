import { getContext, setContext } from 'svelte';
import type { CalendarRange } from './calendar.js';

/**
 * What a component around a calendar asks of it: a range to show, with the text that describes its
 * ends to assistive technology, and what choosing a date does.
 */
export interface CalendarContext {
	/** The dates marked selected, in place of the calendar's value. */
	range?: CalendarRange;
	/**
	 * Dates drawn and described as a range in place of `range`, without being marked selected, such
	 * as the range a second date would make while the user chooses it.
	 */
	preview?: CalendarRange;
	/** Describes the range's first date, such as "Check-in". Without it, nothing does. */
	startLabel?: string;
	/** Describes the range's last date, such as "Check-out". Without it, nothing does. */
	endLabel?: string;
	/**
	 * Takes a date the user chooses, by click, Enter or Space, in place of the calendar's value,
	 * which then changes only with its prop. Without it, choosing a date selects it.
	 */
	choose?: (date: string) => void;
	/**
	 * Runs once the user has chosen a value, after any change it makes, even when nothing changed:
	 * a date in Calendar, the second date in RangeCalendar. A picker closes its dialog here, since
	 * `onchange` doesn't fire for the value chosen again. A component that gives it restores its own
	 * value on a form reset, so a RangeCalendar inside it leaves the reset to it.
	 */
	afterChoose?: () => void;
}

const key = Symbol('calendar context');

/**
 * Gives the calendars inside the calling component what `context()` returns. Call it while the
 * component initializes.
 */
export const setCalendarContext = (context: () => CalendarContext) => {
	setContext(key, context);
};

/** What a component around the calendar asks of it, if any. */
export const getCalendarContext = () => getContext<(() => CalendarContext) | undefined>(key);
