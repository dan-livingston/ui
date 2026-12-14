<!--
	Rows of data whose cells take focus, following the WAI-ARIA data grid pattern:
	https://www.w3.org/WAI/ARIA/apg/patterns/grid/
	https://www.w3.org/WAI/ARIA/apg/patterns/grid/examples/data-grids/

	The grid is one tab stop, with a roving tabindex over its cells, the column headers included, as
	in the APG's sortable data grid example, so a sort button is reached like any other cell. A cell
	holding one widget, such as a link or the sort button, passes focus to it; one holding more, or a
	field that uses the arrow keys itself, takes focus, and Enter or F2 moves focus to its first
	widget, which leaves the arrow keys to the widgets until Escape or F2 returns to the cell.

	A cell's content can come from the cell snippet, which only the DOM knows, so the tab stop is
	kept in the DOM, as Toolbar keeps its own, rather than in the markup.
-->
<script lang="ts" generics="Row extends object">
	import '../styles/tokens.css';
	import type { Attachment } from 'svelte/attachments';
	import { composed, type ElementEvent } from '../events/composed.js';
	import { focusableElements, focusedIn, keyHandlingField } from '../focus/focusable.js';
	import {
		arrowSteps,
		enabledItems,
		nextEnabledIndex
	} from '../list-navigation/list-navigation.js';
	import { isPrintableKey } from '../list-navigation/typeahead.js';
	import { clamp } from '../range/range.js';
	import {
		cellText,
		nextSort,
		sortDirectionOf,
		sortRows,
		type TableColumn
	} from '../table/table.js';
	import { clampPosition, positionForKey, type GridPosition, type GridProps } from './grid.js';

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
		onkeydown: consumerOnkeydown,
		onfocusin: consumerOnfocusin,
		...rest
	}: GridProps<Row> = $props();

	const shown = $derived(sortRows(rows, columns, sort));

	function sortBy(column: TableColumn<Row>) {
		const next = nextSort(sort, column.key);
		sort = next;
		onsortchange?.(next);
	}

	/** The cell that holds the tab stop: the first column header until another cell takes focus. */
	let active: GridPosition = { row: 0, column: 0 };

	const rowLengths = (grid: HTMLTableElement) => [...grid.rows].map((row) => row.cells.length);
	const cellAt = (grid: HTMLTableElement, { row, column }: GridPosition) =>
		grid.rows[row]?.cells[column];

	/** The cell of this grid, not of a table nested in it, that holds `node`. */
	function cellOf(grid: HTMLTableElement, node: EventTarget | null) {
		const found = (node as Element | null)?.closest?.('th, td');
		return found instanceof HTMLTableCellElement && found.closest('table') === grid
			? found
			: undefined;
	}

	const positionOf = (found: HTMLTableCellElement): GridPosition => ({
		row: (found.parentElement as HTMLTableRowElement).rowIndex,
		column: found.cellIndex
	});

	const widgetsIn = (gridCell: HTMLTableCellElement) =>
		focusableElements(gridCell).filter((element) => element !== gridCell);

	// Widgets that use the arrow keys themselves: native fields, and ARIA widgets that move or change
	// their value with them, such as a slider or a select's combobox button. A native radio button
	// counts, though the APG lists it among widgets a cell passes focus to: one in a named group moves
	// through its group with the arrows.
	const arrowKeyWidget = [
		keyHandlingField,
		...[
			'slider',
			'spinbutton',
			'combobox',
			'listbox',
			'radiogroup',
			'tablist',
			'tree',
			'grid',
			'menubar',
			'toolbar'
		].map((role) => `[role="${role}"]`)
	].join(', ');

	/**
	 * What takes focus for a cell: its widget when it holds one that leaves the arrow keys to the
	 * grid, and otherwise the cell itself.
	 */
	function focusTargetOf(gridCell: HTMLTableCellElement): HTMLElement {
		const widgets = widgetsIn(gridCell);
		return widgets.length === 1 && !widgets[0].matches(arrowKeyWidget) ? widgets[0] : gridCell;
	}

	function setTabIndex(element: HTMLElement, tabIndex: number) {
		if (element.tabIndex !== tabIndex || !element.hasAttribute('tabindex')) {
			element.tabIndex = tabIndex;
		}
	}

	function sync(grid: HTMLTableElement) {
		// Rows that moved, as a sort moves them, take focus with them, so the tab stop follows focus.
		const focusedCell = cellOf(grid, focusedIn(grid) ?? null);
		const position = clampPosition(
			focusedCell ? positionOf(focusedCell) : active,
			rowLengths(grid)
		);
		if (!position) return;
		active = position;
		for (const row of grid.rows) {
			for (const gridCell of row.cells) {
				const target = focusTargetOf(gridCell);
				const isActive = row.rowIndex === active.row && gridCell.cellIndex === active.column;
				for (const widget of widgetsIn(gridCell)) {
					if (widget !== target) setTabIndex(widget, -1);
				}
				setTabIndex(target, isActive ? 0 : -1);
				if (target !== gridCell) setTabIndex(gridCell, -1);
			}
		}
	}

	let resync: (() => void) | undefined;

	const rovingTabStop: Attachment<HTMLTableElement> = (grid) => {
		resync = () => sync(grid);
		resync();
		// `sync` writes only changed values, so its own `tabindex` writes settle after one pass.
		const mutated = new MutationObserver(resync);
		mutated.observe(grid, {
			subtree: true,
			childList: true,
			attributes: true,
			attributeFilter: ['disabled', 'tabindex', 'href', 'contenteditable', 'inert']
		});
		return () => {
			mutated.disconnect();
			resync = undefined;
		};
	};

	function onfocusin(event: ElementEvent<FocusEvent, HTMLTableElement>) {
		const grid = event.currentTarget;
		const found = cellOf(grid, event.target);
		if (!found) return;
		active = positionOf(found);
		resync?.();
		// A click beside a cell's one widget lands on the cell, which passes focus on to it.
		const target = focusTargetOf(found);
		if (event.target === found && target !== found) target.focus();
	}

	// Fields that take typed text, which typing in their cell moves focus into.
	const textEntryField =
		'input:not([type]), input:is([type="text"], [type="search"], [type="email"], [type="url"], [type="tel"], [type="password"], [type="number"]), textarea, [contenteditable]:not([contenteditable="false"])';

	/**
	 * The step a key takes among the widgets of a cell focus was moved into: Tab and Shift+Tab,
	 * which wrap at either end, and between several widgets the arrows, which stop there, unless
	 * the widget uses them itself.
	 */
	function widgetStep(
		event: KeyboardEvent,
		widget: HTMLElement,
		count: number,
		grid: HTMLTableElement
	): 1 | -1 | undefined {
		if (event.altKey || event.ctrlKey || event.metaKey) return undefined;
		if (event.key === 'Tab') return event.shiftKey ? -1 : 1;
		if (count < 2 || widget.matches(arrowKeyWidget)) return undefined;
		if (event.key === 'ArrowDown') return 1;
		if (event.key === 'ArrowUp') return -1;
		return arrowSteps('horizontal', getComputedStyle(grid).direction).get(event.key);
	}

	/** Moves focus among the widgets of a cell focus was moved into. */
	function onWidgetKey(
		event: ElementEvent<KeyboardEvent, HTMLTableElement>,
		found: HTMLTableCellElement,
		widget: HTMLElement
	) {
		if (event.key === 'Escape' || event.key === 'F2') {
			event.preventDefault();
			found.focus();
			return;
		}
		const widgets = widgetsIn(found);
		const step = widgetStep(event, widget, widgets.length, event.currentTarget);
		if (step === undefined) return;
		const from = widgets.findIndex((candidate) => candidate.contains(widget));
		const to =
			event.key === 'Tab'
				? nextEnabledIndex(enabledItems(widgets.length), from, step)
				: clamp(from + step, 0, widgets.length - 1);
		event.preventDefault();
		widgets[to].focus();
	}

	function onkeydown(event: ElementEvent<KeyboardEvent, HTMLTableElement>) {
		const grid = event.currentTarget;
		const target = event.target as HTMLElement;
		const found = cellOf(grid, target);
		if (!found) return;
		if (target !== found && target !== focusTargetOf(found)) {
			onWidgetKey(event, found, target);
			return;
		}

		if (target === found && (event.key === 'Enter' || event.key === 'F2')) {
			const [first] = widgetsIn(found);
			if (!first) return;
			event.preventDefault();
			first.focus();
			return;
		}

		// Typing in a cell with a field starts editing it, as in a spreadsheet: the field, focused
		// before the key's default action, takes the character.
		if (target === found && isPrintableKey(event)) {
			widgetsIn(found)
				.find((widget) => widget.matches(textEntryField))
				?.focus();
			return;
		}

		const to = positionForKey(
			positionOf(found),
			event,
			rowLengths(grid),
			getComputedStyle(grid).direction
		);
		if (!to) return;
		event.preventDefault();
		const next = cellAt(grid, to);
		if (next) focusTargetOf(next).focus();
	}
</script>

{#snippet content(row: Row, column: TableColumn<Row>)}
	{#if cell}
		{@render cell(row, column)}
	{:else}
		{cellText(row[column.key])}
	{/if}
{/snippet}

<table
	{...rest}
	bind:this={ref}
	class={['grid', className]}
	role="grid"
	onkeydown={composed(consumerOnkeydown, onkeydown)}
	onfocusin={composed(consumerOnfocusin, onfocusin)}
	{@attach rovingTabStop}
>
	{#if caption !== undefined}
		<caption class="caption">{caption}</caption>
	{/if}
	<thead>
		<tr>
			{#each columns as column, index (column.key)}
				{@const direction = sortDirectionOf(columns, sort, column)}
				{@const tabIndex = index === 0 ? 0 : -1}
				<th
					scope="col"
					class={['header', column.align, column.sortable && 'sortable']}
					aria-sort={direction}
					tabindex={column.sortable ? -1 : tabIndex}
				>
					{#if column.sortable}
						<button type="button" class="sort" tabindex={tabIndex} onclick={() => sortBy(column)}>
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
						<th scope="row" class={['cell', 'row-header', column.align]} tabindex="-1">
							{@render content(row, column)}
						</th>
					{:else}
						<td class={['cell', column.align]} tabindex="-1">{@render content(row, column)}</td>
					{/if}
				{/each}
			</tr>
		{:else}
			{#if empty}
				<tr>
					<td class="cell empty" colspan={columns.length} tabindex="-1">{@render empty()}</td>
				</tr>
			{/if}
		{/each}
	</tbody>
</table>

<style>
	:where(.grid) {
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

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: calc(-1 * var(--ui-focus-ring-width));
		}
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
