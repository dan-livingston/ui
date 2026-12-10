import { describe, expect, it } from 'vitest';
import { expandedValues, indexForKey, isLocked, toggled } from '#lib/accordion/accordion.js';
import { labelledItem as item } from '../fixtures/labelled-item.js';

const items = [item('A'), item('B', true), item('C'), item('D')];
const [a, b, c, d] = items;

describe('indexForKey', () => {
	it('moves between headers with the up and down arrows, skipping disabled ones and wrapping', () => {
		expect(indexForKey(items, 0, 'ArrowDown')).toBe(2);
		expect(indexForKey(items, 2, 'ArrowUp')).toBe(0);
		expect(indexForKey(items, 3, 'ArrowDown')).toBe(0);
		expect(indexForKey(items, 0, 'ArrowUp')).toBe(3);
	});

	it('moves to the first and last enabled header with Home and End', () => {
		const ends = [item('A', true), item('B'), item('C'), item('D', true)];
		expect(indexForKey(ends, 2, 'Home')).toBe(1);
		expect(indexForKey(ends, 1, 'End')).toBe(2);
	});

	it('ignores the left and right arrows and other keys', () => {
		expect(indexForKey(items, 0, 'ArrowRight')).toBeUndefined();
		expect(indexForKey(items, 0, 'ArrowLeft')).toBeUndefined();
		expect(indexForKey(items, 0, 'Enter')).toBeUndefined();
	});
});

describe('expandedValues', () => {
	it('keeps the values that name items, in item order', () => {
		expect(expandedValues(items, ['d', 'x', 'a'], true)).toEqual(['a', 'd']);
	});

	it('keeps only the first item named unless multiple', () => {
		expect(expandedValues(items, ['d', 'a'], false)).toEqual(['a']);
		expect(expandedValues(items, ['x'], false)).toEqual([]);
	});

	it('keeps a disabled item expanded', () => {
		expect(expandedValues(items, ['b'], false)).toEqual(['b']);
	});
});

describe('isLocked', () => {
	it('locks the expanded item only when one panel must stay open', () => {
		expect(isLocked(a, ['a'], false, false)).toBe(true);
		expect(isLocked(c, ['a'], false, false)).toBe(false);
		expect(isLocked(a, ['a'], false, true)).toBe(false);
		expect(isLocked(a, ['a'], true, false)).toBe(false);
	});
});

describe('toggled', () => {
	it('expands an item, collapsing the others unless multiple', () => {
		expect(toggled(items, ['a'], c, false, true)).toEqual(['c']);
		expect(toggled(items, ['d'], a, true, true)).toEqual(['a', 'd']);
	});

	it('collapses an expanded item', () => {
		expect(toggled(items, ['a'], a, false, true)).toEqual([]);
		expect(toggled(items, ['a', 'c'], a, true, false)).toEqual(['c']);
	});

	it('changes nothing for a locked or disabled item', () => {
		expect(toggled(items, ['a'], a, false, false)).toBeUndefined();
		expect(toggled(items, [], b, true, true)).toBeUndefined();
		expect(toggled(items, ['b'], b, false, true)).toBeUndefined();
	});

	it('still expands another item when the expanded one is locked', () => {
		expect(toggled(items, ['a'], d, false, false)).toEqual(['d']);
	});
});
