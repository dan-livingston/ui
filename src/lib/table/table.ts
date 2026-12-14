import type { Snippet } from 'svelte';
import type { ClassValue, HTMLTableAttributes } from 'svelte/elements';

export type TableSortDirection = 'ascending' | 'descending';

/** The column the rows are sorted by, by its key, and which way. */
export interface TableSort {
	column: string;
	direction: TableSortDirection;
}

/** Which side of its cells a column's content sits on: `end` lines up numbers. */
export type TableAlign = 'start' | 'end';

export interface TableColumn<Row extends object> {
	/** The row property the column shows and sorts by. Keys must be unique. */
	key: keyof Row & string;
	/** The column header's text. */
	label: string;
	/** Makes the header a button that sorts the rows by this column. */
	sortable?: boolean;
	/**
	 * Orders two rows for an ascending sort: negative when `a` comes first. Defaults to comparing
	 * the column's values with `compareValues`.
	 */
	compare?: (a: Row, b: Row) => number;
	align?: TableAlign;
}

/*
	The root collation, rather than the runtime's default locale, so a page rendered on the server
	sorts its rows as the browser that hydrates it does. A column that needs a language's own order
	passes `compare`.
*/
const collator = new Intl.Collator('und', { numeric: true });

/** Orders two numbers, NaN before any other, so a sort stays consistent. */
function compareNumbers(a: number, b: number): number {
	if (Number.isNaN(a) || Number.isNaN(b)) return Number(Number.isNaN(b)) - Number(Number.isNaN(a));
	return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Orders two cell values ascending: numbers by size, dates by time, and anything else as text,
 * with the digits in it compared as numbers. A missing value is empty text, and `NaN` or an
 * invalid date comes before any other number or date.
 */
export function compareValues(a: unknown, b: unknown): number {
	if (typeof a === 'number' && typeof b === 'number') return compareNumbers(a, b);
	if (a instanceof Date && b instanceof Date) return compareNumbers(a.getTime(), b.getTime());
	return collator.compare(cellText(a), cellText(b));
}

/**
 * A cell value as the table shows it by default. A date shows as ISO 8601, which reads the same on
 * the server as in the browser, whatever their time zones. A missing value, an invalid date, or a
 * value of any other type, such as an object, is empty: the cell snippet shows those.
 */
export function cellText(value: unknown): string {
	if (value instanceof Date) return Number.isNaN(value.getTime()) ? '' : value.toISOString();
	switch (typeof value) {
		case 'string':
			return value;
		case 'number':
		case 'bigint':
		case 'boolean':
			return String(value);
		default:
			return '';
	}
}

/** The sortable column `sort` names, if any: a sort on any other column is ignored. */
export function sortedColumn<Row extends object>(
	columns: readonly TableColumn<Row>[],
	sort: TableSort | undefined
): TableColumn<Row> | undefined {
	return columns.find((column) => column.sortable && column.key === sort?.column);
}

/** The way `sort` orders the rows by `column`, or undefined when it doesn't sort by that column. */
export function sortDirectionOf<Row extends object>(
	columns: readonly TableColumn<Row>[],
	sort: TableSort | undefined,
	column: TableColumn<Row>
): TableSortDirection | undefined {
	return sortedColumn(columns, sort) === column ? sort?.direction : undefined;
}

/** `rows` in the order `sort` puts them, stable for equal rows; unsorted when it names no sortable column. */
export function sortRows<Row extends object>(
	rows: readonly Row[],
	columns: readonly TableColumn<Row>[],
	sort: TableSort | undefined
): Row[] {
	const column = sortedColumn(columns, sort);
	if (!column || !sort) return [...rows];
	const { key } = column;
	const compare = column.compare ?? ((a: Row, b: Row) => compareValues(a[key], b[key]));
	const sign = sort.direction === 'descending' ? -1 : 1;
	return rows.toSorted((a, b) => sign * compare(a, b));
}

/**
 * The sort after the header of the column `key` is pressed: a column already sorted ascending
 * turns descending, and any other sort starts the column ascending.
 */
export function nextSort(sort: TableSort | undefined, key: string): TableSort {
	const descending = sort?.column === key && sort.direction === 'ascending';
	return { column: key, direction: descending ? 'descending' : 'ascending' };
}

/** Attributes Table sets on its element itself; consumers can't override them. */
type OwnedTableAttribute = 'children' | `bind:${string}`;

interface TableOwnProps<Row extends object> {
	columns: TableColumn<Row>[];
	/** Each row must be a distinct object. */
	rows: Row[];
	/**
	 * Shown above the table, and names it. Without it, name the table with `aria-label` or
	 * `aria-labelledby`.
	 */
	caption?: string;
	/** The key of the column whose cells name their rows, such as a name column. */
	rowHeader?: keyof Row & string;
	/** The column the rows are sorted by. Only a sortable column sorts them. */
	sort?: TableSort;
	onsortchange?: (sort: TableSort) => void;
	/** Renders a cell's content in place of the row's value for its column. */
	cell?: Snippet<[Row, TableColumn<Row>]>;
	/** Shown in a row of its own while there are no rows. */
	empty?: Snippet;
	class?: ClassValue;
	ref?: HTMLTableElement | null;
}

/** Every other attribute goes to the `table` element. */
export interface TableProps<Row extends object>
	extends
		TableOwnProps<Row>,
		Omit<HTMLTableAttributes, OwnedTableAttribute | keyof TableOwnProps<Row>> {}
