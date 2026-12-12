import { getContext, setContext } from 'svelte';
import type { CalendarRange } from './calendar.js';

/** A range for calendars to show, with the text that describes its ends to assistive technology. */
export interface ShownRange {
	range?: CalendarRange;
	/** Describes the range's first date, such as "Check-in". Without it, nothing does. */
	startLabel?: string;
	/** Describes the range's last date, such as "Check-out". Without it, nothing does. */
	endLabel?: string;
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
