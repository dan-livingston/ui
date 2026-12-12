import { describe, expect, it, onTestFinished } from 'vitest';
import {
	addDays,
	addMonths,
	addMonthsToMonth,
	calendarFormat,
	clampDate,
	dateForKey,
	earlierDate,
	inRange,
	isBetweenEnds,
	isSelected,
	laterDate,
	monthBounds,
	monthInRange,
	monthOf,
	monthWeeks,
	openingDate,
	parseDate,
	rangeEndsAt,
	tabStopDate,
	today
} from '#lib/calendar/calendar.js';
import { setClock } from '../fixtures/clock.js';

const key = (name: string, shiftKey = false) => ({ key: name, shiftKey });

describe('parseDate', () => {
	it('reads a date and a month, which falls on its first day', () => {
		expect(parseDate('2026-03-15')).toEqual({ year: 2026, month: 3, day: 15 });
		expect(parseDate('2026-03')).toEqual({ year: 2026, month: 3, day: 1 });
	});

	it.each(['', '2026-13-01', '2026-00-10', '2026-02-29', '2026-04-31', '2026-3-1', 'March'])(
		'rejects %j',
		(text) => {
			expect(parseDate(text)).toBeUndefined();
		}
	);

	it('accepts February 29th in a leap year only', () => {
		expect(parseDate('2024-02-29')).toEqual({ year: 2024, month: 2, day: 29 });
		expect(parseDate('2100-02-29')).toBeUndefined();
		expect(parseDate('2000-02-29')).toEqual({ year: 2000, month: 2, day: 29 });
	});

	it('rejects undefined', () => {
		expect(parseDate(undefined)).toBeUndefined();
	});
});

describe('addDays', () => {
	it('crosses month and year ends either way', () => {
		expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
		expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
		expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
		expect(addDays('2024-03-01', -1)).toBe('2024-02-29');
		expect(addDays('2026-03-04', -7)).toBe('2026-02-25');
	});

	it('keeps four-digit years below 100', () => {
		expect(addDays('0099-12-31', 1)).toBe('0100-01-01');
	});

	it('leaves an invalid date as it is', () => {
		expect(addDays('nope', 1)).toBe('nope');
	});
});

describe('addMonths', () => {
	it('keeps the day, or ends on the last day of a shorter month', () => {
		expect(addMonths('2026-01-15', 1)).toBe('2026-02-15');
		expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
		expect(addMonths('2024-01-31', 1)).toBe('2024-02-29');
		expect(addMonths('2026-03-31', -1)).toBe('2026-02-28');
	});

	it('crosses years either way', () => {
		expect(addMonths('2026-12-10', 1)).toBe('2027-01-10');
		expect(addMonths('2026-01-10', -1)).toBe('2025-12-10');
		expect(addMonths('2024-02-29', 12)).toBe('2025-02-28');
		expect(addMonths('2026-05-10', -12)).toBe('2025-05-10');
	});

	it('leaves an invalid date as it is', () => {
		expect(addMonths('nope', 1)).toBe('nope');
	});

	it('moves a month by months', () => {
		expect(addMonthsToMonth('2026-12', 1)).toBe('2027-01');
		expect(addMonthsToMonth('2026-01', -1)).toBe('2025-12');
	});
});

describe('monthWeeks', () => {
	it('lays a month out in weeks from Sunday, padded at both ends', () => {
		// March 2026 starts on a Sunday and has 31 days.
		const weeks = monthWeeks('2026-03', 0);

		expect(weeks).toHaveLength(5);
		expect(weeks[0]).toEqual([
			'2026-03-01',
			'2026-03-02',
			'2026-03-03',
			'2026-03-04',
			'2026-03-05',
			'2026-03-06',
			'2026-03-07'
		]);
		expect(weeks[4]).toEqual([
			'2026-03-29',
			'2026-03-30',
			'2026-03-31',
			undefined,
			undefined,
			undefined,
			undefined
		]);
	});

	it('starts each week on the day given', () => {
		const weeks = monthWeeks('2026-03', 1);

		expect(weeks).toHaveLength(6);
		expect(weeks[0]).toEqual([
			undefined,
			undefined,
			undefined,
			undefined,
			undefined,
			undefined,
			'2026-03-01'
		]);
		expect(weeks[1][0]).toBe('2026-03-02');
		expect(weeks[5][1]).toBe('2026-03-31');
	});

	it('fits a February that starts on the week start in four weeks', () => {
		// February 2026 starts on a Sunday and has 28 days.
		const weeks = monthWeeks('2026-02', 0);

		expect(weeks).toHaveLength(4);
		expect(weeks[3][6]).toBe('2026-02-28');
	});

	it('gives nothing for an invalid month', () => {
		expect(monthWeeks('nope', 0)).toEqual([]);
	});
});

describe('ranges', () => {
	it('checks a date against either bound, or none', () => {
		expect(inRange('2026-03-10', '2026-03-10', '2026-03-20')).toBe(true);
		expect(inRange('2026-03-20', '2026-03-10', '2026-03-20')).toBe(true);
		expect(inRange('2026-03-09', '2026-03-10')).toBe(false);
		expect(inRange('2026-03-21', undefined, '2026-03-20')).toBe(false);
		expect(inRange('2026-03-21')).toBe(true);
	});

	it('clamps a date to the bounds', () => {
		expect(clampDate('2026-03-01', '2026-03-10', '2026-03-20')).toBe('2026-03-10');
		expect(clampDate('2026-03-31', '2026-03-10', '2026-03-20')).toBe('2026-03-20');
		expect(clampDate('2026-03-15', '2026-03-10', '2026-03-20')).toBe('2026-03-15');
		expect(clampDate('2026-03-15')).toBe('2026-03-15');
	});

	it('finds the first and last days of a month', () => {
		expect(monthBounds('2026-02')).toEqual(['2026-02-01', '2026-02-28']);
		expect(monthBounds('2024-02')).toEqual(['2024-02-01', '2024-02-29']);
		expect(monthBounds('nope')).toEqual(['nope', 'nope']);
	});

	it('counts a month in range when any of its days is', () => {
		expect(monthInRange('2026-02', '2026-02-28')).toBe(true);
		expect(monthInRange('2026-02', '2026-03-01')).toBe(false);
		expect(monthInRange('2026-04', undefined, '2026-04-01')).toBe(true);
		expect(monthInRange('2026-04', undefined, '2026-03-31')).toBe(false);
		expect(monthInRange('2026-04')).toBe(true);
	});

	it('takes the month of a date', () => {
		expect(monthOf('2026-03-15')).toBe('2026-03');
	});
});

describe('today', () => {
	it('gives the local date, not the UTC one', () => {
		const zone = process.env.TZ;
		process.env.TZ = 'Pacific/Kiritimati';
		setClock(new Date('2026-03-01T12:00Z'));
		onTestFinished(() => {
			if (zone === undefined) delete process.env.TZ;
			else process.env.TZ = zone;
		});

		// Kiritimati is 14 hours ahead of UTC, so it's already the next day there.
		expect(today()).toBe('2026-03-02');
	});
});

describe('tabStopDate', () => {
	const month = '2026-03';

	it('takes the date focus was last on, then the selected date, then today', () => {
		const dates = { focused: '2026-03-20', value: '2026-03-12', today: '2026-03-05' };
		expect(tabStopDate(month, dates)).toBe('2026-03-20');
		expect(tabStopDate(month, { ...dates, focused: undefined })).toBe('2026-03-12');
		expect(tabStopDate(month, { ...dates, focused: undefined, value: undefined })).toBe(
			'2026-03-05'
		);
		expect(tabStopDate(month, {})).toBe('2026-03-01');
	});

	it('skips dates in other months', () => {
		const dates = { focused: '2026-04-20', value: '2026-02-12', today: '2026-05-05' };
		expect(tabStopDate(month, dates)).toBe('2026-03-01');
	});

	it('skips a selected date or today outside min and max, but not one focus was on', () => {
		const range = { min: '2026-03-10', max: '2026-03-20' };
		expect(tabStopDate(month, { ...range, value: '2026-03-05' })).toBe('2026-03-10');
		expect(tabStopDate(month, { ...range, today: '2026-03-25' })).toBe('2026-03-10');
		expect(tabStopDate(month, { ...range, focused: '2026-03-05' })).toBe('2026-03-05');
	});

	it('takes the first day of a month wholly outside min and max', () => {
		expect(tabStopDate(month, { max: '2026-02-20' })).toBe('2026-03-01');
		expect(tabStopDate(month, { min: '2026-04-20' })).toBe('2026-03-01');
	});
});

describe('earlierDate and laterDate', () => {
	it('take the earlier or later of two dates, either of which may be absent', () => {
		expect(earlierDate('2026-03-12', '2026-03-15')).toBe('2026-03-12');
		expect(earlierDate('2026-03-15', '2026-03-12')).toBe('2026-03-12');
		expect(laterDate('2026-03-12', '2026-03-15')).toBe('2026-03-15');
		expect(laterDate('2026-03-15', '2026-03-12')).toBe('2026-03-15');
		expect(laterDate(undefined, '2026-03-12')).toBe('2026-03-12');
		expect(earlierDate('2026-03-12', undefined)).toBe('2026-03-12');
		expect(laterDate()).toBeUndefined();
	});
});

describe('isSelected', () => {
	const range = { start: '2026-03-12', end: '2026-03-15' };

	it('selects the value without a range', () => {
		expect(isSelected('2026-03-12', '2026-03-12')).toBe(true);
		expect(isSelected('2026-03-13', '2026-03-12')).toBe(false);
	});

	it('selects every date in a range, ends included, in place of the value', () => {
		expect(
			['2026-03-11', '2026-03-12', '2026-03-14', '2026-03-15', '2026-03-16'].map((date) =>
				isSelected(date, '2026-03-20', range)
			)
		).toEqual([false, true, true, true, false]);
		expect(isSelected('2026-03-20', '2026-03-20', range)).toBe(false);
	});
});

describe('rangeEndsAt', () => {
	it('names the ends of the range a date is', () => {
		const range = { start: '2026-03-12', end: '2026-03-15' };
		expect(rangeEndsAt('2026-03-12', range)).toEqual(['start']);
		expect(rangeEndsAt('2026-03-15', range)).toEqual(['end']);
		expect(rangeEndsAt('2026-03-13', range)).toEqual([]);
		expect(rangeEndsAt('2026-03-12', { start: '2026-03-12', end: '2026-03-12' })).toEqual([
			'start',
			'end'
		]);
		expect(rangeEndsAt('2026-03-12')).toEqual([]);
	});
});

describe('isBetweenEnds', () => {
	it('takes the dates inside a range, not its ends', () => {
		const range = { start: '2026-03-12', end: '2026-03-15' };
		expect(
			['2026-03-12', '2026-03-13', '2026-03-14', '2026-03-15'].map((date) =>
				isBetweenEnds(date, range)
			)
		).toEqual([false, true, true, false]);
		expect(isBetweenEnds('2026-03-13')).toBe(false);
	});
});

describe('openingDate', () => {
	it('takes the value, else today', () => {
		setClock(new Date('2026-03-05T12:00'));

		expect(openingDate('2026-07-14')).toBe('2026-07-14');
		expect(openingDate(undefined)).toBe('2026-03-05');
	});

	it('moves today within min and max', () => {
		setClock(new Date('2026-03-05T12:00'));

		expect(openingDate(undefined, '2026-03-10')).toBe('2026-03-10');
		expect(openingDate(undefined, undefined, '2026-02-20')).toBe('2026-02-20');
	});

	it('takes the first date it allows in the month of a value outside min and max', () => {
		setClock(new Date('2026-03-05T12:00'));

		expect(openingDate('2026-04-02', '2026-04-10')).toBe('2026-04-10');
	});
});

describe('dateForKey', () => {
	// Wednesday.
	const date = '2026-03-04';

	it('moves a day along the line and a week up or down', () => {
		expect(dateForKey(date, key('ArrowRight'), 0, 'ltr')).toBe('2026-03-05');
		expect(dateForKey(date, key('ArrowLeft'), 0, 'ltr')).toBe('2026-03-03');
		expect(dateForKey(date, key('ArrowDown'), 0, 'ltr')).toBe('2026-03-11');
		expect(dateForKey(date, key('ArrowUp'), 0, 'ltr')).toBe('2026-02-25');
	});

	it('swaps Left and Right in right-to-left text', () => {
		expect(dateForKey(date, key('ArrowLeft'), 0, 'rtl')).toBe('2026-03-05');
		expect(dateForKey(date, key('ArrowRight'), 0, 'rtl')).toBe('2026-03-03');
	});

	it('moves to the start and end of the week, which starts on the day given', () => {
		expect(dateForKey(date, key('Home'), 0, 'ltr')).toBe('2026-03-01');
		expect(dateForKey(date, key('End'), 0, 'ltr')).toBe('2026-03-07');
		expect(dateForKey(date, key('Home'), 1, 'ltr')).toBe('2026-03-02');
		expect(dateForKey(date, key('End'), 1, 'ltr')).toBe('2026-03-08');
		expect(dateForKey(date, key('Home'), 4, 'ltr')).toBe('2026-03-01');
		expect(dateForKey(date, key('End'), 4, 'ltr')).toBe('2026-03-04');
	});

	it('stops Home and End at the ends of the month', () => {
		// The week of March 31st, a Tuesday, runs from Sunday the 29th into April.
		expect(dateForKey('2026-03-31', key('End'), 0, 'ltr')).toBe('2026-03-31');
		expect(dateForKey('2026-03-31', key('Home'), 0, 'ltr')).toBe('2026-03-29');
		// March 1st is a Sunday, so with weeks from Monday its week starts in February.
		expect(dateForKey('2026-03-01', key('Home'), 1, 'ltr')).toBe('2026-03-01');
		expect(dateForKey('2026-03-02', key('End'), 0, 'ltr')).toBe('2026-03-07');
	});

	it('moves a month with Page Up and Down, and a year with Shift', () => {
		expect(dateForKey(date, key('PageDown'), 0, 'ltr')).toBe('2026-04-04');
		expect(dateForKey(date, key('PageUp'), 0, 'ltr')).toBe('2026-02-04');
		expect(dateForKey(date, key('PageDown', true), 0, 'ltr')).toBe('2027-03-04');
		expect(dateForKey(date, key('PageUp', true), 0, 'ltr')).toBe('2025-03-04');
	});

	it('gives nothing for any other key', () => {
		expect(dateForKey(date, key('a'), 0, 'ltr')).toBeUndefined();
		expect(dateForKey(date, key('Enter'), 0, 'ltr')).toBeUndefined();
	});
});

describe('calendarFormat', () => {
	it('names months, dates and days in the locale', () => {
		const english = calendarFormat('en-US');
		expect(english.month('2026-03')).toBe('March 2026');
		expect(english.date('2026-03-01')).toBe('Sunday, March 1, 2026');
		expect(english.day('2026-03-09')).toBe('9');

		const french = calendarFormat('fr');
		expect(french.month('2026-03')).toBe('mars 2026');
		expect(french.date('2026-03-01')).toBe('dimanche 1 mars 2026');
	});

	it("writes days in the locale's digits", () => {
		expect(calendarFormat('ar-EG').day('2026-03-09')).toBe('٩');
	});

	it('names the weekdays from the day given', () => {
		const weekdays = calendarFormat('en-US').weekdays(1);

		expect(weekdays.map(({ short }) => short)).toEqual([
			'Mon',
			'Tue',
			'Wed',
			'Thu',
			'Fri',
			'Sat',
			'Sun'
		]);
		expect(weekdays[0].long).toBe('Monday');
		expect(weekdays[6].long).toBe('Sunday');
	});
});
