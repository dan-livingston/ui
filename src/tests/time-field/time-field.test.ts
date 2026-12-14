import { describe, expect, it } from 'vitest';
import {
	minutesForKey,
	minutesOf,
	outOfBounds,
	pageStepOf,
	timeOf,
	timeRange,
	timeText
} from '#lib/time-field/time-field.js';

const at = (hours: number, minutes = 0) => hours * 60 + minutes;

describe('minutesOf', () => {
	it.each([
		['00:00', 0],
		['09:05', at(9, 5)],
		['14:30', at(14, 30)],
		['23:59', at(23, 59)]
	])('reads %s as %d minutes after midnight', (time, minutes) => {
		expect(minutesOf(time)).toBe(minutes);
	});

	it.each([undefined, '', '9:05', '24:00', '12:60', '12:30:00', '1230', 'noon', ' 12:30'])(
		'reads no time from %j',
		(time) => {
			expect(minutesOf(time)).toBeUndefined();
		}
	);
});

describe('timeOf', () => {
	it.each([
		[0, '00:00'],
		[at(9, 5), '09:05'],
		[at(23, 59), '23:59']
	])('writes %d minutes after midnight as %s', (minutes, time) => {
		expect(timeOf(minutes)).toBe(time);
	});
});

describe('timeRange', () => {
	it('spans the whole day, with no bounds of its own, without min or max', () => {
		expect(timeRange()).toMatchObject({ min: 0, max: at(23, 59), step: 1, snaps: false });
		expect(timeRange()).not.toHaveProperty('start', expect.anything());
		expect(timeRange()).not.toHaveProperty('end', expect.anything());
	});

	it('takes its bounds from min and max', () => {
		expect(timeRange('09:00', '17:30')).toMatchObject({
			min: at(9),
			max: at(17, 30),
			start: at(9),
			end: at(17, 30)
		});
	});

	it('counts a bound in another form as none', () => {
		expect(timeRange('9am', '25:00')).toMatchObject({
			min: 0,
			max: at(23, 59),
			start: undefined,
			end: undefined
		});
	});

	it('raises a max before min to min, so the range never crosses midnight', () => {
		expect(timeRange('22:00', '02:00')).toMatchObject({ min: at(22), max: at(22), end: at(22) });
	});

	it('snaps to a whole-minute step, lowering max to the last step that fits', () => {
		expect(timeRange('09:00', '17:50', 15)).toMatchObject({
			step: 15,
			snaps: true,
			max: at(17, 45),
			end: at(17, 45)
		});
		expect(timeRange(undefined, undefined, 15).max).toBe(at(23, 45));
	});

	it.each([0, -5, 1.5, NaN])('counts a step of %d as none', (step) => {
		expect(timeRange(undefined, undefined, step)).toMatchObject({ step: 1, snaps: false });
	});
});

describe('outOfBounds', () => {
	it('marks a time outside the bounds given', () => {
		const range = timeRange('09:00', '17:00');

		expect(outOfBounds(at(8, 59), range)).toBe(true);
		expect(outOfBounds(at(9), range)).toBe(false);
		expect(outOfBounds(at(17), range)).toBe(false);
		expect(outOfBounds(at(17, 1), range)).toBe(true);
		expect(outOfBounds(undefined, range)).toBe(false);
	});

	it('marks against a min alone, and a max lowered to the last step', () => {
		expect(outOfBounds(at(8), timeRange('09:00'))).toBe(true);
		expect(outOfBounds(at(23), timeRange('09:00'))).toBe(false);
		expect(outOfBounds(at(17, 50), timeRange(undefined, '17:50', 15))).toBe(true);
	});

	it('marks nothing without bounds, even past the last step of the day', () => {
		expect(outOfBounds(at(23, 59), timeRange())).toBe(false);
		expect(outOfBounds(at(23, 50), timeRange(undefined, undefined, 15))).toBe(false);
	});
});

describe('pageStepOf', () => {
	it.each([
		[undefined, 60],
		[15, 60],
		[45, 90],
		[90, 90]
	])('moves a page an hour, or the fewest steps of %j that reach one', (step, page) => {
		expect(pageStepOf(timeRange(undefined, undefined, step))).toBe(page);
	});
});

describe('minutesForKey', () => {
	const range = timeRange('09:00', '17:00', 15);

	it('steps with the arrows and moves an hour with Page Up and Page Down', () => {
		expect(minutesForKey('ArrowUp', at(10), range)).toBe(at(10, 15));
		expect(minutesForKey('ArrowDown', at(10), range)).toBe(at(9, 45));
		expect(minutesForKey('PageUp', at(10), range)).toBe(at(11));
		expect(minutesForKey('PageDown', at(10), range)).toBe(at(9));
	});

	it('steps by a minute without a step', () => {
		expect(minutesForKey('ArrowUp', at(10, 7), timeRange())).toBe(at(10, 8));
		expect(minutesForKey('PageDown', at(10, 7), timeRange())).toBe(at(9, 7));
	});

	it('moves a time off the steps to the next one', () => {
		expect(minutesForKey('ArrowUp', at(10, 7), range)).toBe(at(10, 15));
		expect(minutesForKey('ArrowDown', at(10, 7), range)).toBe(at(10));
	});

	it('stops at the bounds given, and at the end of the day with only one', () => {
		expect(minutesForKey('PageUp', at(16, 30), range)).toBe(at(17));
		expect(minutesForKey('ArrowDown', at(9), range)).toBe(at(9));
		expect(minutesForKey('ArrowUp', at(23, 59), timeRange('09:00'))).toBe(at(23, 59));
		expect(minutesForKey('ArrowDown', 0, timeRange(undefined, '17:00'))).toBe(0);
	});

	it('wraps around midnight without bounds', () => {
		expect(minutesForKey('ArrowUp', at(23, 59), timeRange())).toBe(0);
		expect(minutesForKey('ArrowDown', 0, timeRange())).toBe(at(23, 59));
		expect(minutesForKey('PageUp', at(23, 30), timeRange())).toBe(at(0, 30));
		expect(minutesForKey('PageDown', at(0, 15), timeRange())).toBe(at(23, 15));
	});

	it('wraps onto the steps, even where they don’t divide the day', () => {
		const quarters = timeRange(undefined, undefined, 15);
		expect(minutesForKey('ArrowUp', at(23, 45), quarters)).toBe(0);
		expect(minutesForKey('ArrowDown', 0, quarters)).toBe(at(23, 45));

		const sevens = timeRange(undefined, undefined, 7);
		expect(minutesForKey('ArrowUp', at(23, 55), sevens)).toBe(0);
		expect(minutesForKey('ArrowDown', 0, sevens)).toBe(at(23, 55));
	});

	it('starts an empty field at min, or midnight', () => {
		expect(minutesForKey('ArrowUp', undefined, range)).toBe(at(9));
		expect(minutesForKey('ArrowDown', undefined, timeRange())).toBe(0);
	});

	it('moves Home and End to the bounds given, and leaves them to the caret otherwise', () => {
		expect(minutesForKey('Home', at(12), range)).toBe(at(9));
		expect(minutesForKey('End', at(12), range)).toBe(at(17));
		expect(minutesForKey('Home', at(12), timeRange())).toBeUndefined();
		expect(minutesForKey('End', at(12), timeRange())).toBeUndefined();
	});

	it('leaves other keys alone', () => {
		expect(minutesForKey('ArrowLeft', at(12), range)).toBeUndefined();
		expect(minutesForKey('a', at(12), range)).toBeUndefined();
	});
});

describe('timeText', () => {
	it.each([
		['en-US', '2:05 PM', '12:05 AM'],
		['en-GB', '14:05', '00:05'],
		['de', '14:05', '00:05'],
		['fr-CA', '14 h 05', '00 h 05'],
		['ko', '오후 2:05', '오전 12:05'],
		['ar-EG', '٢:٠٥ م', '١٢:٠٥ ص'],
		['en-US-u-hc-h23', '14:05', '00:05'],
		['en-US-u-hc-h24', '14:05', '00:05']
	])('writes times on the clock of %s', (locale, afternoon, night) => {
		const { format } = timeText(locale);

		expect(format(at(14, 5))).toBe(afternoon);
		expect(format(at(0, 5))).toBe(night);
	});

	it('writes nothing for no time', () => {
		expect(timeText('en-US').format(undefined)).toBe('');
	});

	it.each([
		'en-US',
		'en-GB',
		'de',
		'fr-CA',
		'ko',
		'ar-EG',
		'ja-JP-u-hc-h11',
		'en-US-u-hc-h24',
		'fa'
	])('reads back every time it writes in %s', (locale) => {
		const { format, parse } = timeText(locale);

		for (let minutes = 0; minutes < 24 * 60; minutes += 7) {
			expect(parse(format(minutes))).toBe(minutes);
		}
	});

	it('reads a day period in any case, with or without dots and spaces', () => {
		const { parse } = timeText('en-US');

		for (const text of ['2:30 PM', '2:30pm', '2:30 p.m.', '2:30 P', '2:30p', ' 2:30  pm ']) {
			expect(parse(text)).toBe(at(14, 30));
		}
		expect(parse('2:30 am')).toBe(at(2, 30));
		expect(parse('12:15 am')).toBe(at(0, 15));
		expect(parse('12:15 pm')).toBe(at(12, 15));
	});

	it('ignores direction marks, as in a time copied from right-to-left text', () => {
		const { parse } = timeText('ar-EG');

		expect(parse('\u200f٢:٣٠ \u200fم')).toBe(at(14, 30));
		expect(parse('٢:٣٠\u061c م')).toBe(at(14, 30));
	});

	it('reads an hour alone, or run together with its minutes', () => {
		const { parse } = timeText('en-US');

		expect(parse('9')).toBe(at(9));
		expect(parse('9 pm')).toBe(at(21));
		expect(parse('930')).toBe(at(9, 30));
		expect(parse('1430')).toBe(at(14, 30));
		expect(parse('0930')).toBe(at(9, 30));
	});

	it('reads the hour on a 24-hour clock without a day period, in any locale', () => {
		expect(timeText('en-US').parse('14:30')).toBe(at(14, 30));
		expect(timeText('en-US').parse('2:30')).toBe(at(2, 30));
		expect(timeText('de').parse('14.30')).toBe(at(14, 30));
		expect(timeText('fr-CA').parse('14:30')).toBe(at(14, 30));
	});

	it('reads ASCII digits and English day periods in a locale with its own', () => {
		expect(timeText('ar-EG').parse('2:30 pm')).toBe(at(14, 30));
		expect(timeText('ko').parse('2:30 PM')).toBe(at(14, 30));
	});

	it('reads no time from a locale’s words for hours and minutes', () => {
		expect(timeText('ko').parse('오후 2시 30')).toBeUndefined();
	});

	it('reads the locale’s day period in a locale on a 24-hour clock', () => {
		expect(timeText('ja').parse('午後2:30')).toBe(at(14, 30));
	});

	it.each([
		'',
		'noon',
		'24:00',
		'12:60',
		'13:00 pm',
		'2:3',
		'2:300',
		'12345',
		'1:2:3',
		'2:30 xm',
		'2:30 pm pm'
	])('reads no time from %j', (text) => {
		expect(timeText('en-US').parse(text)).toBeUndefined();
	});
});
