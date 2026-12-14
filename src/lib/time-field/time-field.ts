import type { ClassValue, HTMLInputAttributes } from 'svelte/elements';
import { asciiDigits } from '../locale-digits/ascii-digits.js';
import { numberRange, outOfRange, valueForKey, type NumberRange } from '../range/number-range.js';

/** Attributes TimeField sets on its input itself; consumers can't override them. */
type OwnedInputAttribute =
	| 'role'
	| 'type'
	| 'value'
	| 'aria-valuenow'
	| 'aria-valuetext'
	| 'aria-valuemin'
	| 'aria-valuemax'
	| 'aria-invalid'
	| 'children'
	| `bind:${string}`;

interface TimeFieldOwnProps {
	label: string;
	/**
	 * The time, as `HH:MM` on a 24-hour clock, the form a native time input's value takes. Empty
	 * while undefined, as is a value in any other form. The field shows a value outside `min` and
	 * `max` as it is.
	 */
	value?: string;
	/** The earliest time, as `HH:MM`. One in any other form counts as none. */
	min?: string;
	/**
	 * The latest time, as `HH:MM`. One in any other form counts as none, and one before `min` is
	 * raised to it: a range can't cross midnight.
	 */
	max?: string;
	/**
	 * The minutes between times, counted from `min`, or from midnight without one. Given one, a time
	 * the user types snaps to the nearest step when they leave the field; without one, the arrows move
	 * by a minute. One that isn't a positive whole number counts as none.
	 */
	step?: number;
	/**
	 * The BCP 47 language tag whose clock the field shows and reads times in, such as `de` for
	 * `14:30` or `en-US` for `2:30 PM`. A `-u-hc-` extension picks the clock, as in `en-US-u-hc-h23`.
	 */
	locale?: string;
	name?: string;
	form?: string;
	required?: boolean;
	description?: string;
	/** Marks the field invalid and shows this message. It doesn't block submission. */
	error?: string;
	disabled?: boolean;
	/** Called with the new `HH:MM` time, undefined once the field holds none. */
	onchange?: (value: string | undefined) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLInputElement | null;
}

/** Every other attribute goes to the input, the element that takes focus. */
export interface TimeFieldProps
	extends
		TimeFieldOwnProps,
		Omit<HTMLInputAttributes, OwnedInputAttribute | keyof TimeFieldOwnProps> {}

const lastMinute = 23 * 60 + 59;

/** The minutes after midnight an `HH:MM` time names, or undefined if `time` names none. */
export function minutesOf(time: string | undefined): number | undefined {
	const match = time?.match(/^(\d{2}):(\d{2})$/);
	if (!match) return undefined;
	const [hours, minutes] = [Number(match[1]), Number(match[2])];
	return hours < 24 && minutes < 60 ? hours * 60 + minutes : undefined;
}

/** `minutes` after midnight as an `HH:MM` time. */
export const timeOf = (minutes: number) =>
	[Math.floor(minutes / 60), minutes % 60].map((part) => String(part).padStart(2, '0')).join(':');

/** The range a time field moves through, in minutes after midnight. */
export interface TimeRange extends NumberRange {
	min: number;
	max: number;
	/** The `min` given, which Home moves to; undefined without one. */
	start?: number;
	/** The `max` given, lowered to the last step that fits, which End moves to; undefined without one. */
	end?: number;
}

/**
 * The minutes a time field moves through: from `min`, or midnight, to `max`, or the day's last
 * minute, `max` raised to `min` and, with a step, lowered to the last step that fits.
 */
export function timeRange(min?: string, max?: string, step?: number): TimeRange {
	const start = minutesOf(min);
	const given = minutesOf(max);
	const gap = Number.isInteger(step) && step! > 0 ? step : undefined;
	const range = numberRange(start ?? 0, given ?? lastMinute, gap);
	return {
		...range,
		min: range.min!,
		max: range.max!,
		start,
		end: given === undefined ? undefined : range.max
	};
}

/** Whether `minutes` lies outside the bounds the consumer gave, which marks the field invalid. */
export const outOfBounds = (minutes: number | undefined, range: TimeRange) =>
	outOfRange(minutes, { ...range, min: range.start, max: range.end });

/** How far Page Up and Page Down move: an hour, or the fewest whole steps that reach one. */
export const pageStepOf = ({ step }: TimeRange) => Math.ceil(60 / step) * step;

/**
 * The minutes `key` moves a time field to from `minutes`, or undefined when the key doesn't move it.
 * Home and End move only to a bound the consumer gave; without one they move the caret. Without
 * either bound, the day wraps around midnight, as a native time input's does; with one, the field
 * stops at its ends.
 */
export function minutesForKey(
	key: string,
	minutes: number | undefined,
	range: TimeRange
): number | undefined {
	if (key === 'Home') return range.start;
	if (key === 'End') return range.end;
	const pageStep = pageStepOf(range);
	if (range.start !== undefined || range.end !== undefined) {
		return valueForKey(key, minutes, { range, pageStep });
	}
	const unbounded = numberRange(undefined, undefined, range.snaps ? range.step : undefined);
	const next = valueForKey(key, minutes, { range: unbounded, pageStep });
	if (next === undefined) return undefined;
	// The day's steps repeat every `max + step`, so wrapping lands on a step whatever the step.
	const day = range.max + range.step;
	return ((next % day) + day) % day;
}

/** Lowercased, without spaces, dots or direction marks, so `P.M.`, `pm` and `p m` read alike. */
const bare = (text: string) => text.toLocaleLowerCase().replace(/[\s.\p{Cf}]/gu, '');

/**
 * Writes and reads times as typed text in `locale`'s clock, such as `2:30 PM` in `en-US`, `14:30`
 * in `de`, `오후 2:30` in `ko` or `٢:٣٠ م` in `ar-EG`: its hour cycle, separators, day periods and
 * digits.
 */
export function timeText(locale: string) {
	const options = { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' } as const;
	const { hourCycle } = new Intl.DateTimeFormat(locale, options).resolvedOptions();
	// A 24-hour clock pads its hour, which engines otherwise disagree on, as Firefox's `09:15` in `de`,
	// and starts the day at 00 rather than 24, the hour a time typed without a day period is read in.
	const clock = new Intl.DateTimeFormat(
		locale,
		hourCycle === 'h23' || hourCycle === 'h24'
			? { ...options, hour: '2-digit', hourCycle: 'h23' }
			: options
	);
	const twelveHour = new Intl.DateTimeFormat(locale, { ...options, hourCycle: 'h12' });
	const at = (minutes: number) => new Date(Date.UTC(2001, 0, 1, 0, minutes));

	const periodOf = (minutes: number) =>
		bare(twelveHour.formatToParts(at(minutes)).find(({ type }) => type === 'dayPeriod')!.value);
	const periods = new Map([
		[periodOf(60), 'am'],
		[periodOf(13 * 60), 'pm'],
		['am', 'am'],
		['a', 'am'],
		['pm', 'pm'],
		['p', 'pm']
	]);
	const literals = [
		...new Set(
			[clock, twelveHour]
				.flatMap((format) => format.formatToParts(at(13 * 60)))
				.filter(({ type }) => type === 'literal')
				.map(({ value }) => bare(value))
				.filter(Boolean)
		)
	];

	const toAscii = asciiDigits(locale);

	/** The hours and minutes in `runs` of digits, as `2`, `230`, `1430` or `14` and `30`. */
	function hoursAndMinutes(runs: string[]): [number, number] | undefined {
		if (runs.length === 2 && runs[0].length <= 2 && runs[1].length === 2) {
			return [Number(runs[0]), Number(runs[1])];
		}
		if (runs.length !== 1 || runs[0].length > 4) return undefined;
		const [run] = runs;
		return run.length <= 2 ? [Number(run), 0] : [Number(run.slice(0, -2)), Number(run.slice(-2))];
	}

	return {
		/** `minutes` after midnight as text, or `""` for none. */
		format: (minutes: number | undefined): string =>
			// Engines differ in the space before a day period; one kind keeps server and client alike.
			minutes === undefined ? '' : clock.format(at(minutes)).replace(/\s/g, ' '),

		/**
		 * The minutes after midnight typed text names, or undefined if it names none. It takes the
		 * locale's digits or ASCII ones, with any separators, and a day period in the locale's words,
		 * or `am`, `pm`, `a` or `p`, before or after the time. Without one, the hour is read on a
		 * 24-hour clock.
		 */
		parse: (text: string): number | undefined => {
			const ascii = toAscii(text);
			const time = hoursAndMinutes(ascii.match(/\d+/g) ?? []);
			if (!time) return undefined;
			let rest = bare(ascii.replace(/\d+/g, ' '));
			for (const literal of literals) rest = rest.replaceAll(literal, '');
			rest = rest.replaceAll(':', '');
			const period = rest === '' ? undefined : periods.get(rest);
			if (rest !== '' && !period) return undefined;

			const [hours, minutes] = time;
			if (minutes > 59) return undefined;
			if (!period) return hours < 24 ? hours * 60 + minutes : undefined;
			if (hours > 12) return undefined;
			return ((hours % 12) + (period === 'pm' ? 12 : 0)) * 60 + minutes;
		}
	};
}
