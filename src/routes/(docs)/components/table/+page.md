---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as sorting from './examples/Sorting.svelte?example';
	import * as cellSnippet from './examples/CellSnippet.svelte?example';
	import * as empty from './examples/Empty.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Table

Rows of data under column headers, which can sort the rows.

<Example example={basic} label="Basic example" />

## Import

```js
import { Table } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Columns and rows

`rows` lists the table's rows, each a distinct object, and `columns` says which of their properties to show, in order: each column's `key` names a property, and its `label` heads the column. A column with `align: 'end'` lines its content up at the end, for numbers. By default a cell shows a string, number or boolean as text, and a date in ISO 8601, which reads the same on the server as in the browser. A missing value, an invalid date, or any other kind of value, such as an object, leaves the cell empty: show those, and format dates, with the [cell snippet](#cell-snippet).

`rowHeader` names the column whose cells label their rows, such as a name: those cells become row headers, so a screen reader announces the row's name as it moves along a row.

`caption` is shown above the table and names it. Without one, name the table with `aria-label`, or with `aria-labelledby` when a visible heading names it.

Table shows every row it's given. It doesn't paginate, so it sets no `aria-rowcount` or `aria-rowindex`, which only a table missing some of its rows needs.

### Sorting

A column with `sortable` has a button in its header, which takes a click anywhere in the header cell. Pressing it sorts the rows ascending by that column, and pressing it again turns the sort descending. `sort` is the current sort, `{ column, direction }`, or none while the rows keep the order given. Bind it, or pass `onsortchange`, which gets the new sort each time a header is pressed. A sort on a column that isn't sortable is ignored.

Numbers sort by size, dates by time, with `NaN` and invalid dates first, and anything else as text, with the digits in it compared as numbers, so `1.10.0` comes after `1.9.2`. Text sorts the same way in every language, so a page rendered on the server keeps its order once it loads. A column whose values need another order, such as one language's own alphabet, passes `compare`, which orders two rows ascending. `compareValues`, the default, is exported for a `compare` that sorts by a value it works out.

To tell screen reader users the headers sort the table before they reach one, as the APG's sortable table example does, add a sentence in your own words to the table's description and pass its ID as `aria-describedby`.

<Example example={sorting} label="Sorting example" />

### Cell snippet

The `cell` snippet renders each cell's content in place of its value, given the row and the column. Return the value as text for the columns it doesn't change.

<Example example={cellSnippet} label="Cell snippet example" />

### Empty snippet

The `empty` snippet is shown in a row of its own, across every column, while `rows` is empty. Without it the table shows only its headers.

<Example example={empty} label="Empty snippet example" />

### Right to left

In right-to-left text the columns run from right to left, and a header's sort arrow sits to the left of its label.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

Table follows the [WAI-ARIA table pattern](https://www.w3.org/WAI/ARIA/apg/patterns/table/), built from a native `table`, with the sortable column headers of its [sortable table example](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/). The sorted column's header carries `aria-sort`, and its arrow is hidden from assistive technology. A table isn't a grid: its cells take no focus, and only its sort buttons are in the tab order.

| Key           | Action                                                |
| ------------- | ----------------------------------------------------- |
| Tab           | Moves focus to the next sort button, and out again.   |
| Enter / Space | Sorts by the focused button's column, or reverses it. |

## Theming

Headers and row headers are set in `--ui-font-weight-heading`, rows are ruled in `--ui-color-border`, and a sort button turns `--ui-color-accent` while hovered. Table reads these tokens:

<UsedTokens module="table" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="table" />
