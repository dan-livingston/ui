import { describe, expect, it } from 'vitest';
import { indexForKey } from '#lib/tabs/tabs.js';
import { labelledItem as tab } from '../fixtures/labelled-item.js';

const tabs = [tab('A'), tab('B', true), tab('C'), tab('D')];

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
