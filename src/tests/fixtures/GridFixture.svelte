<!--
	A grid of chemical elements whose snippets are switched on with plain flags, so a server render
	driven from the browser, where props must be serializable, can still cover them. `copies` renders
	several side by side.
-->
<script lang="ts">
	import { Grid, type GridProps, type TableColumn } from '#lib';
	import { chemicalElements, elementColumns, type ChemicalElement } from './chemical-elements.js';

	let {
		rows = chemicalElements,
		columns = elementColumns,
		boldCells = false,
		withLinks = false,
		withActions = false,
		withInputs = false,
		withSliders = false,
		removeDisabled = false,
		removeInert = false,
		withEmpty = false,
		copies = 1,
		...props
	}: Omit<GridProps<ChemicalElement>, 'rows' | 'columns' | 'cell' | 'empty'> & {
		rows?: ChemicalElement[];
		columns?: TableColumn<ChemicalElement>[];
		boldCells?: boolean;
		/** Makes each name a link, the one widget in its cell. */
		withLinks?: boolean;
		/** Puts two buttons in each atomic mass cell. */
		withActions?: boolean;
		/** Makes each symbol a text input, which uses the arrow keys itself, beside a Clear button. */
		withInputs?: boolean;
		/**
		 * Makes each atomic number an ARIA slider, and each atomic mass a range input, which use the
		 * arrow keys themselves.
		 */
		withSliders?: boolean;
		/** Disables each Remove button `withActions` renders. */
		removeDisabled?: boolean;
		/** Makes each Remove button `withActions` renders inert. */
		removeInert?: boolean;
		withEmpty?: boolean;
		copies?: number;
	} = $props();

	const custom = $derived(boldCells || withLinks || withActions || withInputs || withSliders);
</script>

{#snippet content(row: ChemicalElement, column: TableColumn<ChemicalElement>)}
	{#if withLinks && column.key === 'name'}
		<a href="#{row.name}">{row.name}</a>
	{:else if withActions && column.key === 'mass'}
		<button type="button">Copy {row.name}</button>
		<button type="button" disabled={removeDisabled} inert={removeInert}>Remove {row.name}</button>
	{:else if withInputs && column.key === 'symbol'}
		<input aria-label="Symbol of {row.name}" value={row.symbol} />
		<button type="button">Clear {row.name}</button>
	{:else if withSliders && column.key === 'number'}
		<span
			role="slider"
			tabindex="0"
			aria-label="Atomic number of {row.name}"
			aria-valuenow={row.number}
			aria-valuemin={1}
			aria-valuemax={118}
		>
			{row.number}
		</span>
	{:else if withSliders && column.key === 'mass'}
		<input type="range" aria-label="Atomic mass of {row.name}" min="0" max="60" value={row.mass} />
	{:else if boldCells}
		<strong>{row[column.key]}</strong>
	{:else}
		{row[column.key]}
	{/if}
{/snippet}

{#snippet noRows()}
	No elements found
{/snippet}

{#each { length: copies }, copy (copy)}
	<Grid
		{rows}
		{columns}
		cell={custom ? content : undefined}
		empty={withEmpty ? noRows : undefined}
		{...props}
	/>
{/each}
