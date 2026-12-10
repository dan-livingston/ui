import { describe, expect, it } from 'vitest';
import {
	arrowSteps,
	navigatedIndex,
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

describe('navigatedIndex', () => {
	const items = [item(true), item(), item(true), item(), item(), item(true)];
	const steps = new Map<string, 1 | -1>([
		['ArrowDown', 1],
		['ArrowUp', -1]
	]);

	it('steps by the key’s step, skipping disabled items and wrapping', () => {
		expect(navigatedIndex(items, 1, 'ArrowDown', steps)).toBe(3);
		expect(navigatedIndex(items, 3, 'ArrowUp', steps)).toBe(1);
		expect(navigatedIndex(items, 4, 'ArrowDown', steps)).toBe(1);
		expect(navigatedIndex(items, 1, 'ArrowUp', steps)).toBe(4);
	});

	it('moves to the first and last enabled item with Home and End', () => {
		expect(navigatedIndex(items, 3, 'Home', steps)).toBe(1);
		expect(navigatedIndex(items, 1, 'End', steps)).toBe(4);
	});

	it('ignores keys with no step', () => {
		expect(navigatedIndex(items, 1, 'ArrowRight', steps)).toBeUndefined();
		expect(navigatedIndex(items, 1, 'Enter', steps)).toBeUndefined();
	});
});

describe('arrowSteps', () => {
	it('steps forward with the right arrow and back with the left along a horizontal line', () => {
		expect([...arrowSteps('horizontal', 'ltr')]).toEqual([
			['ArrowRight', 1],
			['ArrowLeft', -1]
		]);
	});

	it('swaps the left and right arrows in right-to-left text', () => {
		expect([...arrowSteps('horizontal', 'rtl')]).toEqual([
			['ArrowLeft', 1],
			['ArrowRight', -1]
		]);
	});

	it('steps with the down and up arrows down a vertical list, whatever the direction', () => {
		const down = [
			['ArrowDown', 1],
			['ArrowUp', -1]
		];
		expect([...arrowSteps('vertical', 'ltr')]).toEqual(down);
		expect([...arrowSteps('vertical', 'rtl')]).toEqual(down);
	});
});
