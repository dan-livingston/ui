import { describe, expect, it } from 'vitest';
import { meterRange } from '#lib/meter/meter.js';

describe('meterRange', () => {
	it('keeps a value within the range and measures how far along it is', () => {
		expect(meterRange(40, 0, 100)).toEqual({ value: 40, min: 0, max: 100, fraction: 0.4 });
	});

	it('measures from a min other than zero', () => {
		expect(meterRange(15, 10, 30)).toEqual({ value: 15, min: 10, max: 30, fraction: 0.25 });
	});

	it.each([
		[-5, 0, 0],
		[120, 100, 1]
	])('clamps %d to %d', (value, clamped, fraction) => {
		expect(meterRange(value, 0, 100)).toEqual({ value: clamped, min: 0, max: 100, fraction });
	});

	it.each([NaN, Infinity, -Infinity])('falls back to min for %d', (value) => {
		expect(meterRange(value, 10, 20)).toEqual({ value: 10, min: 10, max: 20, fraction: 0 });
	});

	it.each([NaN, Infinity, -Infinity])('falls back to a min of 0 for %d', (min) => {
		expect(meterRange(40, min, 100)).toEqual({ value: 40, min: 0, max: 100, fraction: 0.4 });
	});

	it.each([NaN, Infinity, -Infinity])('falls back to a max of 100 for %d', (max) => {
		expect(meterRange(40, 0, max)).toEqual({ value: 40, min: 0, max: 100, fraction: 0.4 });
	});

	it('raises a max below min to min, leaving the bar empty', () => {
		expect(meterRange(5, 10, 0)).toEqual({ value: 10, min: 10, max: 10, fraction: 0 });
	});

	it('leaves the bar empty when min and max are equal', () => {
		expect(meterRange(10, 10, 10)).toEqual({ value: 10, min: 10, max: 10, fraction: 0 });
	});
});
