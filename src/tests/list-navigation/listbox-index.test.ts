import { describe, expect, it } from 'vitest';
import { listboxIndex } from '#lib/list-navigation/listbox-index.js';
import { labelledItem as option } from '../fixtures/labelled-item.js';

describe('listboxIndex', () => {
	const options = [
		option('A', true),
		option('B'),
		option('C', true),
		option('D'),
		option('E', true)
	];

	it('moves to the next or previous enabled option with the arrows', () => {
		expect(listboxIndex(options, 1, 'ArrowDown')).toBe(3);
		expect(listboxIndex(options, 3, 'ArrowUp')).toBe(1);
	});

	it('stays on the first or last enabled option rather than wrapping', () => {
		expect(listboxIndex(options, 3, 'ArrowDown')).toBe(3);
		expect(listboxIndex(options, 1, 'ArrowUp')).toBe(1);
	});

	it('moves to the first or last enabled option with Home and End', () => {
		expect(listboxIndex(options, 3, 'Home')).toBe(1);
		expect(listboxIndex(options, 1, 'End')).toBe(3);
	});

	it('moves ten enabled options with Page Down and Page Up, stopping at the ends', () => {
		const many = Array.from({ length: 30 }, (_, index) => option(`${index}`, index === 5));

		expect(listboxIndex(many, 0, 'PageDown')).toBe(11);
		expect(listboxIndex(many, 11, 'PageUp')).toBe(0);
		expect(listboxIndex(many, 25, 'PageDown')).toBe(29);
		expect(listboxIndex(many, 3, 'PageUp')).toBe(0);
	});

	it('returns undefined for a key that does not move', () => {
		expect(listboxIndex(options, 1, 'ArrowLeft')).toBeUndefined();
	});
});
