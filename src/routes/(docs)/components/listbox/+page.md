---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as multiple from './examples/Multiple.svelte?example';
	import * as optionSnippet from './examples/OptionSnippet.svelte?example';
	import * as disabled from './examples/Disabled.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as form from './examples/Form.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Listbox

A list of options, always on show, to select one or more from.

<Example example={basic} label="Basic example" />

## Import

```js
import { Listbox } from '{name}'; // [!eval ="{name}"]
```

## Usage

`value` is an array of the selected options' values, in option order. A listbox without `multiple` selects at most one, the first its `value` names.

### Multiple

`multiple` lets more than one option be selected. Clicking an option toggles it, as Space does from the keyboard, so nothing needs a key held down.

<Example example={multiple} label="Multiple example" />

### Option snippet

The `option` snippet renders each option in place of its label. The check beside a selected option stays, and typing still matches the label.

<Example example={optionSnippet} label="Option snippet example" />

### Disabled

A disabled option can't be selected. A disabled listbox leaves the tab order and ignores clicks.

<Example example={disabled} label="Disabled example" />

### Right to left

The check and padding follow the direction of the page or subtree.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

`--listbox-max-block-size` sets how tall the list grows before it scrolls.

<Example example={themed} label="Theming example" />

## Accessibility

Listbox follows the [WAI-ARIA listbox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/). The list is one tab stop and keeps focus; the focused option is announced through `aria-activedescendant`. Tabbing in focuses the first selected option, or the first option when none is. Disabled options are skipped. The pointer highlights the option under it: while the list has focus, that option takes focus, without being selected, and the keys move on from it; without focus, the highlight goes when the pointer leaves.

Without `multiple`, selection follows focus, as in a native list select:

| Key                  | Action                                                     |
| -------------------- | ---------------------------------------------------------- |
| Down Arrow, Up Arrow | Selects the next or previous option, stopping at the ends. |
| Home, End            | Selects the first or last option.                          |
| Page Down, Page Up   | Selects the option ten down or up.                         |
| Space                | Selects the focused option, when none is selected yet.     |
| Letters and numbers  | Select the next option whose label starts with them.       |

With `multiple`, it follows the pattern's recommended model, which needs no key held while moving:

| Key                                  | Action                                                                                 |
| ------------------------------------ | -------------------------------------------------------------------------------------- |
| Down Arrow, Up Arrow                 | Moves focus to the next or previous option, stopping at the ends.                      |
| Home, End, Page Down, Page Up        | Moves focus to the first or last option, or ten down or up.                            |
| Space                                | Selects or unselects the focused option.                                               |
| Shift + Down Arrow, Shift + Up Arrow | Moves focus to the next or previous option, and selects or unselects it.               |
| Shift + Space                        | Selects every option from the one last selected to the focused one.                    |
| Control + Shift + Home, End          | Selects every option from the focused one to the first or last, and moves focus there. |
| Control + A                          | Selects every option, or, when all are selected, unselects them.                       |
| Letters and numbers                  | Move focus to the next option whose label starts with them.                            |

Command works in place of Control. Disabled options are skipped, as in a native select. Selected options are marked `aria-selected`, in both modes. Typed characters build a search until you pause; typing one character again cycles through the options it starts.

## Forms

Listbox takes part in native forms, through hidden inputs.

<Example example={form} label="Form example" />

- **`name`** submits the selected value under that name, and `""` when nothing is selected. A `multiple` listbox submits one entry per selected value, in option order, and nothing when none is, as a native multiple select does: read them with `FormData.getAll()`.
- **`form`** names the form the listbox belongs to, when it sits outside it.
- **`required`** is a native constraint: the form won't submit until an option is selected, and `checkValidity()` reports it. When a submit is blocked, the listbox shows the browser's own message as its error, and takes focus if it's the first invalid field. It's marked `aria-required` for assistive technology. Calling `checkValidity()` from script shows the message and moves focus the same way.
- **`disabled`** stops the listbox changing, and it submits nothing.
- **`description`** is shown under the label and linked to the list through `aria-describedby`.
- **`error`** marks the list `aria-invalid` and shows the message, in place of the browser's. It doesn't block submission: check the value yourself, as the example does.
- **Resetting the form** restores the selection the listbox had when it mounted, and calls `onchange` if that changed it.

Enter doesn't submit the form from a listbox, as it doesn't from a native one.

## Theming

The focused option is tinted with `--ui-color-accent`, and an error uses `--ui-color-danger`. Listbox reads these tokens:

<UsedTokens module="listbox" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does. `--listbox-max-block-size` sets how tall the list grows, as [the example](#theming-a-subtree) shows.

## API

<Api module="listbox" />
