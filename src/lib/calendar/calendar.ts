import type { ClassValue, HTMLTableAttributes } from 'svelte/elements';
import { arrowSteps } from '../list-navigation/list-navigation.js';

/** A day of the week, from 0 for Sunday to 6 for Saturday, as `Date.getDay()` counts them. */
export type CalendarWeekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

interface CalendarDate {
	year: number;
	/** 1 to 12. */
	month: number;
	day: number;
}

const pad = (value: number, length = 2) => String(value).padStart(length, '0');

const isLeap = (year: number) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

const monthLengths = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const daysInMonth = (year: number, month: number) =>
	month === 2 && isLeap(year) ? 29 : monthLengths[month - 1];

/** The date as `YYYY-MM-DD`, the form a native date input's value takes. */
export function isoDate({ year, month, day }: CalendarDate): string {
	return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
}

/** The date a `YYYY-MM-DD` or `YYYY-MM` string names, the 1st for a month, or undefined if none. */
export function parseDate(text: string | undefined): CalendarDate | undefined {
	const match = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(text ?? '');
	if (!match) return undefined;
	const [year, month, day] = match.slice(1).map((part) => (part ? Number(part) : 1));
	if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return undefined;
	return { year, month, day };
}

/** A `Date` at midnight UTC on the date, which formats correctly with `timeZone: 'UTC'`. */
function utc({ year, month, day }: CalendarDate): Date {
	const date = new Date(Date.UTC(2000, month - 1, day));
	// Date.UTC reads years 0 to 99 as 1900 to 1999.
	date.setUTCFullYear(year);
	return date;
}

const fromUtc = (date: Date): CalendarDate => ({
	year: date.getUTCFullYear(),
	month: date.getUTCMonth() + 1,
	day: date.getUTCDate()
});

/** The `YYYY-MM-DD` date `days` days after `date`, or before it when negative. */
export function addDays(date: string, days: number): string {
	const parsed = parseDate(date);
	if (!parsed) return date;
	const moved = utc(parsed);
	moved.setUTCDate(moved.getUTCDate() + days);
	return isoDate(fromUtc(moved));
}

/**
 * The `YYYY-MM-DD` date `months` months after `date`, or before it when negative, on the same day
 * of the month, or the month's last day when it's shorter.
 */
export function addMonths(date: string, months: number): string {
	const parsed = parseDate(date);
	if (!parsed) return date;
	const index = parsed.year * 12 + parsed.month - 1 + months;
	const year = Math.floor(index / 12);
	const month = index - year * 12 + 1;
	return isoDate({ year, month, day: Math.min(parsed.day, daysInMonth(year, month)) });
}

/** The `YYYY-MM` month a `YYYY-MM-DD` date falls in. */
export const monthOf = (date: string) => date.slice(0, 7);

/** The day of the week of a `YYYY-MM-DD` date. */
function weekdayOf(date: string): CalendarWeekday {
	const parsed = parseDate(date);
	return (parsed ? utc(parsed).getUTCDay() : 0) as CalendarWeekday;
}

/**
 * The weeks of a `YYYY-MM` month, each seven `YYYY-MM-DD` dates starting on `firstDay`, with
 * undefined for the days before the month starts and after it ends.
 */
export function monthWeeks(month: string, firstDay: CalendarWeekday): (string | undefined)[][] {
	const parsed = parseDate(month);
	if (!parsed) return [];
	const first = isoDate({ ...parsed, day: 1 });
	const days = daysInMonth(parsed.year, parsed.month);
	const before = (weekdayOf(first) - firstDay + 7) % 7;
	const cells = Array.from({ length: Math.ceil((before + days) / 7) * 7 }, (_, index) => {
		const day = index - before + 1;
		return day >= 1 && day <= days ? isoDate({ ...parsed, day }) : undefined;
	});
	return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}

/** Whether `date` lies within `min` and `max`, either of which may be absent. */
export function inRange(date: string, min?: string, max?: string): boolean {
	return (!min || date >= min) && (!max || date <= max);
}

/** `date` moved within `min` and `max`, either of which may be absent. */
export function clampDate(date: string, min?: string, max?: string): string {
	if (min && date < min) return min;
	if (max && date > max) return max;
	return date;
}

/** The first and last `YYYY-MM-DD` dates of a `YYYY-MM` month. */
export function monthBounds(month: string): [string, string] {
	const parsed = parseDate(month);
	if (!parsed) return [month, month];
	return [
		isoDate({ ...parsed, day: 1 }),
		isoDate({ ...parsed, day: daysInMonth(parsed.year, parsed.month) })
	];
}

/** Whether any day of the `YYYY-MM` month lies within `min` and `max`. */
export function monthInRange(month: string, min?: string, max?: string): boolean {
	const [first, last] = monthBounds(month);
	return (!min || last >= min) && (!max || first <= max);
}

/**
 * The date in a `YYYY-MM` month that takes the grid's one tab stop: the date focus was last on,
 * else the selected date, else today, each only while in the month and, but for the first, within
 * `min` and `max`; else the month's first date within them, or its first date when none is.
 */
export function tabStopDate(
	month: string,
	{ focused, value, today, min, max }: TabStopDates
): string {
	const inMonth = (date: string | undefined): date is string =>
		date !== undefined && monthOf(date) === month;
	if (inMonth(focused)) return focused;
	for (const date of [value, today]) {
		if (inMonth(date) && inRange(date, min, max)) return date;
	}
	const [first, last] = monthBounds(month);
	const firstEnabled = clampDate(first, min, max);
	return firstEnabled >= first && firstEnabled <= last ? firstEnabled : first;
}

interface TabStopDates {
	focused?: string;
	value?: string;
	today?: string;
	min?: string;
	max?: string;
}

/** The `YYYY-MM` month `months` months after `month`, or before it when negative. */
export const addMonthsToMonth = (month: string, months: number) =>
	monthOf(addMonths(`${month}-01`, months));

/** The local date today as `YYYY-MM-DD`. */
export function today(): string {
	const now = new Date();
	return isoDate({ year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() });
}

/**
 * The date a calendar opening on `value`, or else today, focuses: `value` while within `min` and
 * `max`, else today moved within them, else the first date of the month it opens on that is. Today
 * may lie outside them, where the calendar would open on no date to choose.
 */
export function openingDate(value: string | undefined, min?: string, max?: string): string {
	const nearestToday = clampDate(today(), min, max);
	return tabStopDate(monthOf(value ?? nearestToday), { value, today: nearestToday, min, max });
}

const minDate = (a: string, b: string) => (a < b ? a : b);
const maxDate = (a: string, b: string) => (a > b ? a : b);

/** The earlier of two `YYYY-MM-DD` dates, either of which may be absent. */
export const earlierDate = (a?: string, b?: string) => (a && b ? minDate(a, b) : (a ?? b));

/** The later of two `YYYY-MM-DD` dates, either of which may be absent. */
export const laterDate = (a?: string, b?: string) => (a && b ? maxDate(a, b) : (a ?? b));

/** A range of `YYYY-MM-DD` dates, from `start` to `end`, both included. */
export interface CalendarRange {
	start: string;
	end: string;
}

/** Whether the calendar marks `date` selected: within `range` when there is one, else the value. */
export const isSelected = (date: string, value: string | undefined, range?: CalendarRange) =>
	range ? inRange(date, range.start, range.end) : date === value;

/** The ends of `range` that `date` is: its start, its end, both for a range of one day, or none. */
export function rangeEndsAt(date: string, range?: CalendarRange): ('start' | 'end')[] {
	if (!range) return [];
	return [date === range.start && 'start', date === range.end && 'end'].filter(
		(end): end is 'start' | 'end' => end !== false
	);
}

/** Whether `date` lies inside `range`, not at either end, which the calendar shows lighter. */
export const isBetweenEnds = (date: string, range?: CalendarRange) =>
	!!range && date > range.start && date < range.end;

/**
 * The date a key moves focus to from `date`, following the WAI-ARIA date picker grid, or undefined
 * for a key that doesn't move it. `direction`, a computed `direction`, swaps Left and Right in
 * right-to-left text, where the week runs from right to left. Home and End stop at the ends of
 * the month, since the grid leaves the days of the months either side blank.
 */
export function dateForKey(
	date: string,
	{ key, shiftKey }: { key: string; shiftKey: boolean },
	firstDay: CalendarWeekday,
	direction: string
): string | undefined {
	const step = arrowSteps('horizontal', direction).get(key);
	if (step !== undefined) return addDays(date, step);
	const sinceWeekStart = (weekdayOf(date) - firstDay + 7) % 7;
	switch (key) {
		case 'ArrowDown':
			return addDays(date, 7);
		case 'ArrowUp':
			return addDays(date, -7);
		case 'Home':
			return maxDate(addDays(date, -sinceWeekStart), monthBounds(monthOf(date))[0]);
		case 'End':
			return minDate(addDays(date, 6 - sinceWeekStart), monthBounds(monthOf(date))[1]);
		case 'PageDown':
			return addMonths(date, shiftKey ? 12 : 1);
		case 'PageUp':
			return addMonths(date, shiftKey ? -12 : -1);
		default:
			return undefined;
	}
}

const formatter = (locale: string, options: Intl.DateTimeFormatOptions) =>
	new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });

/** Formats dates for `locale`, the way the calendar shows them. */
export function calendarFormat(locale: string) {
	const monthYear = formatter(locale, { month: 'long', year: 'numeric' });
	const fullDate = formatter(locale, { dateStyle: 'full' });
	const dayNumber = formatter(locale, { day: 'numeric' });
	const shortWeekday = formatter(locale, { weekday: 'short' });
	const longWeekday = formatter(locale, { weekday: 'long' });
	const at = (date: string) => utc(parseDate(date) ?? { year: 1970, month: 1, day: 1 });

	return {
		/** A `YYYY-MM` month's name and year, such as "March 2026". */
		month: (month: string) => monthYear.format(at(`${month}-01`)),
		/** A `YYYY-MM-DD` date in full, such as "Sunday, March 1, 2026". */
		date: (date: string) => fullDate.format(at(date)),
		/** A `YYYY-MM-DD` date's day of the month, in the locale's digits. */
		day: (date: string) => dayNumber.format(at(date)),
		/** The days of the week from `firstDay`, each with its short and long name. */
		weekdays: (firstDay: CalendarWeekday) =>
			Array.from({ length: 7 }, (_, index) => {
				// 2023-01-01 was a Sunday.
				const date = at(isoDate({ year: 2023, month: 1, day: 1 + ((firstDay + index) % 7) }));
				return { short: shortWeekday.format(date), long: longWeekday.format(date) };
			})
	};
}

/** Attributes Calendar sets on its grid itself; consumers can't override them. */
type OwnedGridAttribute = 'role' | 'aria-disabled' | 'children' | `bind:${string}`;

interface CalendarOwnProps {
	label: string;
	/** The accessible name of the button that shows the previous month. */
	previousMonthLabel: string;
	/** The accessible name of the button that shows the next month. */
	nextMonthLabel: string;
	/**
	 * The accessible name of a button that shows the same month a year earlier. Without it, there's
	 * no such button, and Shift+Page Up is the only way back a year.
	 */
	previousYearLabel?: string;
	/**
	 * The accessible name of a button that shows the same month a year later. Without it, there's no
	 * such button, and Shift+Page Down is the only way on a year.
	 */
	nextYearLabel?: string;
	/** The selected date, as `YYYY-MM-DD`, the form a native date input's value takes. */
	value?: string;
	/**
	 * The month shown, as `YYYY-MM`. It starts at the month of `value`, or else the current month,
	 * which on the server may differ from the browser's: pass `month` or `value` when rendering on
	 * the server.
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
	name?: string;
	form?: string;
	/** Blocks submission until a date is selected, showing the browser's message as the error. */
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
	ref?: HTMLTableElement | null;
}

/** Every other attribute goes to the grid of dates. */
export interface CalendarProps
	extends
		CalendarOwnProps,
		Omit<HTMLTableAttributes, OwnedGridAttribute | keyof CalendarOwnProps> {}
