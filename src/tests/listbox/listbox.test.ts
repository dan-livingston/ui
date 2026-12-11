import { describe, expect, it } from 'vitest';
import { allToggledValues, rangeValues, sameValues, toggledValues } from '#lib/listbox/listbox.js';
import { labelledItem as option } from '../fixtures/labelled-item.js';

const options = [option('A'), option('B', true), option('C'), option('D'), option('E', true)];

describe('toggledValues', () => {
	it('adds an unselected option, in option order', () => {
		expect(toggledValues(options, ['d'], options[0])).toEqual(['a', 'd']);
	});

	it('removes a selected option', () => {
		expect(toggledValues(options, ['a', 'd'], options[3])).toEqual(['a']);
	});

	it('leaves a disabled option as it is', () => {
		expect(toggledValues(options, ['b'], options[1])).toEqual(['b']);
		expect(toggledValues(options, [], options[1])).toEqual([]);
	});
});

describe('rangeValues', () => {
	it('adds every enabled option between two, either way round, keeping the rest', () => {
		expect(rangeValues(options, ['e'], 0, 3)).toEqual(['a', 'c', 'd', 'e']);
		expect(rangeValues(options, [], 3, 2)).toEqual(['c', 'd']);
	});

	it('adds the one option when both ends are the same', () => {
		expect(rangeValues(options, [], 2, 2)).toEqual(['c']);
	});
});

describe('allToggledValues', () => {
	it('selects every enabled option while any is unselected', () => {
		expect(allToggledValues(options, ['c'])).toEqual(['a', 'c', 'd']);
	});

	it('unselects every enabled option once all are, leaving disabled ones as they are', () => {
		expect(allToggledValues(options, ['a', 'b', 'c', 'd'])).toEqual(['b']);
	});
});

describe('sameValues', () => {
	it('compares values and their order', () => {
		expect(sameValues(['a', 'b'], ['a', 'b'])).toBe(true);
		expect(sameValues(['a', 'b'], ['b', 'a'])).toBe(false);
		expect(sameValues(['a'], ['a', 'b'])).toBe(false);
	});
});
