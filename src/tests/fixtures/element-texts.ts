import type { Locator } from 'vitest/browser';

/** The text of each element, trimmed, in order: the browser's twin of `texts` in server-html.ts. */
export const textsOf = (elements: readonly Element[]): string[] =>
	elements.map((element) => element.textContent.trim());

/** A table's body rows, its header row left out. */
export const bodyRowsOf = (table: Locator): Locator[] => table.getByRole('row').all().slice(1);

/** A row's cells, a table's or a grid's, row headers included, queried by role, in order. */
export const cellsOf = (row: Locator): Element[] =>
	row.getByRole('rowheader').or(row.getByRole('cell')).or(row.getByRole('gridcell')).elements();

/** The text of each body row's first cell, row header or not, in the order the rows show. */
export const firstColumnOf = (table: Locator): string[] =>
	textsOf(bodyRowsOf(table).map((row) => cellsOf(row)[0]));
