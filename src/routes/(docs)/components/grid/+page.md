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
	import * as widgets from './examples/Widgets.svelte?example';
	import * as empty from './examples/Empty.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Grid

Rows of data whose cells the arrow keys move between, which can sort the rows.

<Example example={basic} label="Basic example" />

## Import

```js
import { Grid } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Columns and rows

Grid takes the same columns and rows as [Table](../table/+page.md#columns-and-rows): `rows` lists its rows, each a distinct object, and `columns` says which of their properties to show, in order, each a `TableColumn` with a `key` and a `label`. `rowHeader` names the column whose cells label their rows, and `caption`, or else `aria-label` or `aria-labelledby`, names the grid.

Use a Grid where people move through the data cell by cell, or act on what's in its cells, such as a list of messages with links and buttons in each row. For data that's only read, a [Table](../table/+page.md) is simpler for everyone: a screen reader reads it with its own table commands, and Tab skips past it.

Grid shows every row it's given. It doesn't paginate, so it sets no `aria-rowcount` or `aria-rowindex`.

### Sorting

A column with `sortable` has a button in its header, which the arrow keys reach like any other cell. Pressing it sorts the rows ascending by that column, and pressing it again turns the sort descending. `sort` is the current sort, `{ column, direction }`; bind it, or pass `onsortchange`. Rows sort as they do in a [Table](../table/+page.md#sorting), and a column's `compare` orders them its own way.

<Example example={sorting} label="Sorting example" />

### Widgets in cells

The `cell` snippet renders each cell's content in place of its value, given the row and the column. A cell can hold links, buttons and other controls, and Grid takes them all out of the tab order, so the grid stays one tab stop.

A cell holding one link, button, checkbox or the like passes focus straight to it, so the arrow keys land on the control and Enter or Space uses it. A cell holding more than one, or a control that uses the arrow keys itself, such as a text input or a slider, takes focus itself, and Enter or F2 moves focus to its first control. Inside the cell, Tab and Shift+Tab move between its controls, wrapping from last to first. The arrow keys move between them too, stopping at the first and last, except on a control that uses the arrow keys itself. Escape or F2 returns focus to the cell. Typing a character in a cell holding a text field moves focus into the field, which takes the character, as in a spreadsheet.

<Example example={widgets} label="Widgets example" />

### Empty snippet

The `empty` snippet is shown in a row of its own, across every column, while `rows` is empty. Its cell takes focus like any other, so a screen reader user moving down from the headers hears it. Without it the grid shows only its headers.

<Example example={empty} label="Empty snippet example" />

### Right to left

In right-to-left text the columns run from right to left, Left Arrow moves to the next column and Right Arrow to the previous one, and a header's sort arrow sits to the left of its label.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

Grid follows the [WAI-ARIA grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/) for a data grid, built from a native `table` with the `grid` role, as in the APG's [data grid examples](https://www.w3.org/WAI/ARIA/apg/patterns/grid/examples/data-grids/). The grid is one tab stop: Tab moves focus to the cell last focused, the first column header at first, and Tab again moves on past the grid. The column headers take focus like the other cells, as in the APG's sortable example, so the sort buttons are reached with the arrow keys. Focus never wraps from one edge of the grid to the other. The sorted column's header carries `aria-sort`, and its arrow is hidden from assistive technology.

| Key               | Action                                                                              |
| ----------------- | ----------------------------------------------------------------------------------- |
| Tab               | Moves focus into the grid, to the cell last focused, or on past it.                 |
| Right Arrow       | Moves focus one cell right, staying put in the last column.                         |
| Left Arrow        | Moves focus one cell left, staying put in the first column.                         |
| Down Arrow        | Moves focus one row down, staying put in the last row.                              |
| Up Arrow          | Moves focus one row up, staying put in the header row.                              |
| Page Down         | Moves focus ten rows down, or to the last row.                                      |
| Page Up           | Moves focus ten rows up, or to the header row.                                      |
| Home              | Moves focus to the first cell in the row.                                           |
| End               | Moves focus to the last cell in the row.                                            |
| Control + Home    | Moves focus to the first column header.                                             |
| Control + End     | Moves focus to the last cell in the last row.                                       |
| Enter / Space     | On a sort button, sorts by its column, or reverses the sort.                        |
| Enter / F2        | In a cell with several controls or a text field, moves focus to its first one.      |
| Tab / Shift + Tab | Inside a cell, moves to its next or previous control, wrapping within the cell.     |
| Arrow keys        | Inside a cell, moves to its next or previous control, unless the control uses them. |
| A character       | In a cell with a text field, moves focus into the field, which takes it.            |
| Escape / F2       | Inside a cell, returns focus to the cell, so the arrow keys move between cells.     |

## Theming

Headers and row headers are set in `--ui-font-weight-heading`, rows are ruled in `--ui-color-border`, and the focused cell and a hovered sort button take `--ui-color-accent`. Grid reads these tokens:

<UsedTokens module="grid" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="grid" />
