import { describe, expect, it } from 'vitest';
import { indexForKey, selectedIndex, type TabsItem } from '#lib/tabs/tabs.js';

const tab = (label: string, disabled = false): TabsItem => ({
	value: label.toLowerCase(),
	label,
	disabled
});

const tabs = [tab('A'), tab('B', true), tab('C'), tab('D')];

describe('selectedIndex', () => {
	it('finds the tab the value names', () => {
		expect(selectedIndex(tabs, 'c')).toBe(2);
	});

	it('falls back to the first enabled tab without a matching value', () => {
		expect(selectedIndex([tab('A', true), tab('B')], undefined)).toBe(1);
		expect(selectedIndex(tabs, 'missing')).toBe(0);
	});

	it('does not select a disabled tab', () => {
		expect(selectedIndex(tabs, 'b')).toBe(0);
	});

	it('returns -1 when every tab is disabled', () => {
		expect(selectedIndex([tab('A', true)], 'a')).toBe(-1);
		expect(selectedIndex([], undefined)).toBe(-1);
	});
});

describe('indexForKey', () => {
	it('moves along a horizontal tablist with the left and right arrows, wrapping', () => {
		expect(indexForKey(tabs, 0, 'ArrowRight', 'horizontal', 'ltr')).toBe(2);
		expect(indexForKey(tabs, 2, 'ArrowLeft', 'horizontal', 'ltr')).toBe(0);
		expect(indexForKey(tabs, 3, 'ArrowRight', 'horizontal', 'ltr')).toBe(0);
		expect(indexForKey(tabs, 0, 'ArrowLeft', 'horizontal', 'ltr')).toBe(3);
	});

	it('swaps the left and right arrows in right-to-left text', () => {
		expect(indexForKey(tabs, 0, 'ArrowLeft', 'horizontal', 'rtl')).toBe(2);
		expect(indexForKey(tabs, 0, 'ArrowRight', 'horizontal', 'rtl')).toBe(3);
	});

	it('moves along a vertical tablist with the up and down arrows, whatever the direction', () => {
		expect(indexForKey(tabs, 0, 'ArrowDown', 'vertical', 'rtl')).toBe(2);
		expect(indexForKey(tabs, 2, 'ArrowUp', 'vertical', 'rtl')).toBe(0);
	});

	it('ignores the arrows across the orientation', () => {
		expect(indexForKey(tabs, 0, 'ArrowDown', 'horizontal', 'ltr')).toBeUndefined();
		expect(indexForKey(tabs, 0, 'ArrowRight', 'vertical', 'ltr')).toBeUndefined();
	});

	it('moves to the first and last enabled tab with Home and End', () => {
		const ends = [tab('A', true), tab('B'), tab('C'), tab('D', true)];
		expect(indexForKey(ends, 2, 'Home', 'horizontal', 'ltr')).toBe(1);
		expect(indexForKey(ends, 1, 'End', 'vertical', 'ltr')).toBe(2);
	});

	it('ignores other keys', () => {
		expect(indexForKey(tabs, 0, 'Enter', 'horizontal', 'ltr')).toBeUndefined();
		expect(indexForKey(tabs, 0, 'toString', 'horizontal', 'ltr')).toBeUndefined();
	});
});
