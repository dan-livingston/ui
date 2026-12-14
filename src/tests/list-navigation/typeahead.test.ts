import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	isPrintableKey,
	labelsOf,
	typeaheadIndex,
	typeaheadQuery
} from '#lib/list-navigation/typeahead.js';
import { press } from '../fixtures/key-press.js';
import { labelledItem as item } from '../fixtures/labelled-item.js';

describe('typeaheadIndex', () => {
	const items = [
		item('Apple'),
		item('Apricot'),
		item('Avocado', true),
		item('Banana'),
		item('Blueberry')
	];

	it('finds the first enabled item whose label starts with the query, ignoring case', () => {
		expect(typeaheadIndex(items, 'bl', -1)).toBe(4);
		expect(typeaheadIndex(items, 'APR', 0)).toBe(1);
	});

	it('stays on the current item while a longer query still matches it', () => {
		expect(typeaheadIndex(items, 'ap', 0)).toBe(0);
	});

	it('cycles through the items starting with a repeated character, skipping disabled ones', () => {
		expect(typeaheadIndex(items, 'a', -1)).toBe(0);
		expect(typeaheadIndex(items, 'a', 0)).toBe(1);
		expect(typeaheadIndex(items, 'aa', 1)).toBe(0);
		expect(typeaheadIndex(items, 'bbb', 3)).toBe(4);
	});

	it('returns -1 when nothing matches', () => {
		expect(typeaheadIndex(items, 'kiwi', 0)).toBe(-1);
		expect(typeaheadIndex(items, 'av', 0)).toBe(-1);
		expect(typeaheadIndex(items, '', 0)).toBe(-1);
		expect(typeaheadIndex([], 'a', -1)).toBe(-1);
	});
});

describe('labelsOf', () => {
	it('keeps each item’s label and drops disabled, so the keys reach every item', () => {
		const items = [
			{ value: 'new', label: 'New' },
			{ value: 'print', label: 'Print', disabled: true }
		];
		expect(labelsOf(items)).toEqual([{ label: 'New' }, { label: 'Print' }]);
	});
});

describe('isPrintableKey', () => {
	it('accepts a key that types one character', () => {
		expect(isPrintableKey(press('a') as KeyboardEvent)).toBe(true);
		expect(isPrintableKey(press(' ') as KeyboardEvent)).toBe(true);
		expect(isPrintableKey(press('😀') as KeyboardEvent)).toBe(true);
	});

	it('rejects named keys and shortcuts', () => {
		expect(isPrintableKey(press('Enter') as KeyboardEvent)).toBe(false);
		expect(isPrintableKey(press('a', { ctrlKey: true }) as KeyboardEvent)).toBe(false);
		expect(isPrintableKey(press('a', { metaKey: true }) as KeyboardEvent)).toBe(false);
		expect(isPrintableKey(press('a', { altKey: true }) as KeyboardEvent)).toBe(false);
	});
});

describe('typeaheadQuery', () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('builds a search from characters typed in quick succession', () => {
		const query = typeaheadQuery();
		expect(query.typing).toBe(false);

		expect(query.type('s')).toBe('s');
		vi.advanceTimersByTime(499);
		expect(query.type('r')).toBe('sr');
		expect(query.typing).toBe(true);
	});

	it('starts a new search half a second after the last character', () => {
		const query = typeaheadQuery();
		query.type('s');
		vi.advanceTimersByTime(300);
		query.type('r');

		vi.advanceTimersByTime(499);
		expect(query.typing).toBe(true);
		vi.advanceTimersByTime(1);
		expect(query.typing).toBe(false);
		expect(query.type('b')).toBe('b');
	});

	it('types every printable key into the search, but a Space only once one is under way', () => {
		const query = typeaheadQuery();
		expect(query.types(press(' ') as KeyboardEvent)).toBe(false);
		expect(query.types(press('Enter') as KeyboardEvent)).toBe(false);
		expect(query.types(press('s', { ctrlKey: true }) as KeyboardEvent)).toBe(false);
		expect(query.types(press('s') as KeyboardEvent)).toBe(true);
		query.type('s');
		expect(query.types(press(' ') as KeyboardEvent)).toBe(true);
		vi.advanceTimersByTime(500);
		expect(query.types(press(' ') as KeyboardEvent)).toBe(false);
	});
});
