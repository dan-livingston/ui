import { describe, expect, it } from 'vitest';
import {
	defaultPageStep,
	fractionAtPoint,
	sliderRange,
	snap,
	valueAt,
	valueForKey
} from '#lib/slider/slider.js';

describe('sliderRange', () => {
	it('keeps a valid range as it is', () => {
		expect(sliderRange(10, 30, 5)).toEqual({ min: 10, max: 30, step: 5 });
	});

	it.each([NaN, Infinity, -Infinity])('falls back to a min of 0 for %d', (min) => {
		expect(sliderRange(min, 100, 1)).toEqual({ min: 0, max: 100, step: 1 });
	});

	it.each([NaN, Infinity, -Infinity])('falls back to a max of 100 for %d', (max) => {
		expect(sliderRange(0, max, 1)).toEqual({ min: 0, max: 100, step: 1 });
	});

	it.each([0, -2, NaN, Infinity])('falls back to a step of 1 for %d', (step) => {
		expect(sliderRange(0, 10, step)).toEqual({ min: 0, max: 10, step: 1 });
	});

	it('raises a max below min to min', () => {
		expect(sliderRange(10, 0, 1)).toEqual({ min: 10, max: 10, step: 1 });
	});

	it('lowers max to the last step that fits', () => {
		expect(sliderRange(0, 10, 3)).toEqual({ min: 0, max: 9, step: 3 });
		expect(sliderRange(1, 10, 3)).toEqual({ min: 1, max: 10, step: 3 });
	});

	it('keeps a max that decimal steps reach exactly', () => {
		expect(sliderRange(0, 0.3, 0.1)).toEqual({ min: 0, max: 0.3, step: 0.1 });
	});
});

describe('snap', () => {
	const range = sliderRange(0, 100, 10);

	it.each([
		[42, 40],
		[45, 50],
		[47, 50],
		[-5, 0],
		[120, 100]
	])('snaps %d to %d', (value, snapped) => {
		expect(snap(value, range)).toBe(snapped);
	});

	it('rounds a value halfway between decimal steps up, despite floating-point noise', () => {
		expect(snap(0.35, sliderRange(0, 10, 0.1))).toBe(0.4);
	});

	it('counts steps from min', () => {
		expect(snap(12, sliderRange(1, 21, 5))).toBe(11);
	});

	it('snaps to the last step that fits rather than past max', () => {
		expect(snap(10, sliderRange(0, 10, 3))).toBe(9);
	});

	it('drops floating-point noise from decimal steps', () => {
		expect(snap(0.3, sliderRange(0, 1, 0.1))).toBe(0.3);
		expect(snap(0.7, sliderRange(0.1, 1, 0.2))).toBe(0.7);
		expect(snap(0.25, sliderRange(0, 1, 0.05))).toBe(0.25);
	});

	it('keeps the decimal places of a step written in exponent form', () => {
		expect(snap(3e-7, sliderRange(0, 1e-6, 1e-7))).toBe(3e-7);
	});

	it.each([NaN, Infinity, -Infinity])('starts halfway along for %d', (value) => {
		expect(snap(value, sliderRange(0, 100, 1))).toBe(50);
		expect(snap(value, sliderRange(0, 9, 2))).toBe(4);
	});
});

describe('valueAt', () => {
	const range = sliderRange(10, 30, 1);

	it('finds the stepped value at a fraction of the range', () => {
		expect(valueAt(0.25, range)).toBe(15);
		expect(valueAt(0.26, range)).toBe(15);
		expect(valueAt(1, range)).toBe(30);
	});
});
describe('defaultPageStep', () => {
	it('moves a tenth of the range', () => {
		expect(defaultPageStep(sliderRange(0, 200, 1))).toBe(20);
	});

	it('moves in whole steps', () => {
		expect(defaultPageStep(sliderRange(0, 100, 3))).toBe(9);
	});

	it('moves at least one step', () => {
		expect(defaultPageStep(sliderRange(0, 10, 5))).toBe(5);
	});
});

describe('valueForKey', () => {
	const context = {
		range: sliderRange(0, 100, 5),
		pageStep: 20,
		orientation: 'horizontal' as const,
		direction: 'ltr'
	};

	it.each([
		['ArrowRight', 55],
		['ArrowUp', 55],
		['ArrowLeft', 45],
		['ArrowDown', 45],
		['PageUp', 70],
		['PageDown', 30],
		['Home', 0],
		['End', 100]
	])('moves %s to %d from 50', (key, next) => {
		expect(valueForKey(key, 50, context)).toBe(next);
	});

	it.each([
		['ArrowLeft', 55],
		['ArrowRight', 45],
		['ArrowUp', 55],
		['ArrowDown', 45]
	])('moves %s to %d from 50 in right-to-left text', (key, next) => {
		expect(valueForKey(key, 50, { ...context, direction: 'rtl' })).toBe(next);
	});

	it.each([
		['ArrowRight', 55],
		['ArrowLeft', 45]
	])('keeps %s moving a vertical slider to %d in right-to-left text', (key, next) => {
		const vertical = { ...context, orientation: 'vertical' as const, direction: 'rtl' };
		expect(valueForKey(key, 50, vertical)).toBe(next);
	});

	it.each([
		['ArrowRight', 100, 100],
		['PageUp', 90, 100],
		['ArrowLeft', 0, 0],
		['PageDown', 10, 0]
	])('stops %s at the end of the range from %d', (key, from, next) => {
		expect(valueForKey(key, from, context)).toBe(next);
	});

	it('snaps a page step that is not a whole number of steps', () => {
		expect(valueForKey('PageUp', 50, { ...context, pageStep: 7 })).toBe(55);
	});

	it.each(['Enter', ' ', 'a', 'Tab'])('leaves %j alone', (key) => {
		expect(valueForKey(key, 50, context)).toBeUndefined();
	});
});

describe('fractionAtPoint', () => {
	const box = { left: 100, right: 300, top: 50, bottom: 150 };

	it('measures from the left in left-to-right text', () => {
		expect(fractionAtPoint(150, 0, box, 'horizontal', 'ltr')).toBe(0.25);
	});

	it('measures from the right in right-to-left text', () => {
		expect(fractionAtPoint(150, 0, box, 'horizontal', 'rtl')).toBe(0.75);
	});

	it('measures up from the bottom when vertical, in either direction', () => {
		expect(fractionAtPoint(0, 125, box, 'vertical', 'ltr')).toBe(0.25);
		expect(fractionAtPoint(0, 125, box, 'vertical', 'rtl')).toBe(0.25);
	});

	it.each([
		[50, 0],
		[400, 1]
	])('counts a pointer at %d, beyond the track, as at its end', (x, fraction) => {
		expect(fractionAtPoint(x, 0, box, 'horizontal', 'ltr')).toBe(fraction);
	});

	it('is 0 on a track with no length', () => {
		expect(
			fractionAtPoint(5, 0, { left: 5, right: 5, top: 0, bottom: 0 }, 'horizontal', 'ltr')
		).toBe(0);
	});
});
