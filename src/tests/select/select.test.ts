import { describe, expect, it } from 'vitest';
import { indexForKey, isPrintableKey, typeaheadIndex } from '#lib/select/select.js';
import { labelledItem as option } from '../fixtures/labelled-item.js';

describe('indexForKey', () => {
	const options = [
		option('A', true),
		option('B'),
		option('C', true),
		option('D'),
		option('E', true)
	];

	it('moves to the next or previous enabled option with the arrows', () => {
		expect(indexForKey(options, 1, 'ArrowDown')).toBe(3);
		expect(indexForKey(options, 3, 'ArrowUp')).toBe(1);
	});

	it('stays on the first or last enabled option rather than wrapping', () => {
		expect(indexForKey(options, 3, 'ArrowDown')).toBe(3);
		expect(indexForKey(options, 1, 'ArrowUp')).toBe(1);
	});

	it('moves to the first or last enabled option with Home and End', () => {
		expect(indexForKey(options, 3, 'Home')).toBe(1);
		expect(indexForKey(options, 1, 'End')).toBe(3);
	});

	it('moves ten enabled options with Page Down and Page Up, stopping at the ends', () => {
		const many = Array.from({ length: 30 }, (_, index) => option(`${index}`, index === 5));

		expect(indexForKey(many, 0, 'PageDown')).toBe(11);
		expect(indexForKey(many, 11, 'PageUp')).toBe(0);
		expect(indexForKey(many, 25, 'PageDown')).toBe(29);
		expect(indexForKey(many, 3, 'PageUp')).toBe(0);
	});

	it('returns undefined for a key that does not move', () => {
		expect(indexForKey(options, 1, 'ArrowLeft')).toBeUndefined();
	});
});

describe('typeaheadIndex', () => {
	const options = [
		option('Apple'),
		option('Apricot'),
		option('Avocado', true),
		option('Banana'),
		option('Blueberry')
	];

	it('finds the first enabled option whose label starts with the query, ignoring case', () => {
		expect(typeaheadIndex(options, 'bl', -1)).toBe(4);
		expect(typeaheadIndex(options, 'APR', 0)).toBe(1);
	});

	it('stays on the current option while a longer query still matches it', () => {
		expect(typeaheadIndex(options, 'ap', 0)).toBe(0);
	});

	it('cycles through the options starting with a repeated character, skipping disabled ones', () => {
		expect(typeaheadIndex(options, 'a', -1)).toBe(0);
		expect(typeaheadIndex(options, 'a', 0)).toBe(1);
		expect(typeaheadIndex(options, 'aa', 1)).toBe(0);
		expect(typeaheadIndex(options, 'bbb', 3)).toBe(4);
	});

	it('returns -1 when nothing matches', () => {
		expect(typeaheadIndex(options, 'kiwi', 0)).toBe(-1);
		expect(typeaheadIndex(options, 'av', 0)).toBe(-1);
		expect(typeaheadIndex(options, '', 0)).toBe(-1);
		expect(typeaheadIndex([], 'a', -1)).toBe(-1);
	});
});

describe('isPrintableKey', () => {
	const key = (init: KeyboardEventInit) =>
		({ ctrlKey: false, metaKey: false, altKey: false, ...init }) as KeyboardEvent;

	it('accepts a key that types one character', () => {
		expect(isPrintableKey(key({ key: 'a' }))).toBe(true);
		expect(isPrintableKey(key({ key: ' ' }))).toBe(true);
		expect(isPrintableKey(key({ key: '😀' }))).toBe(true);
	});

	it('rejects named keys and shortcuts', () => {
		expect(isPrintableKey(key({ key: 'Enter' }))).toBe(false);
		expect(isPrintableKey(key({ key: 'a', ctrlKey: true }))).toBe(false);
		expect(isPrintableKey(key({ key: 'a', metaKey: true }))).toBe(false);
		expect(isPrintableKey(key({ key: 'a', altKey: true }))).toBe(false);
	});
});
