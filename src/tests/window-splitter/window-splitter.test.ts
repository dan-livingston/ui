import { describe, expect, it } from 'vitest';
import {
	nextRestore,
	splitterRange,
	splitterValue,
	toggleCollapse,
	valueForKey,
	valueForSize
} from '#lib/window-splitter/window-splitter.js';

const range = { min: 10, max: 90 };
const context = { range, step: 5, orientation: 'vertical', direction: 'ltr' } as const;

describe('splitterRange', () => {
	it('keeps valid bounds', () => {
		expect(splitterRange(20, 80)).toEqual({ min: 20, max: 80 });
	});

	it('falls back to 0 and 100 for bounds that are not finite numbers', () => {
		expect(splitterRange(NaN, Infinity)).toEqual({ min: 0, max: 100 });
	});

	it('keeps both bounds within 0 to 100', () => {
		expect(splitterRange(-20, 150)).toEqual({ min: 0, max: 100 });
		expect(splitterRange(120, 130)).toEqual({ min: 100, max: 100 });
	});

	it('raises a max below min to min', () => {
		expect(splitterRange(60, 40)).toEqual({ min: 60, max: 60 });
	});
});

describe('splitterValue', () => {
	it('keeps a value within the range', () => {
		expect(splitterValue(30, range)).toBe(30);
		expect(splitterValue(5, range)).toBe(10);
		expect(splitterValue(95, range)).toBe(90);
	});

	it('splits the space equally without a finite value', () => {
		expect(splitterValue(undefined, range)).toBe(50);
		expect(splitterValue(NaN, range)).toBe(50);
		expect(splitterValue(undefined, { min: 60, max: 100 })).toBe(60);
	});
});

describe('valueForKey', () => {
	it.each([
		['ArrowRight', 55],
		['ArrowLeft', 45],
		['Home', 10],
		['End', 90]
	])('moves a vertical splitter with %s', (key, next) => {
		expect(valueForKey(key, 50, context)).toBe(next);
	});

	it.each(['ArrowUp', 'ArrowDown', 'PageUp', 'Enter', 'a'])(
		'leaves a vertical splitter where it is on %s',
		(key) => {
			expect(valueForKey(key, 50, context)).toBeUndefined();
		}
	);

	it('swaps Left and Right for a vertical splitter in right-to-left text', () => {
		const rtl = { ...context, direction: 'rtl' };
		expect(valueForKey('ArrowLeft', 50, rtl)).toBe(55);
		expect(valueForKey('ArrowRight', 50, rtl)).toBe(45);
	});

	it.each(['ltr', 'rtl'])(
		'moves a horizontal splitter down with Down and up with Up in %s text',
		(direction) => {
			const horizontal = { ...context, orientation: 'horizontal', direction } as const;
			expect(valueForKey('ArrowDown', 50, horizontal)).toBe(55);
			expect(valueForKey('ArrowUp', 50, horizontal)).toBe(45);
			expect(valueForKey('ArrowLeft', 50, horizontal)).toBeUndefined();
			expect(valueForKey('ArrowRight', 50, horizontal)).toBeUndefined();
		}
	);

	it('stops at the ends of the range', () => {
		expect(valueForKey('ArrowLeft', 12, context)).toBe(10);
		expect(valueForKey('ArrowRight', 88, context)).toBe(90);
	});

	it('moves by 5 for a step that is not a positive number', () => {
		expect(valueForKey('ArrowRight', 50, { ...context, step: 0 })).toBe(55);
		expect(valueForKey('ArrowLeft', 50, { ...context, step: NaN })).toBe(45);
	});

	it('drops floating-point noise from a step', () => {
		const fromZero = { ...context, range: { min: 0, max: 100 }, step: 0.2 };
		// 0.1 + 0.2 is 0.30000000000000004 in floating point.
		expect(valueForKey('ArrowRight', 0.1, fromZero)).toBe(0.3);
	});
});

describe('toggleCollapse', () => {
	it('collapses a pane larger than its smallest share', () => {
		expect(toggleCollapse(40, undefined, range)).toBe(10);
		expect(toggleCollapse(40, 70, range)).toBe(10);
	});

	it('returns a collapsed pane to the position it collapsed from', () => {
		expect(toggleCollapse(10, 40, range)).toBe(40);
	});

	it('keeps the restored position within the range', () => {
		expect(toggleCollapse(10, 95, range)).toBe(90);
	});

	it('opens a collapsed pane with nowhere to return to to an equal split, within the range', () => {
		expect(toggleCollapse(10, undefined, range)).toBe(50);
		expect(toggleCollapse(60, undefined, { min: 60, max: 100 })).toBe(60);
	});
});

describe('nextRestore', () => {
	it('remembers where a move that collapses the pane came from', () => {
		expect(nextRestore(10, 40, undefined, range)).toBe(40);
		expect(nextRestore(10, 40, 70, range)).toBe(40);
	});

	it('keeps the remembered position through a move that starts collapsed', () => {
		expect(nextRestore(10, 10, 40, range)).toBe(40);
		expect(nextRestore(30, 10, 40, range)).toBe(40);
	});

	it('keeps the remembered position through a move that leaves the pane open', () => {
		expect(nextRestore(60, 40, 70, range)).toBe(70);
		expect(nextRestore(60, 40, undefined, range)).toBeUndefined();
	});
});

describe('valueForSize', () => {
	it('gives the share of the available space, to a tenth of a percent', () => {
		expect(valueForSize(100, 400, range)).toBe(25);
		expect(valueForSize(100, 300, range)).toBe(33.3);
	});

	it('keeps the share within the range', () => {
		expect(valueForSize(-50, 400, range)).toBe(10);
		expect(valueForSize(500, 400, range)).toBe(90);
	});

	it('gives the smallest share when there is no space', () => {
		expect(valueForSize(0, 0, range)).toBe(10);
	});
});
