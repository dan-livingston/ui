import { describe, expect, it } from 'vitest';
import { nextEnabledIndex, type NavigableItem } from '#lib/list-navigation/list-navigation.js';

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
