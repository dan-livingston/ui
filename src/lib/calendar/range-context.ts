import { getContext, setContext } from 'svelte';
import type { CalendarRange } from './calendar.js';

/** A range for calendars to show, with the text that describes its ends to assistive technology. */
export interface ShownRange {
	/** The dates marked selected. */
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
}

const key = Symbol('calendar range');

/**
 * Makes the calendars inside the calling component show the range `shown()` returns as selected,
 * in place of their value, as DateRangePicker's does. Call it while the component initializes.
 */
export const showRangeInCalendars = (shown: () => ShownRange) => {
	setContext(key, shown);
};

/** The range a component around the calendar asks it to show, if any. */
export const shownRange = () => getContext<(() => ShownRange) | undefined>(key);
