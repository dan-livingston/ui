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
	import * as disabled from './examples/Disabled.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as form from './examples/Form.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Select

A button that opens a list of options, for picking one value from a few.

<Example example={basic} label="Basic example" />

## Import

```js
import { Select } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Option snippet

The `option` snippet renders each option in the list in place of its label. The button still shows the label, and typing still matches it.

<Example example={optionSnippet} label="Option snippet example" />

### Disabled

A disabled option can't be picked, and a disabled select can't be opened.

<Example example={disabled} label="Disabled example" />

### Right to left

The chevron and padding follow the direction of the page or subtree. Firefox misplaces the list in a right-to-left part of a left-to-right page, as this one is ([bug 2019601](https://bugzilla.mozilla.org/show_bug.cgi?id=2019601)).

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

`--select-max-block-size` sets how tall the list grows before it scrolls.

<Example example={themed} label="Theming example" />

## Accessibility

Select follows the [WAI-ARIA combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/), as its [select-only example](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/) does. Focus stays on the button; the highlighted option is announced through `aria-activedescendant`. The list opens in the top layer, so no ancestor clips it. To let people type a value that isn't in the list, or filter a long one, use [Combobox](../combobox/+page.md).

| Key                                | Action                                                                  |
| ---------------------------------- | ----------------------------------------------------------------------- |
| Down Arrow, Up Arrow, Enter, Space | With the list closed, opens it on the selected option.                  |
| Home, End                          | Opens the list on the first or last option, or moves there.             |
| Down Arrow, Up Arrow               | Moves to the next or previous option, stopping at the ends.             |
| Page Down, Page Up                 | Moves ten options down or up.                                           |
| Enter, Space, Alt + Up Arrow       | Picks the highlighted option and closes the list.                       |
| Tab                                | Picks the highlighted option, closes the list, and moves focus on.      |
| Escape                             | Closes the list without changing the value.                             |
| Letters and numbers                | Open the list and move to the next option whose label starts with them. |

Typed characters build a search until you pause; typing one character again cycles through the options it starts. Leaving an open list, by Tab or by clicking elsewhere, picks the highlighted option, though a click elsewhere picks nothing when the pointer last moved the highlight, so crossing the list on the way out changes nothing. Clicking the label focuses the select without opening it, as with a native select. The pointer moves the same highlight the keys do, so the keys move on from the option it last passed over.

## Forms

Select takes part in native forms. A hidden input submits the selected option's value.

<Example example={form} label="Form example" />

- **`name`** submits the value under that name, and `""` when nothing is selected.
- **`form`** names the form the select belongs to, when it sits outside it.
- **`required`** is a native constraint: the form won't submit until an option is picked, and `checkValidity()` reports it. When a submit is blocked, the select shows the browser's own message as its error, and takes focus if it's the first invalid field. It's marked `aria-required` for assistive technology. Calling `checkValidity()` from script shows the message and moves focus the same way.
- **`disabled`** stops the select changing, and it submits nothing.
- **`description`** is shown under the label and linked to the button through `aria-describedby`.
- **`error`** marks the button `aria-invalid` and shows the message, in place of the browser's. It doesn't block submission: check the value yourself, as the example does.
- **Resetting the form** restores the value the select had when it mounted, and calls `onchange` if that changed it.

Enter opens the list rather than submitting the form, as it does in a native select.

## Theming

The highlighted option is tinted with `--ui-color-accent`, and an error uses `--ui-color-danger`. Select reads these tokens:

<UsedTokens module="select" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does. `--select-max-block-size` sets how tall its list grows, as [the example](#theming-a-subtree) shows.

## API

<Api module="select" />
