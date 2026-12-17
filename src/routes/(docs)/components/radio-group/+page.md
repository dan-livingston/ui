---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as valueExample from './examples/Value.svelte?example';
	import * as horizontal from './examples/Horizontal.svelte?example';
	import * as descriptions from './examples/Descriptions.svelte?example';
	import * as optionSnippet from './examples/OptionSnippet.svelte?example';
	import * as disabled from './examples/Disabled.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as form from './examples/Form.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# RadioGroup

A set of options, always on show, of which one is checked at a time.

<Example example={basic} label="Basic example" />

## Import

```js
import { RadioGroup } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Value

`value` is the checked option's value. Without one, no radio is checked until the user picks one. Bind it to follow the choice, or pass `onchange`, which gets the new value each time it changes.

<Example example={valueExample} label="Value example" />

### Horizontal

`orientation="horizontal"` lays the radios out in a row, wrapping when they don't fit. The arrow keys move the same way in either layout.

<Example example={horizontal} label="Horizontal example" />

### Option descriptions

An option's `description` is shown under its label, and describes its radio through `aria-describedby`, so a screen reader reads it after the radio's name rather than as part of it.

<Example example={descriptions} label="Option descriptions example" />

### Option snippet

The `option` snippet renders each option in place of its label, beside its circle. Everything it renders becomes part of the radio's name: give longer text as a `description` instead, and keep links and other controls out of it: a radio's content reaches assistive technology only as text.

<Example example={optionSnippet} label="Option snippet example" />

### Disabled

A disabled option can't be checked, and the arrow keys skip it. A disabled group takes no focus and ignores clicks.

<Example example={disabled} label="Disabled example" />

### Right to left

The circles sit at the start of each line, and Left and Right follow the direction of the page or subtree.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

RadioGroup follows the [WAI-ARIA radio group pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/). The group is one tab stop: Tab moves focus to the checked radio, or, when none is, to the first. Disabled radios are skipped.

| Key                     | Action                                                                                |
| ----------------------- | ------------------------------------------------------------------------------------- |
| Down Arrow, Right Arrow | Moves focus to the next radio and checks it, wrapping from the last to the first.     |
| Up Arrow, Left Arrow    | Moves focus to the previous radio and checks it, wrapping from the first to the last. |
| Space                   | Checks the focused radio, when it isn't checked already.                              |
| Enter                   | Submits the form, as from a native radio.                                             |

In right-to-left text, Left Arrow moves to the next radio and Right Arrow to the previous one.

## Forms

RadioGroup takes part in native forms, through hidden inputs.

<Example example={form} label="Form example" />

- **`name`** submits the checked value under that name, and nothing when no radio is checked, as a native radio group does: `FormData.get()` returns `null` then.
- **`form`** names the form the group belongs to, when it sits outside it.
- **`required`** is a native constraint: the form won't submit until a radio is checked, and `checkValidity()` reports it. When a submit is blocked, the group shows the browser's own message as its error, and its tab stop takes focus if it's the first invalid field. It's marked `aria-required` for assistive technology. Calling `checkValidity()` from script shows the message and moves focus the same way.
- **`disabled`** stops the group changing, and it submits nothing.
- **`description`** is shown under the label and linked to each radio through `aria-describedby`, after the radio's own option description, so a screen reader reads it as focus lands on a radio. A consumer `aria-describedby` follows it, and so does the error.
- **`error`** marks the group `aria-invalid` and shows the message, in place of the browser's. It doesn't block submission: check the value yourself, as the example does.
- **Resetting the form** restores the value the group had when it mounted, and calls `onchange` if that changed it.

Enter on a radio submits the form, as it does from a native radio.

## Theming

The checked radio is drawn in `--ui-color-accent`, an error turns every circle `--ui-color-danger`, and `--ui-icon-size` sizes the circles. RadioGroup reads these tokens:

<UsedTokens module="radio-group" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="radio-group" />
