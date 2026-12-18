---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as buttons from './examples/Buttons.svelte?example';
	import * as disabled from './examples/Disabled.svelte?example';
	import * as form from './examples/Form.svelte?example';
	import * as readOnly from './examples/ReadOnly.svelte?example';
	import * as range from './examples/Range.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
	import * as value from './examples/Value.svelte?example';
</script>

# NumberField

A labelled field the user types a number into, or steps up and down with the arrow keys or its buttons.

<Example example={basic} label="Basic example" />

## Import

```js
import { NumberField } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Value

Bind `value` to follow the number, or set it to start the field filled in; it's empty, and `value` undefined, unless you do. `value` follows the text as the user types it, and is undefined while the text isn't a number, as in a native number input. `onchange` receives each new value.

The field takes digits, with an optional sign, decimal point and exponent, such as `-1.5` or `2e3`. When the user leaves it, or presses Enter, the text is rewritten to the number it holds, `+07.50` as `7.5`, and text that isn't a number is cleared.

<Example example={value} label="Value example" />

### Range and step

`min` and `max` bound the value; without them it's unbounded. A typed value outside them is kept until the user leaves the field, then moves to the nearest bound. A value you set is shown as it is. While the value is outside them, the field is marked `aria-invalid` and bordered in the danger color, dashed in forced colors mode, as a native number input matches `:invalid`.

The arrow keys and buttons move by `step`, 1 unless you set it, counted from `min`, or from 0 without one. A value off the steps moves to the next one, as in a native number input. Page Up and Page Down move by `pageStep`, ten steps unless you set it. Given a `step`, a typed value snaps to the nearest step when the user leaves the field, and when a whole number of steps doesn't fit between `min` and `max`, the last step that does is the highest value. Without a `step`, a typed value keeps every decimal the user gave it. From an empty field, the first step lands on 0, or the value in range nearest it.

A bound or step that isn't a number counts as unset, a `max` below `min` is raised to meet it, and a `step` that isn't a positive number counts as unset.

On phones, the field asks for a keyboard with the keys it needs: digits alone for whole steps from a whole, non-negative `min`, digits and a decimal point for other non-negative values, and the full keyboard where a value may be negative, since numeric keypads have no minus key. Set `inputmode` to choose another.

<Example example={range} label="Range and step example" />

### Buttons

Give `decrementLabel` and `incrementLabel` to add buttons that step the value down and up, at the end of the field. Each label names its button for screen readers; a button whose label you leave out isn't shown. A button is disabled at the bound it would move past. The buttons are left out of the tab order, since the arrow keys do the same from the field, and pressing one leaves focus where it was.

<Example example={buttons} label="Buttons example" />

### Disabled

A disabled field can't be edited, is left out of the tab order, and submits nothing.

<Example example={disabled} label="Disabled example" />

### Read-only

A value the user should see but not change, and that the form should still submit, wants `readonly`, as on a native input. The field still takes focus, so a screen reader can read it and its text can be selected, but typing, the arrow keys and the buttons leave the value alone, and the buttons are disabled.

<Example example={readOnly} label="Read-only example" />

### Right to left

In right-to-left text the label, description and number start at the right, and the buttons sit at the left, the end of the line.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

NumberField follows the [WAI-ARIA spinbutton pattern](https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/). Its input is a text input with the `spinbutton` role, its value and bounds in `aria-valuenow`, `aria-valuemin` and `aria-valuemax`, and no `aria-valuenow` while it's empty. A value outside the range marks it `aria-invalid`. Where the bare number doesn't say enough, such as a count of tickets, pass `aria-valuetext` (`"4 tickets"`), which screen readers announce in its place. Its label names it, and its description and error describe it. It isn't a native number input, whose arrows, wheel and spinner act differently from one browser to the next and can't be labelled.

The buttons are named by `decrementLabel` and `incrementLabel`, control the input through `aria-controls`, and stay out of the tab order, as in the APG's examples.

| Key                     | Action                                                                                                  |
| ----------------------- | ------------------------------------------------------------------------------------------------------- |
| Up Arrow                | Increases the value by one step.                                                                        |
| Down Arrow              | Decreases the value by one step.                                                                        |
| Page Up                 | Increases the value by `pageStep`.                                                                      |
| Page Down               | Decreases the value by `pageStep`.                                                                      |
| Home                    | Sets the value to `min`. Without one, moves the caret to the start.                                     |
| End                     | Sets the value to `max`. Without one, moves the caret to the end.                                       |
| Left Arrow, Right Arrow | Move the caret.                                                                                         |
| Enter                   | Settles the value into range and onto a step and rewrites the text, or, once settled, submits the form. |

With Shift, Control, Alt or Command held, the keys keep their text-editing meaning, such as Shift+Home selecting to the start, and the value doesn't change.

## Forms

NumberField takes part in native forms. A hidden input submits its value, an empty string while it's empty.

<Example example={form} label="Form example" />

- **`name`** submits the value under that name.
- **`form`** names the form the field belongs to, when it sits outside it.
- **`required`** stops the form submitting while the field is empty, and the browser shows its message on the field.
- **`disabled`** stops the field changing, and it submits nothing.
- **`description`** is shown under the label and linked to the field through `aria-describedby`.
- **`error`** marks the field `aria-invalid`, borders it in the danger color, and shows the message. It doesn't block submission: check the value yourself, as the example does.
- **Resetting the form** restores the value the field had when it mounted, and calls `onchange` if that changed it.

Enter submits the form only once the text shows the settled value, the one leaving the field would give: with text still to settle, such as a value outside the range, the first Enter settles it, and the next submits.

## Theming

The field is bordered in `--ui-color-border` on `--ui-color-bg`, rounded by `--ui-radius-md`, and fills the width it's given (sized to its content, as in a flex row, it keeps at least `--ui-field-min-inline-size` where there's room), with its buttons divided from the number by the same border. Focus rings the whole field in `--ui-color-accent`, a hovered button takes a tint of it, and an error borders the field in `--ui-color-danger`. NumberField reads these tokens:

<UsedTokens module="number-field" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="number-field" />
