<!--
	A table of chemical elements whose snippets and compare function are switched on with plain
	flags, so a server render driven from the browser, where props must be serializable, can still
	cover them. `copies` renders several side by side.
-->
<script lang="ts">
	import { Table, type TableColumn, type TableProps } from '#lib';
	import {
		chemicalElements,
		discoveries,
		elementColumns,
		type ChemicalElement
	} from './chemical-elements.js';

	let {
		rows = chemicalElements,
		columns = elementColumns,
		boldCells = false,
		withEmpty = false,
		symbolByLength = false,
		withDiscovery = false,
		copies = 1,
		...props
	}: Omit<TableProps<ChemicalElement>, 'rows' | 'columns' | 'cell' | 'empty'> & {
		rows?: ChemicalElement[];
		columns?: TableColumn<ChemicalElement>[];
		boldCells?: boolean;
		withEmpty?: boolean;
		symbolByLength?: boolean;
		/** Adds a column of dates, some missing, which a server render can't take as a prop. */
		withDiscovery?: boolean;
		copies?: number;
	} = $props();

	const comparedColumns = $derived(
		symbolByLength
			? columns.map((column) =>
					column.key === 'symbol'
						? {
								...column,
								compare: (a: ChemicalElement, b: ChemicalElement) =>
									a.symbol.length - b.symbol.length
							}
						: column
				)
			: columns
	);
	const shownColumns = $derived(
		withDiscovery
			? [...comparedColumns, { key: 'discovered' as const, label: 'Discovered' }]
			: comparedColumns
	);
	const shownRows = $derived(
		withDiscovery ? rows.map((row) => ({ ...row, discovered: discoveries[row.name] })) : rows
	);
</script>

{#snippet bold(row: ChemicalElement, column: TableColumn<ChemicalElement>)}
	<strong>{row[column.key]}</strong>
{/snippet}

{#snippet noRows()}
	No elements found
{/snippet}

{#each { length: copies }, copy (copy)}
	<Table
		rows={shownRows}
		columns={shownColumns}
		cell={boldCells ? bold : undefined}
		empty={withEmpty ? noRows : undefined}
		{...props}
	/>
{/each}
