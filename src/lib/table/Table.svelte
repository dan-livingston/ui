<!--
	Rows of data under column headers, following the WAI-ARIA table pattern, with the column headers
	of its sortable table example: https://www.w3.org/WAI/ARIA/apg/patterns/table/
	https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/
-->
<script lang="ts" generics="Row extends object">
	import '../styles/tokens.css';
	import {
		cellText,
		nextSort,
		sortedColumn,
		sortRows,
		type TableColumn,
		type TableProps
	} from './table.js';

	let {
		columns,
		rows,
		caption,
		rowHeader,
		sort = $bindable(),
		onsortchange,
		cell,
		empty,
		class: className,
		ref = $bindable(),
		...rest
	}: TableProps<Row> = $props();

	const sorted = $derived(sortedColumn(columns, sort));
	const shown = $derived(sortRows(rows, columns, sort));

	function sortBy(column: TableColumn<Row>) {
		const next = nextSort(sort, column.key);
		sort = next;
		onsortchange?.(next);
	}

	const directionOf = (column: TableColumn<Row>) =>
		column === sorted ? sort?.direction : undefined;
</script>

{#snippet content(row: Row, column: TableColumn<Row>)}
	{#if cell}
		{@render cell(row, column)}
	{:else}
		{cellText(row[column.key])}
	{/if}
{/snippet}

<table {...rest} bind:this={ref} class={['table', className]}>
	{#if caption !== undefined}
		<caption class="caption">{caption}</caption>
	{/if}
	<thead>
		<tr>
			{#each columns as column (column.key)}
				{@const direction = directionOf(column)}
				<th
					scope="col"
					class={['header', column.align, column.sortable && 'sortable']}
					aria-sort={direction}
				>
					{#if column.sortable}
						<button type="button" class="sort" onclick={() => sortBy(column)}>
							<span class="hit-area" aria-hidden="true"></span>
							{column.label}
							<svg class={['sort-icon', direction]} viewBox="0 0 16 16" aria-hidden="true">
								{#if direction !== 'descending'}
									<path class="up" d="M4.5 6.5 8 3l3.5 3.5" />
								{/if}
								{#if direction !== 'ascending'}
									<path class="down" d="M4.5 9.5 8 13l3.5-3.5" />
								{/if}
							</svg>
						</button>
					{:else}
						{column.label}
					{/if}
				</th>
			{/each}
		</tr>
	</thead>
	<tbody>
		{#each shown as row (row)}
			<tr>
				{#each columns as column (column.key)}
					{#if column.key === rowHeader}
						<th scope="row" class={['cell', 'row-header', column.align]}>
							{@render content(row, column)}
						</th>
					{:else}
						<td class={['cell', column.align]}>{@render content(row, column)}</td>
					{/if}
				{/each}
			</tr>
		{:else}
			{#if empty}
				<tr>
					<td class="cell empty" colspan={columns.length}>{@render empty()}</td>
				</tr>
			{/if}
		{/each}
	</tbody>
</table>

<style>
	:where(.table) {
		border-collapse: collapse;
		color: var(--ui-color-fg);
	}

	:where(.caption) {
		padding-block-end: var(--ui-space-2);
		font-size: var(--ui-font-size-heading);
		font-weight: var(--ui-font-weight-heading);
		line-height: var(--ui-line-height-heading);
		text-align: start;
	}

	:where(.header, .cell) {
		padding-block: var(--ui-space-2);
		padding-inline: var(--ui-space-3);
		border-block-end: var(--ui-border-width) solid var(--ui-color-border);
		text-align: start;
		vertical-align: top;
	}

	:where(.header) {
		border-block-end-width: calc(2 * var(--ui-border-width));
		font-weight: var(--ui-font-weight-heading);
		vertical-align: bottom;
	}

	/*
		The sort button's hit area fills its header cell, as in the APG example. The area is positioned
		against the cell rather than sizing the button, because Firefox doesn't resolve a percentage
		block size inside a table cell, and a pseudo-element can't keep zero specificity.
	*/
	:where(.sortable) {
		position: relative;
	}

	:where(.hit-area) {
		position: absolute;
		inset: 0;
	}

	:where(.row-header) {
		font-weight: var(--ui-font-weight-heading);
	}

	:where(.end) {
		font-variant-numeric: tabular-nums;
		text-align: end;
	}

	:where(.empty) {
		color: var(--ui-color-fg-muted);
		text-align: center;
	}

	:where(.sort) {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-1);
		margin: 0;
		padding: 0;
		border: none;
		border-radius: var(--ui-radius-sm);
		background: transparent;
		color: inherit;
		font: inherit;
		text-align: inherit;
		cursor: pointer;

		&:where(:hover) {
			color: var(--ui-color-accent);
		}

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: var(--ui-focus-ring-width);
		}
	}

	:where(.sort-icon) {
		flex: none;
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
		stroke-linecap: round;
		stroke-linejoin: round;
		color: var(--ui-color-fg-muted);

		@media (forced-colors: active) {
			color: ButtonText;
		}

		&:where(.ascending, .descending) {
			color: inherit;
		}
	}
</style>
