---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as optionSnippet from './examples/OptionSnippet.svelte?example';
	import * as multiple from './examples/Multiple.svelte?example';
	import * as empty from './examples/Empty.svelte?example';
	import * as filter from './examples/Filter.svelte?example';
	import * as disabled from './examples/Disabled.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as form from './examples/Form.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Combobox

A text input with a list of options that filters as you type, for picking one value or several from many.

<Example example={basic} label="Basic example" />

## Import

```js
import { Combobox } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Multiple selection

`value` holds the values of the selected options, in option order. Unless the combobox is `multiple`, only the first counts. `multiple` lets more than one option be selected. Picking an option toggles it and leaves the list open, and each selected option shows a check mark. The input holds only the query; the selected options are listed below it. Give `removeButtonLabel` to add a button that removes each one, named from the option's label. Without it, options are removed by picking them again in the list.

<Example example={multiple} label="Multiple selection example" />

### Option snippet

The `option` snippet renders each option in place of its label. The label is still what the input shows and what typing matches.

<Example example={optionSnippet} label="Option snippet example" />

### Empty state

The `empty` snippet is shown when the query matches no options. It receives the query.

<Example example={empty} label="Empty state example" />

### Filtering

Options whose label contains the query are shown, ignoring case. Pass a `filter` to match another way.

<Example example={filter} label="Filter example" />

### Disabled

A disabled option can't be picked, and a disabled combobox can't be changed.

<Example example={disabled} label="Disabled example" />

### Right to left

The chevron, padding and the selected options' remove buttons follow the direction of the page or subtree. Firefox misplaces the list in a right-to-left part of a left-to-right page, as this one is ([bug 2019601](https://bugzilla.mozilla.org/show_bug.cgi?id=2019601)).

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

`--combobox-max-block-size` sets how tall the list grows before it scrolls.

<Example example={themed} label="Theming example" />

## Accessibility

Combobox follows the [WAI-ARIA combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/), with list autocomplete. Focus stays in the input; the active option is announced through `aria-activedescendant`. The list opens in the top layer, so no ancestor clips it. A `multiple` combobox's list is `aria-multiselectable`, and `aria-selected` marks the selected options rather than the active one. Its input, which holds only the query, is described by the selected options' labels, so they're announced while the list is closed.

| Key                    | Action                                                                                                                                        |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Down Arrow             | Opens the list on the selected option, or moves to the next option.                                                                           |
| Up Arrow               | Opens the list, or moves to the previous option.                                                                                              |
| Alt + Down Arrow       | Opens the list without moving.                                                                                                                |
| Alt + Up Arrow         | Closes the list.                                                                                                                              |
| Enter                  | Picks the active option, or in a `multiple` combobox toggles it. While the list is open or the text is unfinished, it never submits the form. |
| Escape                 | Closes the list and restores the text. With the list closed, clears the value, or in a `multiple` combobox only the text.                     |
| Left, Right, Home, End | Move the caret in the text.                                                                                                                   |

Leaving the input restores the selected option's label, or clears the value when the text is empty. A `multiple` combobox clears the text and keeps its selection. The pointer moves the same highlight the keys do, so the keys move on from the option it last passed over.

## Forms

Combobox takes part in native forms. A hidden input submits the selected option's value.

<Example example={form} label="Form example" />

- **`name`** submits the value under that name, and `""` when nothing is selected. A `multiple` combobox submits each selected value under the name, in option order, and nothing when none is selected, as a multiple `<select>` does.
- **`form`** names the form the combobox belongs to, when it sits outside it.
- **`required`** is a native constraint: the form won't submit until a value is picked, and `:invalid` and the browser's message apply to the input. In a `multiple` combobox, whose input holds only the query, a hidden input carries the constraint, and the browser's message shows as the error.
- **`disabled`** stops the combobox changing, and it submits nothing.
- **`description`** is shown under the label and linked to the input through `aria-describedby`.
- **`error`** marks the input `aria-invalid` and shows the message. It doesn't block submission: check the value yourself, as the example does.
- **Resetting the form** restores the value the combobox had when it mounted, and calls `onchange` if that changed it.

## Theming

The active option is tinted with `--ui-color-accent`, and an error uses `--ui-color-danger`. Combobox reads these tokens:

<UsedTokens module="combobox" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does. `--combobox-max-block-size` sets how tall its list grows, as [the example](#theming-a-subtree) shows.

## API

<Api module="combobox" />
