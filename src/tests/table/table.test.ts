import { describe, expect, it } from 'vitest';
import { compareValues, type TableColumn } from '#lib';
import {
	cellText,
	nextSort,
	regionLabelledBy,
	selectAllState,
	setSelected,
	sortDirectionOf,
	sortedColumn,
	sortRows
} from '#lib/table/table.js';
import {
	chemicalElements,
	elementColumns,
	namesOf,
	type ChemicalElement
} from '../fixtures/chemical-elements.js';

describe('compareValues', () => {
	it('orders numbers by size, not as text', () => {
		expect([10, 9, 100, -1].toSorted(compareValues)).toEqual([-1, 9, 10, 100]);
	});

	it('puts NaN before every other number, consistently', () => {
		expect([3, NaN, -Infinity, 1, NaN].toSorted(compareValues)).toEqual([
			NaN,
			NaN,
			-Infinity,
			1,
			3
		]);
		expect(compareValues(NaN, NaN)).toBe(0);
		expect(compareValues(NaN, -Infinity)).toBeLessThan(0);
	});

	it('puts an invalid date before every valid one, consistently', () => {
		const invalid = new Date(NaN);
		const valid = new Date(2024, 0, 1);

		expect(compareValues(invalid, valid)).toBeLessThan(0);
		expect(compareValues(valid, invalid)).toBeGreaterThan(0);
		expect(compareValues(invalid, new Date(NaN))).toBe(0);
		expect([valid, invalid].toSorted(compareValues)).toEqual([invalid, valid]);
	});

	it('orders dates by time', () => {
		const dates = [new Date(2024, 5, 1), new Date(2023, 0, 1), new Date(2024, 0, 1)];

		expect(dates.toSorted(compareValues)).toEqual([dates[1], dates[2], dates[0]]);
	});

	it('orders text alphabetically, ignoring case', () => {
		expect(['Banana', 'apple', 'cherry'].toSorted(compareValues)).toEqual([
			'apple',
			'Banana',
			'cherry'
		]);
	});

	it('compares the digits in text as numbers', () => {
		expect(['Item 10', 'Item 9', 'Item 1'].toSorted(compareValues)).toEqual([
			'Item 1',
			'Item 9',
			'Item 10'
		]);
	});

	it('orders accented letters beside their base letters', () => {
		expect(['zebra', 'éclair', 'eagle'].toSorted(compareValues)).toEqual([
			'eagle',
			'éclair',
			'zebra'
		]);
	});

	it('compares mixed types as text', () => {
		expect(compareValues(2, '10')).toBeLessThan(0);
		expect(compareValues('b', 1)).toBeGreaterThan(0);
	});

	it('treats a missing value as empty text, before any other', () => {
		expect(compareValues(null, undefined)).toBe(0);
		expect(compareValues(null, '')).toBe(0);
		expect(compareValues('a', null)).toBeGreaterThan(0);
		expect(compareValues(undefined, 'a')).toBeLessThan(0);
	});

	it('finds equal values equal', () => {
		expect(compareValues(3, 3)).toBe(0);
		expect(compareValues('same', 'same')).toBe(0);
	});
});

describe('cellText', () => {
	it.each([
		[42, '42'],
		['text', 'text'],
		[false, 'false'],
		[0, '0'],
		[10n, '10'],
		[new Date(Date.UTC(2026, 0, 2, 3, 4, 5)), '2026-01-02T03:04:05.000Z'],
		[new Date(NaN), ''],
		[null, ''],
		[undefined, ''],
		[{ name: 'object' }, ''],
		[['a', 'b'], ''],
		[Symbol('symbol'), '']
	])('shows %o as %o', (value, text) => {
		expect(cellText(value)).toBe(text);
	});
});

describe('sortedColumn', () => {
	it('finds the sortable column a sort names', () => {
		expect(sortedColumn(elementColumns, { column: 'number', direction: 'descending' })).toBe(
			elementColumns[2]
		);
	});

	it('ignores a sort on a column that isn’t sortable', () => {
		expect(sortedColumn(elementColumns, { column: 'mass', direction: 'ascending' })).toBe(
			undefined
		);
	});

	it('ignores a sort on a column that doesn’t exist, or no sort', () => {
		expect(sortedColumn(elementColumns, { column: 'weight', direction: 'ascending' })).toBe(
			undefined
		);
		expect(sortedColumn(elementColumns, undefined)).toBe(undefined);
	});
});

describe('sortDirectionOf', () => {
	it('gives the direction of the sortable column a sort names', () => {
		const sort = { column: 'number', direction: 'descending' } as const;

		expect(sortDirectionOf(elementColumns, sort, elementColumns[2])).toBe('descending');
	});

	it('gives no direction for any other column', () => {
		const sort = { column: 'number', direction: 'descending' } as const;

		expect(sortDirectionOf(elementColumns, sort, elementColumns[0])).toBe(undefined);
	});

	it('gives no direction for a column that isn’t sortable, or without a sort', () => {
		expect(
			sortDirectionOf(elementColumns, { column: 'mass', direction: 'ascending' }, elementColumns[3])
		).toBe(undefined);
		expect(sortDirectionOf(elementColumns, undefined, elementColumns[0])).toBe(undefined);
	});
});

describe('sortRows', () => {
	it('keeps the rows in order without a sort', () => {
		const rows = sortRows(chemicalElements, elementColumns, undefined);

		expect(rows).toEqual(chemicalElements);
		expect(rows).not.toBe(chemicalElements);
	});

	it('sorts text columns ascending and descending', () => {
		expect(
			namesOf(
				sortRows(chemicalElements, elementColumns, { column: 'name', direction: 'ascending' })
			)
		).toEqual(['Carbon', 'Helium', 'Hydrogen', 'Iron', 'Oxygen']);
		expect(
			namesOf(
				sortRows(chemicalElements, elementColumns, { column: 'name', direction: 'descending' })
			)
		).toEqual(['Oxygen', 'Iron', 'Hydrogen', 'Helium', 'Carbon']);
	});

	it('sorts number columns by size', () => {
		expect(
			namesOf(
				sortRows(chemicalElements, elementColumns, { column: 'number', direction: 'ascending' })
			)
		).toEqual(['Hydrogen', 'Helium', 'Carbon', 'Oxygen', 'Iron']);
	});

	it('leaves the rows it was given in their order', () => {
		const rows = [...chemicalElements];

		sortRows(rows, elementColumns, { column: 'name', direction: 'ascending' });

		expect(rows).toEqual(chemicalElements);
	});

	it('ignores a sort on a column that isn’t sortable', () => {
		expect(
			sortRows(chemicalElements, elementColumns, { column: 'mass', direction: 'descending' })
		).toEqual(chemicalElements);
	});

	it('sorts by a column’s own compare, reversed for descending', () => {
		const bySymbolLength: TableColumn<ChemicalElement>[] = [
			{
				key: 'symbol',
				label: 'Symbol',
				sortable: true,
				compare: (a, b) => a.symbol.length - b.symbol.length
			}
		];

		expect(
			namesOf(
				sortRows(chemicalElements, bySymbolLength, { column: 'symbol', direction: 'ascending' })
			)
		).toEqual(['Oxygen', 'Hydrogen', 'Carbon', 'Iron', 'Helium']);
		expect(
			namesOf(
				sortRows(chemicalElements, bySymbolLength, { column: 'symbol', direction: 'descending' })
			)
		).toEqual(['Iron', 'Helium', 'Oxygen', 'Hydrogen', 'Carbon']);
	});
});

describe('nextSort', () => {
	it('sorts an unsorted table ascending by the column pressed', () => {
		expect(nextSort(undefined, 'name')).toEqual({ column: 'name', direction: 'ascending' });
	});

	it('turns an ascending column descending', () => {
		expect(nextSort({ column: 'name', direction: 'ascending' }, 'name')).toEqual({
			column: 'name',
			direction: 'descending'
		});
	});

	it('turns a descending column ascending', () => {
		expect(nextSort({ column: 'name', direction: 'descending' }, 'name')).toEqual({
			column: 'name',
			direction: 'ascending'
		});
	});

	it('starts another column ascending, whatever the current direction', () => {
		expect(nextSort({ column: 'name', direction: 'ascending' }, 'symbol')).toEqual({
			column: 'symbol',
			direction: 'ascending'
		});
		expect(nextSort({ column: 'name', direction: 'descending' }, 'symbol')).toEqual({
			column: 'symbol',
			direction: 'ascending'
		});
	});
});

describe('setSelected', () => {
	it('adds a row’s value when checked', () => {
		expect(setSelected(['O'], ['H'], true)).toEqual(['O', 'H']);
	});

	it('adds a value already selected only once', () => {
		expect(setSelected(['O', 'H'], ['H'], true)).toEqual(['O', 'H']);
	});

	it('leaves the selection it was given unchanged', () => {
		const selection = ['O'];
		setSelected(selection, ['H'], true);
		expect(selection).toEqual(['O']);
	});

	it('adds every value when checked, after those selected elsewhere', () => {
		expect(setSelected(['Ne', 'H'], ['O', 'H', 'Fe'], true)).toEqual(['Ne', 'O', 'H', 'Fe']);
	});

	it('removes every value when unchecked, keeping those selected elsewhere', () => {
		expect(setSelected(['Ne', 'O', 'H'], ['O', 'H', 'Fe'], false)).toEqual(['Ne']);
	});
});

describe('selectAllState', () => {
	it('is checked while every value is selected', () => {
		expect(selectAllState(['Ne', 'H', 'O'], ['O', 'H'])).toEqual({
			checked: true,
			indeterminate: false
		});
	});

	it('is mixed while only some values are selected', () => {
		expect(selectAllState(['H'], ['O', 'H'])).toEqual({ checked: false, indeterminate: true });
	});

	it('is unchecked while no value is selected, whatever is selected elsewhere', () => {
		expect(selectAllState(['Ne'], ['O', 'H'])).toEqual({ checked: false, indeterminate: false });
	});

	it('is unchecked while there are no values', () => {
		expect(selectAllState(['Ne'], [])).toEqual({ checked: false, indeterminate: false });
	});
});

describe('regionLabelledBy', () => {
	it('takes the table’s aria-labelledby over its aria-label and caption', () => {
		expect(regionLabelledBy('heading', 'Elements list', 'caption-1')).toBe('heading');
	});

	it('leaves the name to the copied aria-label over the caption', () => {
		expect(regionLabelledBy(undefined, 'Elements list', 'caption-1')).toBeUndefined();
	});

	it('falls back on the caption', () => {
		expect(regionLabelledBy(undefined, undefined, 'caption-1')).toBe('caption-1');
		expect(regionLabelledBy(null, null, 'caption-1')).toBe('caption-1');
	});

	it('is undefined with nothing to name the table', () => {
		expect(regionLabelledBy(undefined, undefined, undefined)).toBeUndefined();
	});
});
