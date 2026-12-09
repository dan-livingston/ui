import { describe, expect, it } from 'vitest';
import {
	nextEnabledIndex,
	selectedIndex,
	type NavigableItem
} from '#lib/list-navigation/list-navigation.js';
import { labelledItem as valued } from '../fixtures/labelled-item.js';

const item = (disabled = false): NavigableItem => ({ disabled });

describe('nextEnabledIndex', () => {
	const items = [item(), item(true), item(), item()];

	it('starts from the first or last enabled item when nothing is active', () => {
		expect(nextEnabledIndex(items, -1, 1)).toBe(0);
		expect(nextEnabledIndex(items, -1, -1)).toBe(3);
	});

	it('skips disabled items', () => {
		expect(nextEnabledIndex(items, 0, 1)).toBe(2);
		expect(nextEnabledIndex(items, 2, -1)).toBe(0);
	});

	it('wraps around both ends', () => {
		expect(nextEnabledIndex(items, 3, 1)).toBe(0);
		expect(nextEnabledIndex(items, 0, -1)).toBe(3);
	});

	it('returns -1 when no item is enabled', () => {
		expect(nextEnabledIndex([item(true)], -1, 1)).toBe(-1);
		expect(nextEnabledIndex([], -1, 1)).toBe(-1);
	});
});

describe('selectedIndex', () => {
	const items = [valued('A'), valued('B', true), valued('C'), valued('D')];

	it('finds the item the value names', () => {
		expect(selectedIndex(items, 'c')).toBe(2);
	});

	it('falls back to the first enabled item without a matching value', () => {
		expect(selectedIndex([valued('A', true), valued('B')], undefined)).toBe(1);
		expect(selectedIndex(items, 'missing')).toBe(0);
	});

	it('does not select a disabled item', () => {
		expect(selectedIndex(items, 'b')).toBe(0);
	});

	it('returns -1 when every item is disabled', () => {
		expect(selectedIndex([valued('A', true)], 'a')).toBe(-1);
		expect(selectedIndex([], undefined)).toBe(-1);
	});
});
