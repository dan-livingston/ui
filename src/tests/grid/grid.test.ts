import { describe, expect, it } from 'vitest';
import { clampPosition, positionForKey, type GridPosition } from '#lib/grid/grid.js';
import { press } from '../fixtures/key-press.js';

/** A header row and 24 body rows of four cells each. */
const rowLengths = Array.from({ length: 25 }, () => 4);

const at = (row: number, column: number): GridPosition => ({ row, column });

const move = (from: GridPosition, name: string, direction = 'ltr', lengths = rowLengths) =>
	positionForKey(from, press(name), lengths, direction);

describe('positionForKey', () => {
	it('steps one cell with each arrow key', () => {
		expect(move(at(3, 1), 'ArrowRight')).toEqual(at(3, 2));
		expect(move(at(3, 1), 'ArrowLeft')).toEqual(at(3, 0));
		expect(move(at(3, 1), 'ArrowDown')).toEqual(at(4, 1));
		expect(move(at(3, 1), 'ArrowUp')).toEqual(at(2, 1));
	});

	it('swaps Left and Right in right-to-left text', () => {
		expect(move(at(3, 1), 'ArrowRight', 'rtl')).toEqual(at(3, 0));
		expect(move(at(3, 1), 'ArrowLeft', 'rtl')).toEqual(at(3, 2));
		expect(move(at(3, 1), 'ArrowDown', 'rtl')).toEqual(at(4, 1));
	});

	it('stays put at each edge rather than wrapping', () => {
		expect(move(at(3, 3), 'ArrowRight')).toEqual(at(3, 3));
		expect(move(at(3, 0), 'ArrowLeft')).toEqual(at(3, 0));
		expect(move(at(24, 2), 'ArrowDown')).toEqual(at(24, 2));
		expect(move(at(0, 2), 'ArrowUp')).toEqual(at(0, 2));
	});

	it('moves ten rows with Page Down and Page Up, stopping at the first and last rows', () => {
		expect(move(at(2, 1), 'PageDown')).toEqual(at(12, 1));
		expect(move(at(20, 1), 'PageDown')).toEqual(at(24, 1));
		expect(move(at(14, 1), 'PageUp')).toEqual(at(4, 1));
		expect(move(at(6, 1), 'PageUp')).toEqual(at(0, 1));
	});

	it('goes to either end of the row with Home and End', () => {
		expect(move(at(5, 2), 'Home')).toEqual(at(5, 0));
		expect(move(at(5, 1), 'End')).toEqual(at(5, 3));
	});

	it('goes to the first and last cell of the grid with Control+Home and Control+End', () => {
		expect(positionForKey(at(5, 2), press('Home', { ctrlKey: true }), rowLengths, 'ltr')).toEqual(
			at(0, 0)
		);
		expect(positionForKey(at(5, 2), press('End', { ctrlKey: true }), rowLengths, 'ltr')).toEqual(
			at(24, 3)
		);
	});

	it('leaves other keys, and keys held with Alt, Meta or Control, to the browser', () => {
		expect(move(at(1, 1), 'Enter')).toBeUndefined();
		expect(move(at(1, 1), 'a')).toBeUndefined();
		expect(positionForKey(at(1, 1), press('ArrowDown', { ctrlKey: true }), rowLengths, 'ltr')).toBe(
			undefined
		);
		expect(positionForKey(at(1, 1), press('ArrowLeft', { altKey: true }), rowLengths, 'ltr')).toBe(
			undefined
		);
		expect(positionForKey(at(1, 1), press('Home', { metaKey: true }), rowLengths, 'ltr')).toBe(
			undefined
		);
	});

	it('moves onto the one cell of a shorter row, and up from it to the first column', () => {
		const withEmptyRow = [4, 1];
		expect(move(at(0, 3), 'ArrowDown', 'ltr', withEmptyRow)).toEqual(at(1, 0));
		expect(move(at(1, 0), 'End', 'ltr', withEmptyRow)).toEqual(at(1, 0));
		expect(move(at(1, 0), 'ArrowUp', 'ltr', withEmptyRow)).toEqual(at(0, 0));
	});
});

describe('clampPosition', () => {
	it('keeps a position inside the grid', () => {
		expect(clampPosition(at(2, 1), [4, 4, 4])).toEqual(at(2, 1));
	});

	it('moves a position past the last row or column onto it', () => {
		expect(clampPosition(at(9, 7), [4, 4, 4])).toEqual(at(2, 3));
		expect(clampPosition(at(3, 2), [4, 1])).toEqual(at(1, 0));
	});

	it('finds no position in a grid with no cells', () => {
		expect(clampPosition(at(0, 0), [])).toBeUndefined();
		expect(clampPosition(at(0, 0), [0])).toBeUndefined();
	});
});
