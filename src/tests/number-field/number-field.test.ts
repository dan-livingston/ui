import { describe, expect, it } from 'vitest';
import {
	formatNumber,
	inputModeFor,
	numberRange,
	outOfRange,
	parseNumber,
	settle,
	stepBy,
	valueForKey
} from '#lib/number-field/number-field.js';

describe('numberRange', () => {
	it('has no bounds and steps by 1 without any given', () => {
		expect(numberRange()).toEqual({ min: undefined, max: undefined, step: 1, snaps: false });
	});

	it('keeps valid bounds and step, snapping to the step', () => {
		expect(numberRange(10, 30, 5)).toEqual({ min: 10, max: 30, step: 5, snaps: true });
	});

	it.each([NaN, Infinity, -Infinity])('drops a bound of %d', (bound) => {
		expect(numberRange(bound, bound)).toMatchObject({ min: undefined, max: undefined });
	});

	it.each([0, -1, NaN, Infinity])('steps by 1 without snapping given a step of %d', (step) => {
		expect(numberRange(0, 10, step)).toMatchObject({ step: 1, snaps: false });
	});

	it('raises a max below min to min', () => {
		expect(numberRange(10, 0)).toMatchObject({ min: 10, max: 10 });
	});

	it('lowers max to the last step that fits, counted from min', () => {
		expect(numberRange(1, 10, 3).max).toBe(10);
		expect(numberRange(0, 10, 3).max).toBe(9);
	});

	it('counts steps from 0 without a min', () => {
		expect(numberRange(undefined, 10, 4).max).toBe(8);
	});

	it('keeps a max off the steps when no step is given', () => {
		expect(numberRange(0, 10.5).max).toBe(10.5);
	});

	it('keeps a max that a decimal step reaches exactly', () => {
		expect(numberRange(0, 0.3, 0.1).max).toBe(0.3);
	});
});

describe('parseNumber', () => {
	it.each<[string, number]>([
		['42', 42],
		['-3', -3],
		['+3', 3],
		['1.5', 1.5],
		['.5', 0.5],
		['1.', 1],
		[' 7 ', 7],
		['1e3', 1000],
		['2.5E-2', 0.025]
	])('reads %j as %d', (text, number) => {
		expect(parseNumber(text)).toBe(number);
	});

	it.each(['', ' ', '-', '+', '.', 'abc', '1a', '0x10', '1,5', '1e', 'Infinity', '1e999', '--1'])(
		'reads %j as no number',
		(text) => {
			expect(parseNumber(text)).toBeUndefined();
		}
	);
});

describe('formatNumber', () => {
	it('writes a number as JavaScript does', () => {
		expect(formatNumber(1.5)).toBe('1.5');
		expect(formatNumber(-0.25)).toBe('-0.25');
	});

	it('writes no value as an empty string', () => {
		expect(formatNumber(undefined)).toBe('');
	});

	it('writes numbers that parse back to themselves', () => {
		for (const number of [1e21, 1e-7, 0.1 + 0.2]) {
			expect(parseNumber(formatNumber(number))).toBe(number);
		}
	});
});

describe('settle', () => {
	it('moves a value into its range', () => {
		expect(settle(50, numberRange(0, 10))).toBe(10);
		expect(settle(-5, numberRange(0, 10))).toBe(0);
	});

	it('keeps a value off the steps when no step is given', () => {
		expect(settle(2.5, numberRange(0, 10))).toBe(2.5);
	});

	it('snaps to the nearest step from min, rounding halfway up', () => {
		expect(settle(12, numberRange(1, 100, 5))).toBe(11);
		expect(settle(13.5, numberRange(1, 100, 5))).toBe(16);
	});

	it('snaps to the last step that fits rather than past max', () => {
		expect(settle(9.9, numberRange(0, 10, 3))).toBe(9);
	});

	it('snaps decimal steps without floating-point noise', () => {
		expect(settle(0.30000000000000004, numberRange(0, 1, 0.1))).toBe(0.3);
		expect(settle(0.26, numberRange(0, 1, 0.1))).toBe(0.3);
	});

	it('counts steps from 0 without a min', () => {
		expect(settle(7, numberRange(undefined, undefined, 5))).toBe(5);
	});

	it('is unbounded without bounds', () => {
		expect(settle(-1e6, numberRange())).toBe(-1e6);
	});
});

describe('stepBy', () => {
	it('moves by the distance', () => {
		expect(stepBy(4, 1, numberRange())).toBe(5);
		expect(stepBy(4, -1, numberRange())).toBe(3);
	});

	it('moves a value off the steps to the next step, as a native number input does', () => {
		expect(stepBy(1.5, 1, numberRange())).toBe(2);
		expect(stepBy(1.5, -1, numberRange())).toBe(1);
		expect(stepBy(12, 5, numberRange(1, 100, 5))).toBe(16);
		expect(stepBy(12, -5, numberRange(1, 100, 5))).toBe(11);
	});

	it('adds decimal steps without floating-point noise', () => {
		expect(stepBy(0.2, 0.1, numberRange(0, 1, 0.1))).toBe(0.3);
		expect(stepBy(0.3, -0.1, numberRange(0, 1, 0.1))).toBe(0.2);
	});

	it('stops at the bounds', () => {
		expect(stepBy(9, 5, numberRange(0, 10))).toBe(10);
		expect(stepBy(1, -5, numberRange(0, 10))).toBe(0);
		expect(stepBy(8, 3, numberRange(0, 10, 3))).toBe(9);
	});

	it('never moves against the distance from a value outside the range', () => {
		expect(stepBy(50, 1, numberRange(0, 10))).toBe(50);
		expect(stepBy(-5, -1, numberRange(0, 10))).toBe(-5);
		expect(stepBy(50, -1, numberRange(0, 10))).toBe(10);
	});

	it('starts an empty field at 0', () => {
		expect(stepBy(undefined, 1, numberRange())).toBe(0);
		expect(stepBy(undefined, -1, numberRange())).toBe(0);
	});

	it('starts an empty field at the nearest step in range when 0 is outside it', () => {
		expect(stepBy(undefined, 1, numberRange(5, 10))).toBe(5);
		expect(stepBy(undefined, -1, numberRange(-10, -3))).toBe(-3);
		expect(stepBy(undefined, 1, numberRange(-10, 10, 3))).toBe(-1);
	});

	it('starts an empty field on a step counted from min, as a native number input does', () => {
		expect(stepBy(undefined, 1, numberRange(-10.5, 10))).toBe(0.5);
	});

	it('steps from a fractional min without a step, as a native number input does', () => {
		expect(stepBy(1, 1, numberRange(0.5, 10))).toBe(1.5);
	});
});

describe('valueForKey', () => {
	const context = { range: numberRange(0, 100, 5), pageStep: 25 };

	it.each<[string, number]>([
		['ArrowUp', 45],
		['ArrowDown', 35],
		['PageUp', 65],
		['PageDown', 15],
		['Home', 0],
		['End', 100]
	])('moves with %s', (key, value) => {
		expect(valueForKey(key, 40, context)).toBe(value);
	});

	it('leaves Home and End to the caret without the bound they move to', () => {
		const range = numberRange();

		expect(valueForKey('Home', 40, { range, pageStep: 10 })).toBeUndefined();
		expect(valueForKey('End', 40, { range, pageStep: 10 })).toBeUndefined();
	});

	it.each(['ArrowLeft', 'ArrowRight', 'Enter', 'a', '5'])('does not move with %s', (key) => {
		expect(valueForKey(key, 40, context)).toBeUndefined();
	});
});

describe('inputModeFor', () => {
	it('asks for digits alone for whole steps from a whole, non-negative min', () => {
		expect(inputModeFor(numberRange(0, 10, 1))).toBe('numeric');
	});

	it('asks for a decimal point for decimal steps, or none given', () => {
		expect(inputModeFor(numberRange(0, 10, 0.5))).toBe('decimal');
		expect(inputModeFor(numberRange(0, 10))).toBe('decimal');
		expect(inputModeFor(numberRange(0.5, 10, 1))).toBe('decimal');
	});

	it('asks for the full keyboard when a value may be negative', () => {
		expect(inputModeFor(numberRange())).toBe('text');
		expect(inputModeFor(numberRange(-5, 5, 1))).toBe('text');
	});
});

describe('outOfRange', () => {
	it('holds for a value beyond either bound', () => {
		expect(outOfRange(10, numberRange(1, 9))).toBe(true);
		expect(outOfRange(0, numberRange(1, 9))).toBe(true);
	});

	it('does not hold within the range, at its bounds, or without a value', () => {
		expect(outOfRange(1, numberRange(1, 9))).toBe(false);
		expect(outOfRange(9, numberRange(1, 9))).toBe(false);
		expect(outOfRange(undefined, numberRange(1, 9))).toBe(false);
	});

	it('does not hold off the steps, which a field settles on leaving rather than marks', () => {
		expect(outOfRange(2.5, numberRange(0, 10, 1))).toBe(false);
	});

	it('holds above the last step that fits', () => {
		expect(outOfRange(10, numberRange(0, 10, 3))).toBe(true);
	});
});
