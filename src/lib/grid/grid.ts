import type { Snippet } from 'svelte';
import type { ClassValue, HTMLTableAttributes } from 'svelte/elements';
import { arrowSteps } from '../list-navigation/list-navigation.js';
import { clamp } from '../range/range.js';
import type { TableColumn, TableSort } from '../table/table.js';

/** A cell by its row, counting the header row as 0, and its column, both from 0. */
export interface GridPosition {
	row: number;
	column: number;
}

/** How many rows Page Up and Page Down move past. */
const pageSize = 10;

/**
 * `position` moved into a grid whose rows hold `rowLengths` cells each: onto the last row or
 * column past either end, as a row that shrank or a shorter row, such as the empty row's one
 * cell, needs. Undefined when the grid has no cells.
 */
export function clampPosition(
	{ row, column }: GridPosition,
	rowLengths: readonly number[]
): GridPosition | undefined {
	const lastRow = rowLengths.length - 1;
	if (lastRow < 0) return undefined;
	const clampedRow = clamp(row, 0, lastRow);
	const length = rowLengths[clampedRow];
	if (length === 0) return undefined;
	return { row: clampedRow, column: clamp(column, 0, length - 1) };
}

/**
 * The cell a key moves focus to from `from`, following the WAI-ARIA data grid: the arrows step one
 * cell, Page Down and Page Up step ten rows, Home and End go to either end of the row, and with
 * Control to the first cell of the first row and the last cell of the last row. Focus never wraps:
 * at an edge it stays where it is. Undefined for a key that doesn't move focus, or one held with
 * Alt, Meta or, other than Home and End, Control. `direction`, a computed `direction`, swaps Left
 * and Right in right-to-left text.
 */
export function positionForKey(
	from: GridPosition,
	{ key, ctrlKey, altKey, metaKey }: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'altKey' | 'metaKey'>,
	rowLengths: readonly number[],
	direction: string
): GridPosition | undefined {
	// Other modified keys belong to the browser and assistive technology.
	if (altKey || metaKey) return undefined;
	const lastRow = rowLengths.length - 1;
	const lastColumn = (row: number) => rowLengths[row] - 1;
	const to = (row: number, column: number) => clampPosition({ row, column }, rowLengths);

	if (ctrlKey) {
		if (key === 'Home') return to(0, 0);
		if (key === 'End') return to(lastRow, lastColumn(lastRow));
		return undefined;
	}

	const step = arrowSteps('horizontal', direction).get(key);
	if (step !== undefined) return to(from.row, from.column + step);
	switch (key) {
		case 'ArrowDown':
			return to(from.row + 1, from.column);
		case 'ArrowUp':
			return to(from.row - 1, from.column);
		case 'PageDown':
			return to(from.row + pageSize, from.column);
		case 'PageUp':
			return to(from.row - pageSize, from.column);
		case 'Home':
			return to(from.row, 0);
		case 'End':
			return to(from.row, lastColumn(from.row));
		default:
			return undefined;
	}
}

/** Attributes Grid sets on its element itself; consumers can't override them. */
type OwnedGridAttribute = 'role' | 'children' | `bind:${string}`;

interface GridOwnProps<Row extends object> {
	columns: TableColumn<Row>[];
	/** Each row must be a distinct object. */
	rows: Row[];
	/**
	 * Shown above the grid, and names it. Without it, name the grid with `aria-label` or
	 * `aria-labelledby`.
	 */
	caption?: string;
	/** The key of the column whose cells name their rows, such as a name column. */
	rowHeader?: keyof Row & string;
	/** The column the rows are sorted by. Only a sortable column sorts them. */
	sort?: TableSort;
	onsortchange?: (sort: TableSort) => void;
	/**
	 * Renders a cell's content in place of the row's value for its column. A cell holding one
	 * button, link, checkbox or the like passes focus to it; one holding more, or a widget that uses
	 * the arrow keys, such as a text input or a slider, takes focus itself, and Enter or F2 moves
	 * focus in. Typing a character in a cell holding a text field moves focus into the field.
	 */
	cell?: Snippet<[Row, TableColumn<Row>]>;
	/** Shown in a row of its own while there are no rows. */
	empty?: Snippet;
	class?: ClassValue;
	ref?: HTMLTableElement | null;
}

/** Every other attribute goes to the `table` element. */
export interface GridProps<Row extends object>
	extends
		GridOwnProps<Row>,
		Omit<HTMLTableAttributes, OwnedGridAttribute | keyof GridOwnProps<Row>> {}
