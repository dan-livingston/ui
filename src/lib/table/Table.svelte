<!--
	Rows of data under column headers, following the WAI-ARIA table pattern, with the column headers
	of its sortable table example: https://www.w3.org/WAI/ARIA/apg/patterns/table/
	https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/

	The APG has no pattern for selecting a table's rows. A table isn't a grid, whose cells take
	focus and can carry `aria-selected`, so each row is selected with a native checkbox, as in the
	APG's checkbox pattern: https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/. Assistive technology
	reads its native checked and indeterminate states, the latter as mixed. `indeterminate` is a DOM
	property with no attribute, so until the page hydrates the header's box draws the mixed state
	while its input reports only whether it's checked.

	A table wider than its container scrolls sideways inside a scroller around it. While it does, the
	scroller is a tab stop, so the keyboard can scroll it, and a region named as the table, so a
	screen reader says what took focus, as in https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/.
-->
<script lang="ts" generics="Row extends object">
	import '../styles/tokens.css';
	import { keyboardScrollable } from '../focus/keyboard-scrollable.js';
	import {
		cellText,
		nextSort,
		regionLabelledBy,
		selectAllState,
		setSelected,
		sortDirectionOf,
		sortRows,
		type TableColumn,
		type TableProps,
		type TableSelectionValue
	} from './table.js';

	let {
		columns,
		rows,
		caption,
		rowHeader,
		sort = $bindable(),
		onsortchange,
		selectionKey,
		selection = $bindable([]),
		onselectionchange,
		selectRowLabel,
		selectAllLabel,
		header,
		cell,
		empty,
		class: className,
		style,
		ref = $bindable(),
		...rest
	}: TableProps<Row> = $props();

	const captionId = $props.id();
	const regionLabel = $derived(
		regionLabelledBy(
			rest['aria-labelledby'],
			rest['aria-label'],
			caption === undefined ? undefined : captionId
		)
	);

	const shown = $derived(sortRows(rows, columns, sort));
	// A selection column with no checkboxes would be an empty column, so it needs both.
	const selectable = $derived(selectionKey !== undefined && selectRowLabel !== undefined);
	const shownValues = $derived(
		selectionKey === undefined ? [] : shown.map((row) => row[selectionKey])
	);
	const allSelected = $derived(selectAllState(selection, shownValues));
	const columnCount = $derived(columns.length + (selectable ? 1 : 0));

	function changeSelection(next: TableSelectionValue<Row>[]) {
		selection = next;
		onselectionchange?.(next);
	}

	function sortBy(column: TableColumn<Row>) {
		const next = nextSort(sort, column.key);
		sort = next;
		onsortchange?.(next);
	}
</script>

{#snippet label(column: TableColumn<Row>)}
	{#if header}
		{@render header(column)}
	{:else}
		{column.label}
	{/if}
{/snippet}

<!-- The input covers the cell, so a press anywhere in it toggles the checkbox. -->
{#snippet selectBox(
	name: string,
	checked: boolean,
	indeterminate: boolean,
	disabled: boolean,
	onchange: (checked: boolean) => void
)}
	<input
		type="checkbox"
		class="select-input"
		aria-label={name}
		{checked}
		{indeterminate}
		{disabled}
		onchange={(event) => onchange(event.currentTarget.checked)}
	/>
	<span class={['box', { mixed: indeterminate }]}>
		<svg class="mark" viewBox="0 0 16 16" aria-hidden="true">
			<path class="check" d="M3.5 8.5l3 3 6-7" />
			<path class="dash" d="M4 8h8" />
		</svg>
	</span>
{/snippet}

{#snippet content(row: Row, column: TableColumn<Row>)}
	{#if cell}
		{@render cell(row, column)}
	{:else}
		{cellText(row[column.key])}
	{/if}
{/snippet}

<div
	class={['table', className]}
	{style}
	{@attach keyboardScrollable({
		// A region needs a name; an unnamed table's scroller is only a tab stop.
		role: regionLabel === undefined && !rest['aria-label'] ? undefined : 'region',
		'aria-labelledby': regionLabel,
		'aria-label': rest['aria-label'] ?? undefined
	})}
>
	<!-- The table keeps `...rest` and `ref`: it always carries the semantics, the region only while it scrolls. -->
	<table {...rest} bind:this={ref} class="rows">
		{#if caption !== undefined}
			<caption id={captionId} class="caption">{caption}</caption>
		{/if}
		<thead>
			<tr>
				{#if selectable}
					{#if selectAllLabel === undefined}
						<td class="header select"></td>
					{:else}
						<th scope="col" class="header select">
							{@render selectBox(
								selectAllLabel,
								allSelected.checked,
								allSelected.indeterminate,
								shownValues.length === 0,
								(checked) => changeSelection(setSelected(selection, shownValues, checked))
							)}
						</th>
					{/if}
				{/if}
				{#each columns as column (column.key)}
					{@const direction = sortDirectionOf(columns, sort, column)}
					<th
						scope="col"
						class={['header', column.align, column.sortable && 'sortable']}
						aria-sort={direction}
					>
						{#if column.sortable}
							<button type="button" class="sort" onclick={() => sortBy(column)}>
								<span class="hit-area" aria-hidden="true"></span>
								{@render label(column)}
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
							{@render label(column)}
						{/if}
					</th>
				{/each}
			</tr>
		</thead>
		<tbody>
			{#each shown as row (row)}
				<tr>
					{#if selectionKey !== undefined && selectRowLabel !== undefined}
						{@const value = row[selectionKey]}
						<td class="cell select">
							{@render selectBox(
								selectRowLabel(row),
								selection.includes(value),
								false,
								false,
								(checked) => changeSelection(setSelected(selection, [value], checked))
							)}
						</td>
					{/if}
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
						<td class="cell empty" colspan={columnCount}>{@render empty()}</td>
					</tr>
				{/if}
			{/each}
		</tbody>
	</table>
</div>

<style>
	/*
		The scroller fills its container, and the table inside keeps its own width, scrolling past the
		container's. A scroller as wide as the table, at fit-content, would give a grid or flex track the
		table's min-content width, as Firefox does by the spec, and widen the track rather than scroll.
	*/
	:where(.table) {
		overflow: auto;
		color: var(--ui-color-fg);

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: calc(var(--ui-focus-ring-width) * -1);
		}
	}

	:where(.rows) {
		border-collapse: collapse;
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

	/* As narrow as its box, which it centers on the first line of the row's text. */
	:where(.select) {
		position: relative;
		inline-size: var(--ui-icon-size);
	}

	:where(.select-input) {
		position: absolute;
		inset: 0;
		inline-size: 100%;
		block-size: 100%;
		margin: 0;
		opacity: 0;
		cursor: pointer;

		&:where(:disabled) {
			cursor: not-allowed;
		}
	}

	:where(.box) {
		display: grid;
		box-sizing: border-box;
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		margin-block: calc((1lh - var(--ui-icon-size)) / 2);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-sm);
		background: var(--ui-color-bg);
		color: var(--ui-color-bg);
	}

	:where(.mark) {
		inline-size: 100%;
		block-size: 100%;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	:where(.check, .dash) {
		display: none;
	}

	:where(.select-input:checked + .box, .box.mixed) {
		border-color: var(--ui-color-accent);
		background: var(--ui-color-accent);

		@media (forced-colors: active) {
			border-color: SelectedItem;
			background: SelectedItem;
			color: SelectedItemText;
		}
	}

	:where(.select-input:checked + .box:not(.mixed) .check, .box.mixed .dash) {
		display: inline;
	}

	:where(.select-input:focus-visible + .box) {
		outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
		outline-offset: var(--ui-border-width);
	}

	:where(.select-input:disabled + .box) {
		opacity: var(--ui-opacity-disabled);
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
