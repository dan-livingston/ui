import { describe, expect, it } from 'vitest';
import {
	clamp,
	displayRange,
	fractionOf,
	lastStepAtOrBelow,
	nearestStep,
	onStep,
	stepAt,
	stepsFrom,
	validBounds,
	validStep
} from '#lib/range/range.js';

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

describe('onStep', () => {
	it('drops floating-point noise past the decimal places of min and step', () => {
		expect(onStep(0.1 + 0.2, { min: 0, step: 0.1 })).toBe(0.3);
		expect(onStep(1.005 + 0.1, { min: 0.005, step: 1 })).toBe(1.105);
	});

	it('reads the decimal places of a number written with an exponent', () => {
		expect(onStep(3e-7 + 1e-7, { min: 0, step: 1e-7 })).toBe(4e-7);
	});
});

describe('stepsFrom', () => {
	it('counts the steps from min, fractional ones included', () => {
		expect(stepsFrom(25, { min: 10, step: 10 })).toBe(1.5);
	});

	it('keeps floating-point noise from losing a step', () => {
		expect(Math.floor(stepsFrom(0.3, { min: 0, step: 0.1 }))).toBe(3);
	});
});

describe('stepAt', () => {
	it('finds the value a whole number of steps from min, without floating-point noise', () => {
		expect(stepAt(3, { min: 0.1, step: 0.1 })).toBe(0.4);
		expect(stepAt(-2, { min: 10, step: 5 })).toBe(0);
	});
});

describe('nearestStep', () => {
	it('snaps to the nearest step from min, rounding halfway up despite floating-point noise', () => {
		expect(nearestStep(12, { min: 1, step: 5 })).toBe(11);
		expect(nearestStep(13.5, { min: 1, step: 5 })).toBe(16);
		expect(nearestStep(0.35, { min: 0, step: 0.1 })).toBe(0.4);
	});
});

describe('lastStepAtOrBelow', () => {
	it('finds the highest step at or below a value, without losing one to floating-point noise', () => {
		expect(lastStepAtOrBelow(10, { min: 0, step: 3 })).toBe(9);
		expect(lastStepAtOrBelow(0.3, { min: 0, step: 0.1 })).toBe(0.3);
	});
});

describe('displayRange', () => {
	it('keeps a value within the range and measures how far along it is', () => {
		expect(displayRange(40, 0, 100)).toEqual({ value: 40, min: 0, max: 100, fraction: 0.4 });
	});

	it('measures from a min other than zero', () => {
		expect(displayRange(15, 10, 30)).toEqual({ value: 15, min: 10, max: 30, fraction: 0.25 });
	});

	it.each([
		[-5, 0, 0],
		[120, 100, 1]
	])('clamps %d to %d', (value, clamped, fraction) => {
		expect(displayRange(value, 0, 100)).toEqual({ value: clamped, min: 0, max: 100, fraction });
	});

	it.each([NaN, Infinity, -Infinity])('falls back to min for %d', (value) => {
		expect(displayRange(value, 10, 20)).toEqual({ value: 10, min: 10, max: 20, fraction: 0 });
	});

	it.each([NaN, Infinity, -Infinity])('falls back to a min of 0 for %d', (min) => {
		expect(displayRange(40, min, 100)).toEqual({ value: 40, min: 0, max: 100, fraction: 0.4 });
	});

	it.each([NaN, Infinity, -Infinity])('falls back to a max of 100 for %d', (max) => {
		expect(displayRange(40, 0, max)).toEqual({ value: 40, min: 0, max: 100, fraction: 0.4 });
	});

	it('raises a max below min to min, leaving the bar empty', () => {
		expect(displayRange(5, 10, 0)).toEqual({ value: 10, min: 10, max: 10, fraction: 0 });
	});

	it('leaves the bar empty when min and max are equal', () => {
		expect(displayRange(10, 10, 10)).toEqual({ value: 10, min: 10, max: 10, fraction: 0 });
	});
});
