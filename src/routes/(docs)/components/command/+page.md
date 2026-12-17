---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as run from './examples/Run.svelte?example';
	import * as keywords from './examples/Keywords.svelte?example';
	import * as filter from './examples/Filter.svelte?example';
	import * as itemSnippet from './examples/ItemSnippet.svelte?example';
	import * as empty from './examples/Empty.svelte?example';
	import * as disabled from './examples/Disabled.svelte?example';
	import * as inDialog from './examples/InDialog.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
	// No right-to-left example: Command's padding is even and nothing sits at one end, so only
	// its text alignment flips, which doesn't count as a start/end layout.
</script>

# Command

A text input over a list of actions that filters as you type, for finding and running a command, as in a command palette.

<Example example={basic} label="Basic example" />

## Import

```js
import { Command } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Running a command

`onselect` is called with the item the user picks, with Enter or a click. The first item that matches the query is active as the user types, so Enter runs the best match.

<Example example={run} label="Running a command example" />

### Groups

An entry of `items` with `type: 'group'` shows its own `items` under its `label`, which also names the group for screen readers. A group with no item matching the query is hidden along with its heading. Item values must be unique across every group.

### Keywords

An item's `keywords` find it by words its label doesn't hold, such as synonyms. The default filter matches them as it matches the label: anywhere, ignoring case.

<Example example={keywords} label="Keywords example" />

### Query

`query` is the text in the input. Set it to start from a query, and bind it to follow or clear what the user types, as [the dialog example](#in-a-dialog) does each time the dialog opens.

### Filtering

Items whose label or a keyword contains the query are shown, ignoring case. Pass a `filter` to match another way: this one matches the initials of each word.

<Example example={filter} label="Filter example" />

### Item snippet

The `item` snippet renders each item in place of its label, such as with its keyboard shortcut. The label is still what the default filter matches.

<Example example={itemSnippet} label="Item snippet example" />

### Empty state

The `empty` snippet is shown when the query matches no items. It receives the query, and is announced by screen readers. It's how screen reader users learn that nothing matched: without it, the list just hides, so pass one.

<Example example={empty} label="Empty state example" />

### Disabled items

A disabled item is shown dimmed, and the arrow keys, the pointer and Enter all pass it by.

<Example example={disabled} label="Disabled items example" />

### In a dialog

A command palette usually opens over the page. Put Command in a [Dialog](../dialog/+page.md), and close it from `onselect`. Escape empties the input first, and closes the dialog once it's empty.

<Example example={inDialog} label="In a dialog example" />

### Theming a subtree

`--command-max-block-size` sets how tall the list grows before it scrolls.

<Example example={themed} label="Theming example" />

## Accessibility

The WAI-ARIA APG has no pattern for a command palette. Command follows the [combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) with list autocomplete, its listbox always shown below the input rather than popping up. Focus stays in the input, and the active item is announced through `aria-activedescendant`. The label names both the input and the list. While no item matches, the list is hidden and the input is collapsed.

| Key                    | Action                                                                                         |
| ---------------------- | ---------------------------------------------------------------------------------------------- |
| Down Arrow             | Moves to the next item, skipping disabled ones, and from the last to the first.                |
| Up Arrow               | Moves to the previous item, skipping disabled ones, and from the first to the last.            |
| Enter                  | Runs the active item. It never submits a form around Command.                                  |
| Escape                 | Empties the input. In an empty input it does nothing, so a dialog around Command still closes. |
| Left, Right, Home, End | Move the caret in the text.                                                                    |

Command runs commands rather than holding a value, so, like a menu, it submits nothing to a form, and it takes no `name`, `form` or `disabled`.

## Theming

The input and the list are bordered in `--ui-color-border` on `--ui-color-bg` and rounded by `--ui-radius-md`, the active item is tinted with `--ui-color-accent`, and group headings are in `--ui-color-fg-muted`. Command reads these tokens:

<UsedTokens module="command" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does. `--command-max-block-size` sets how tall its list grows, as [the example](#theming-a-subtree) shows.

## API

<Api module="command" />
