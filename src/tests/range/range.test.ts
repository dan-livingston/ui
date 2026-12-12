import { describe, expect, it } from 'vitest';
import { clamp, fractionOf, validBounds, validStep } from '#lib/range/range.js';

describe('validBounds', () => {
	it('keeps valid bounds as they are', () => {
		expect(validBounds(10, 30)).toEqual({ min: 10, max: 30 });
	});

	it.each([NaN, Infinity, -Infinity])('falls back to a min of 0 for %d', (min) => {
		expect(validBounds(min, 100)).toEqual({ min: 0, max: 100 });
	});

	it.each([NaN, Infinity, -Infinity])('falls back to a max of 100 for %d', (max) => {
		expect(validBounds(0, max)).toEqual({ min: 0, max: 100 });
	});

	it('raises a max below min to min', () => {
		expect(validBounds(10, 0)).toEqual({ min: 10, max: 10 });
	});
});

describe('fractionOf', () => {
	it('measures how far a value is from min toward max', () => {
		expect(fractionOf(15, { min: 10, max: 30 })).toBe(0.25);
	});

	it('is 0 when min and max are equal', () => {
		expect(fractionOf(10, { min: 10, max: 10 })).toBe(0);
	});
});

describe('clamp', () => {
	it.each([
		[5, 5],
		[-1, 0],
		[11, 10]
	])('moves %d to %d within 0 and 10', (value, clamped) => {
		expect(clamp(value, 0, 10)).toBe(clamped);
	});
});

describe('validStep', () => {
	it('keeps a positive step', () => {
		expect(validStep(2.5, 1)).toBe(2.5);
	});

	it('falls back for a step that is not a positive number', () => {
		expect(validStep(0, 5)).toBe(5);
		expect(validStep(-1, 5)).toBe(5);
		expect(validStep(NaN, 5)).toBe(5);
		expect(validStep(Infinity, 5)).toBe(5);
	});
});
