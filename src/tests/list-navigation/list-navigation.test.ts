import { describe, expect, it } from 'vitest';
import {
	arrowSteps,
	enabledItems,
	navigatedIndex,
	nextEnabledIndex,
	orientedIndex,
	firstSelectedIndex,
	sameValues,
	selectedIndex,
	toggledSelection,
	toggledValue,
	valuesIn,
	type NavigableItem
} from '#lib/list-navigation/list-navigation.js';
import { labelledItem as valued } from '../fixtures/labelled-item.js';

const item = (disabled = false): NavigableItem => ({ disabled });

describe('enabledItems', () => {
	it('lists as many items as asked, none disabled, which navigation steps through in turn', () => {
		const items = enabledItems(3);

		expect(items).toHaveLength(3);
		expect([0, 1, 2].map((from) => nextEnabledIndex(items, from, 1))).toEqual([1, 2, 0]);
	});
});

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

	describe('without wrapping', () => {
		const ends = [item(true), item(), item(), item(true)];

		it('skips disabled items as it steps', () => {
			expect(nextEnabledIndex(items, 0, 1, { wrap: false })).toBe(2);
			expect(nextEnabledIndex(items, 2, -1, { wrap: false })).toBe(0);
		});

		it('stays put when no enabled item lies past it that way', () => {
			expect(nextEnabledIndex(ends, 2, 1, { wrap: false })).toBe(2);
			expect(nextEnabledIndex(ends, 1, -1, { wrap: false })).toBe(1);
		});

		it('starts from either edge when nothing is active', () => {
			expect(nextEnabledIndex(ends, -1, 1, { wrap: false })).toBe(1);
			expect(nextEnabledIndex(ends, -1, -1, { wrap: false })).toBe(2);
			expect(nextEnabledIndex([item(true)], -1, 1, { wrap: false })).toBe(-1);
		});
	});
});

describe('valuesIn', () => {
	const items = [valued('A'), valued('B', true), valued('C'), valued('D')];

	it('keeps the values that name items, in item order', () => {
		expect(valuesIn(items, ['d', 'x', 'a'], true)).toEqual(['a', 'd']);
	});

	it('keeps only the first item named unless multiple', () => {
		expect(valuesIn(items, ['d', 'a'], false)).toEqual(['a']);
		expect(valuesIn(items, ['x'], false)).toEqual([]);
	});

	it('keeps a disabled item', () => {
		expect(valuesIn(items, ['b'], false)).toEqual(['b']);
	});
});

describe('sameValues', () => {
	it('compares values and their order', () => {
		expect(sameValues(['a', 'b'], ['a', 'b'])).toBe(true);
		expect(sameValues(['a', 'b'], ['b', 'a'])).toBe(false);
		expect(sameValues(['a'], ['a', 'b'])).toBe(false);
	});
});

describe('toggledValue', () => {
	const items = [valued('A'), valued('B'), valued('C')];

	it('adds a missing value in item order', () => {
		expect(toggledValue(items, ['c'], items[0])).toEqual(['a', 'c']);
	});

	it('removes a present value', () => {
		expect(toggledValue(items, ['a', 'c'], items[2])).toEqual(['a']);
	});
});

describe('toggledSelection', () => {
	const items = [valued('A'), valued('B'), valued('C')];

	it('makes an item the only value unless multiple, replacing the one before', () => {
		expect(toggledSelection(items, ['a'], items[1], false)).toEqual(['b']);
	});

	it('removes the only value unless multiple', () => {
		expect(toggledSelection(items, ['b'], items[1], false)).toEqual([]);
	});

	it('adds an item in item order when multiple', () => {
		expect(toggledSelection(items, ['c'], items[0], true)).toEqual(['a', 'c']);
	});

	it('removes one value of several when multiple', () => {
		expect(toggledSelection(items, ['a', 'c'], items[2], true)).toEqual(['a']);
	});
});

describe('firstSelectedIndex', () => {
	const items = [valued('A'), valued('B', true), valued('C'), valued('D')];

	it('finds the first enabled item the values name, in item order', () => {
		expect(firstSelectedIndex(items, ['b', 'd', 'c'])).toBe(2);
	});

	it('falls back to the first enabled item when the values name none, or only disabled ones', () => {
		expect(firstSelectedIndex(items, [])).toBe(0);
		expect(firstSelectedIndex(items, ['b'])).toBe(0);
		expect(firstSelectedIndex([valued('A', true), valued('B')], [])).toBe(1);
	});

	it('returns -1 when every item is disabled', () => {
		expect(firstSelectedIndex([valued('A', true)], ['a'])).toBe(-1);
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

	it('stops at the last enabled item either way without wrapping', () => {
		expect(navigatedIndex(items, 4, 'ArrowDown', steps, { wrap: false })).toBe(4);
		expect(navigatedIndex(items, 1, 'ArrowUp', steps, { wrap: false })).toBe(1);
		expect(navigatedIndex(items, 1, 'ArrowDown', steps, { wrap: false })).toBe(3);
		expect(navigatedIndex(items, 4, 'Home', steps, { wrap: false })).toBe(1);
	});

	it('ignores keys with no step', () => {
		expect(navigatedIndex(items, 1, 'ArrowRight', steps)).toBeUndefined();
		expect(navigatedIndex(items, 1, 'Enter', steps)).toBeUndefined();
	});
});

describe('arrowSteps', () => {
	it('steps forward with the right arrow and back with the left along a horizontal line', () => {
		const steps = arrowSteps('horizontal', 'ltr');
		expect(steps.get('ArrowRight')).toBe(1);
		expect(steps.get('ArrowLeft')).toBe(-1);
		expect(steps.get('ArrowDown')).toBeUndefined();
	});

	it('swaps the left and right arrows in right-to-left text', () => {
		const steps = arrowSteps('horizontal', 'rtl');
		expect(steps.get('ArrowLeft')).toBe(1);
		expect(steps.get('ArrowRight')).toBe(-1);
	});

	it('steps with the down and up arrows down a vertical list, whatever the direction', () => {
		for (const steps of [arrowSteps('vertical'), arrowSteps('vertical', 'rtl')]) {
			expect(steps.get('ArrowDown')).toBe(1);
			expect(steps.get('ArrowUp')).toBe(-1);
			expect(steps.get('ArrowRight')).toBeUndefined();
		}
	});

	it('steps with the arrows of either axis for both', () => {
		const steps = arrowSteps('both', 'ltr');
		expect(steps.get('ArrowDown')).toBe(1);
		expect(steps.get('ArrowRight')).toBe(1);
		expect(steps.get('ArrowUp')).toBe(-1);
		expect(steps.get('ArrowLeft')).toBe(-1);
	});

	it('swaps only the left and right arrows for both in right-to-left text', () => {
		const steps = arrowSteps('both', 'rtl');
		expect(steps.get('ArrowDown')).toBe(1);
		expect(steps.get('ArrowLeft')).toBe(1);
		expect(steps.get('ArrowUp')).toBe(-1);
		expect(steps.get('ArrowRight')).toBe(-1);
	});
});

describe('orientedIndex', () => {
	const items = [item(), item(true), item(), item()];

	it('moves along a horizontal list with the left and right arrows, wrapping', () => {
		expect(orientedIndex(items, 0, 'ArrowRight', 'horizontal', 'ltr')).toBe(2);
		expect(orientedIndex(items, 2, 'ArrowLeft', 'horizontal', 'ltr')).toBe(0);
		expect(orientedIndex(items, 3, 'ArrowRight', 'horizontal', 'ltr')).toBe(0);
		expect(orientedIndex(items, 0, 'ArrowLeft', 'horizontal', 'ltr')).toBe(3);
	});

	it('swaps the left and right arrows in right-to-left text', () => {
		expect(orientedIndex(items, 0, 'ArrowLeft', 'horizontal', 'rtl')).toBe(2);
		expect(orientedIndex(items, 0, 'ArrowRight', 'horizontal', 'rtl')).toBe(3);
	});

	it('moves along a vertical list with the up and down arrows, whatever the direction', () => {
		expect(orientedIndex(items, 0, 'ArrowDown', 'vertical', 'rtl')).toBe(2);
		expect(orientedIndex(items, 2, 'ArrowUp', 'vertical', 'rtl')).toBe(0);
	});

	it('ignores the arrows across the orientation', () => {
		expect(orientedIndex(items, 0, 'ArrowDown', 'horizontal', 'ltr')).toBeUndefined();
		expect(orientedIndex(items, 0, 'ArrowRight', 'vertical', 'ltr')).toBeUndefined();
	});

	it('moves to the first and last enabled item with Home and End', () => {
		const ends = [item(true), item(), item(), item(true)];
		expect(orientedIndex(ends, 2, 'Home', 'horizontal', 'ltr')).toBe(1);
		expect(orientedIndex(ends, 1, 'End', 'vertical', 'ltr')).toBe(2);
	});

	it('ignores other keys', () => {
		expect(orientedIndex(items, 0, 'Enter', 'horizontal', 'ltr')).toBeUndefined();
		expect(orientedIndex(items, 0, 'toString', 'horizontal', 'ltr')).toBeUndefined();
	});
});
