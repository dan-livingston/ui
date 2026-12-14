import { describe, expect, it } from 'vitest';
import { checkedValue, radioIndex } from '#lib/radio-group/radio-group.js';
import { labelledItem as option } from '../fixtures/labelled-item.js';

const options = [option('A'), option('B', true), option('C'), option('D', true)];

describe('radioIndex', () => {
	it.each([
		['ArrowDown', 0, 2],
		['ArrowRight', 0, 2],
		['ArrowUp', 2, 0],
		['ArrowLeft', 2, 0]
	])('moves %s from %i to %i, skipping disabled options', (key, from, to) => {
		expect(radioIndex(options, from, key, 'ltr')).toBe(to);
	});

	it('wraps around the ends', () => {
		expect(radioIndex(options, 2, 'ArrowDown', 'ltr')).toBe(0);
		expect(radioIndex(options, 0, 'ArrowUp', 'ltr')).toBe(2);
	});

	it('swaps Left and Right, but not Up and Down, in right-to-left text', () => {
		expect(radioIndex(options, 0, 'ArrowLeft', 'rtl')).toBe(2);
		expect(radioIndex(options, 2, 'ArrowRight', 'rtl')).toBe(0);
		expect(radioIndex(options, 0, 'ArrowDown', 'rtl')).toBe(2);
		expect(radioIndex(options, 2, 'ArrowUp', 'rtl')).toBe(0);
	});

	it.each(['Home', 'End', 'Enter', ' ', 'a'])('ignores %j', (key) => {
		expect(radioIndex(options, 0, key, 'ltr')).toBeUndefined();
	});

	it('returns -1 when every option is disabled', () => {
		expect(radioIndex([option('A', true)], 0, 'ArrowDown', 'ltr')).toBe(-1);
	});
});

describe('checkedValue', () => {
	it('keeps a value that names an option, disabled ones included', () => {
		expect(checkedValue(options, 'c')).toBe('c');
		expect(checkedValue(options, 'b')).toBe('b');
	});

	it('drops a value that names no option', () => {
		expect(checkedValue(options, 'z')).toBeUndefined();
		expect(checkedValue(options, undefined)).toBeUndefined();
	});
});
