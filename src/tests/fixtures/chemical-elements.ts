import type { TableColumn, TableSort } from '#lib';

export interface ChemicalElement {
	name: string;
	symbol: string;
	number: number;
	mass: number;
	/** When it was discovered, or null for an element known since antiquity. */
	discovered?: Date | null;
}

/**
 * Rows for table tests, in an order that differs from each column's sorted order: by name,
 * symbol and atomic number, each sort moves rows.
 */
export const chemicalElements: ChemicalElement[] = [
	{ name: 'Oxygen', symbol: 'O', number: 8, mass: 15.999 },
	{ name: 'Hydrogen', symbol: 'H', number: 1, mass: 1.008 },
	{ name: 'Iron', symbol: 'Fe', number: 26, mass: 55.845 },
	{ name: 'Carbon', symbol: 'C', number: 6, mass: 12.011 },
	{ name: 'Helium', symbol: 'He', number: 2, mass: 4.0026 }
];

/** Columns for table tests: three sortable, the last not, and the numbers aligned to the end. */
export const elementColumns: TableColumn<ChemicalElement>[] = [
	{ key: 'name', label: 'Element', sortable: true },
	{ key: 'symbol', label: 'Symbol', sortable: true },
	{ key: 'number', label: 'Atomic number', sortable: true, align: 'end' },
	{ key: 'mass', label: 'Atomic mass', align: 'end' }
];

/** When each of `chemicalElements` was discovered, by name: null for those known since antiquity. */
export const discoveries: Record<string, Date | null> = {
	Oxygen: new Date(Date.UTC(1774, 7, 1)),
	Hydrogen: new Date(Date.UTC(1766, 0, 1)),
	Iron: null,
	Carbon: null,
	Helium: new Date(Date.UTC(1868, 7, 18))
};

/** A sort by the column `column`, in `direction`. */
export const sortedBy = (column: string, direction: TableSort['direction']): TableSort => ({
	column,
	direction
});

/** The element names, in the order the rows `rows` show. */
export const namesOf = (rows: readonly ChemicalElement[]) => rows.map(({ name }) => name);
