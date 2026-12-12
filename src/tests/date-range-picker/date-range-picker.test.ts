import { describe, expect, it } from 'vitest';
import {
	ordered,
	rangeToShow,
	sameRange,
	validDates
} from '#lib/date-range-picker/date-range-picker.js';

describe('ordered', () => {
	it('puts the earlier date first', () => {
		expect(ordered('2026-03-12', '2026-03-15')).toEqual({ start: '2026-03-12', end: '2026-03-15' });
		expect(ordered('2026-03-15', '2026-03-12')).toEqual({ start: '2026-03-12', end: '2026-03-15' });
		expect(ordered('2026-03-12', '2026-03-12')).toEqual({ start: '2026-03-12', end: '2026-03-12' });
	});
});

describe('sameRange', () => {
	it('compares the dates, not the objects', () => {
		expect(sameRange({ start: '2026-03-12' }, { start: '2026-03-12', end: undefined })).toBe(true);
		expect(sameRange(undefined, {})).toBe(true);
		expect(sameRange({ start: '2026-03-12' }, { end: '2026-03-12' })).toBe(false);
		expect(sameRange({ end: '2026-03-12' }, { end: '2026-03-13' })).toBe(false);
	});
});

describe('validDates', () => {
	it('drops a date that names none', () => {
		expect(validDates({ start: '2026-02-30', end: '2026-03-15' })).toEqual({
			start: undefined,
			end: '2026-03-15'
		});
		expect(validDates(undefined)).toEqual({ start: undefined, end: undefined });
	});
});

describe('rangeToShow', () => {
	it('shows the first date chosen alone, over the value', () => {
		expect(rangeToShow({ start: '2026-03-12', end: '2026-03-15' }, '2026-04-01')).toEqual({
			start: '2026-04-01',
			end: '2026-04-01'
		});
	});

	it('shows the value in order', () => {
		expect(rangeToShow({ start: '2026-03-15', end: '2026-03-12' })).toEqual({
			start: '2026-03-12',
			end: '2026-03-15'
		});
	});

	it('shows one date alone when the other is missing or names none', () => {
		const alone = { start: '2026-03-12', end: '2026-03-12' };
		expect(rangeToShow({ start: '2026-03-12' })).toEqual(alone);
		expect(rangeToShow({ end: '2026-03-12' })).toEqual(alone);
		expect(rangeToShow({ start: '2026-03-12', end: '2026-02-30' })).toEqual(alone);
	});

	it('shows nothing without a date', () => {
		expect(rangeToShow(undefined)).toBeUndefined();
		expect(rangeToShow({ start: '2026-02-30' })).toBeUndefined();
	});
});
