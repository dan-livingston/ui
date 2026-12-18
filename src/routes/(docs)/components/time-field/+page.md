---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as clock from './examples/Clock.svelte?example';
	import * as disabled from './examples/Disabled.svelte?example';
	import * as form from './examples/Form.svelte?example';
	import * as range from './examples/Range.svelte?example';
	import * as readOnly from './examples/ReadOnly.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
	import * as value from './examples/Value.svelte?example';
</script>

# TimeField

A labelled field the user types a time of day into, or steps through with the arrow keys.

<Example example={basic} label="Basic example" />

## Import

```js
import { TimeField } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Value

Bind `value` to follow the time, or set it to start the field filled in; it's empty, and `value` undefined, unless you do. `value` is written `HH:MM` on a 24-hour clock, such as `14:30`, the form a native time input's value takes, whatever clock the field shows. A value in any other form, seconds included, shows as empty. `onchange` receives each new value.

The text the user types takes effect when they leave the field or press Enter. The field reads digits with any separator, such as `2:30`, `2.30` or `230`, and a day period after or before them, such as `2:30 pm`, `2:30 P.M.` or `2p`, in the locale's words or in English. Without a day period, the hour is read on a 24-hour clock, so `14:30` works in any locale. The text is then rewritten as the locale writes the time, cleared text clears the value, and text that names no time reverts.

<Example example={value} label="Value example" />

### Clock

`locale`, a BCP 47 language tag, picks the clock the field shows and reads: its hour cycle, separators, day period and digits, such as `2:30 PM` in `en-US`, the default, `14:30` in `de`, `오후 2:30` in `ko` or `٢:٣٠ م` in `ar-EG`. A `-u-hc-` extension picks the hour cycle for a language, as `en-US-u-hc-h23` shows English on a 24-hour clock. A 24-hour clock always pads its hour to two digits.

<Example example={clock} label="Clock example" />

### Range and step

`min` and `max`, each as `HH:MM`, bound the time. A range can't cross midnight: a `max` before `min` is raised to it. A typed time outside the bounds moves to the nearest one when the user leaves the field. A value you set is shown as it is. While the value is outside the bounds, the field is marked `aria-invalid` and bordered in the danger color, dashed in forced colors mode.

The arrow keys move by `step` minutes, 1 unless you set it, counted from `min`, or from midnight without one; a time off the steps moves to the next one. Page Up and Page Down move by an hour, or the fewest steps that reach one. Given a `step`, a typed time snaps to the nearest step when the user leaves the field, and `max` is lowered to the last step that fits. Without `min` or `max`, stepping wraps around midnight, from 23:59 to 00:00 and back, as in a native time input; with either, it stops at the field's ends, the other end being midnight or 23:59. From an empty field, the first step lands on `min`, or midnight. A bound in another form counts as unset, as does a `step` that isn't a positive whole number.

<Example example={range} label="Range and step example" />

### Disabled

A disabled field can't be edited, is left out of the tab order, and submits nothing.

<Example example={disabled} label="Disabled example" />

### Read-only

A time the user should see but not change, and that the form should still submit, wants `readonly`, as on a native input. The field still takes focus, so a screen reader can read it and its text can be selected, but typing and the arrow keys leave the value alone.

<Example example={readOnly} label="Read-only example" />

### Right to left

In right-to-left text the label, description and time start at the right.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

The APG has no pattern for a time field. TimeField follows the [WAI-ARIA spinbutton pattern](https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/), as the APG's date picker spin button example does for each part of a date, but for the whole time in one input. Its input is a text input with the `spinbutton` role. Its value is the minutes after midnight in `aria-valuenow`, and `aria-valuetext` gives the time as the field writes it, such as `2:30 PM`, which screen readers announce in its place. `aria-valuemin` and `aria-valuemax` carry the bounds you set, and there's no `aria-valuenow` while the field is empty. A value outside the bounds marks it `aria-invalid`. Its label names it, and its description and error describe it.

The field corrects what the user types without saying so: text that names no time reverts, and a time outside the bounds or off the steps moves to the nearest one that fits. The corrected time is in the field, and in `aria-valuetext`, when the user comes back to it. Say what the field takes in `description`, such as "Every quarter hour, nine to five", so a screen reader user hears it before typing.

It isn't a native time input, whose segments, picker and keys act differently from one browser to the next and can't be labelled.

| Key                     | Action                                                                                                  |
| ----------------------- | ------------------------------------------------------------------------------------------------------- |
| Up Arrow                | Takes any typed time, then makes the time one step later.                                               |
| Down Arrow              | Takes any typed time, then makes the time one step earlier.                                             |
| Page Up                 | Makes the time an hour later.                                                                           |
| Page Down               | Makes the time an hour earlier.                                                                         |
| Home                    | Sets the time to `min`. Without one, moves the caret to the start.                                      |
| End                     | Sets the time to `max`. Without one, moves the caret to the end.                                        |
| Left Arrow, Right Arrow | Move the caret.                                                                                         |
| Enter                   | Takes the typed time, settled into range and onto a step, or, once the text shows it, submits the form. |

Without `min` or `max`, the arrows and Page Up and Page Down wrap around midnight.

With Shift, Control, Alt or Command held, the keys keep their text-editing meaning, such as Shift+Home selecting to the start, and the value doesn't change.

## Forms

TimeField takes part in native forms. A hidden input submits its value as `HH:MM`, an empty string while it's empty.

<Example example={form} label="Form example" />

- **`name`** submits the value under that name.
- **`form`** names the form the field belongs to, when it sits outside it.
- **`required`** stops the form submitting while the field is empty, and the browser shows its message on the field.
- **`disabled`** stops the field changing, and it submits nothing.
- **`description`** is shown under the label and linked to the field through `aria-describedby`.
- **`error`** marks the field `aria-invalid`, borders it in the danger color, and shows the message. It doesn't block submission: check the value yourself, as the example does. `HH:MM` values compare as strings, earliest first.
- **Resetting the form** restores the value the field had when it mounted, and calls `onchange` if that changed it.

Enter submits the form only once the text shows the value: with a typed time still to take, the first Enter takes it, and the next submits.

## Theming

The field is bordered in `--ui-color-border` on `--ui-color-bg`, rounded by `--ui-radius-md`, and fills the width it's given; sized to its content, as in a flex row, it keeps at least `--ui-field-min-inline-size` where there's room. Focus rings it in `--ui-color-accent`, and an error borders it in `--ui-color-danger`. TimeField reads these tokens:

<UsedTokens module="time-field" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="time-field" />
