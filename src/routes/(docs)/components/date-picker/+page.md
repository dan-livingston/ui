---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as value from './examples/Value.svelte?example';
	import * as buttons from './examples/Buttons.svelte?example';
	import * as minMax from './examples/MinMax.svelte?example';
	import * as locale from './examples/Locale.svelte?example';
	import * as disabled from './examples/Disabled.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as form from './examples/Form.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# DatePicker

A field to type a date into, with a button that opens a calendar to choose one from.

<Example example={basic} label="Basic example" />

## Import

```js
import { DatePicker } from '{name}'; // [!eval ="{name}"]
```

## Usage

`value` is the selected date as `YYYY-MM-DD`, the form a native date input's value takes, so it carries no time or time zone. `buttonLabel` names the button beside the field, which shows only an icon. Give `changeButtonLabel` to name it after the selected date while there is one, as the [WAI-ARIA example](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/) does: it receives the date in full and returns the name, such as "Change date, Thursday, March 12, 2026". `previousMonthLabel` and `nextMonthLabel` name the calendar's month buttons.

### Typing a date

The field shows the date in the numeric form of `locale`, such as `03/12/2026` in `en-US`, and reads a date typed the same way once it loses focus or on Enter: the day, month and 4-digit year in the locale's order, with any separators and no leading zeros needed. `YYYY-MM-DD` is read in every locale. Text that names no date, or one outside `min` and `max`, reverts to the date before, and an emptied field clears the value. Say which form you expect in `description`, as every example here does: a screen reader reads it with the field, which a `placeholder` isn't. Leaving the field without editing it never changes the value. Bind `value` to follow it:

<Example example={value} label="Value example" />

### Calendar buttons

The calendar opens on the selected date, or else today. `previousYearLabel` and `nextYearLabel` add buttons that move a year at a time, for dates far off, such as a birthday. `closeLabel` adds a button that closes the calendar without a change, for users without an Escape key, as on a touch screen. Without them there are no such buttons. The example also names the button after the date with `changeButtonLabel`.

<Example example={buttons} label="Calendar buttons example" />

### Min and max

`min` and `max` bound the dates the user can select or type. They don't check a `value` you pass, which submits as it is: unlike a native date input, the form doesn't block one outside them, so check it yourself if your own code might set one.

<Example example={minMax} label="Min and max example" />

### Locale

`locale` sets the form dates are written and read in, and names the calendar's months and days, in its own digits. It defaults to `en-US`. `firstDayOfWeek` sets the day the calendar's weeks start on, from `0` for Sunday to `6` for Saturday, and defaults to Sunday.

<Example example={locale} label="Locale example" />

### Disabled

A disabled date picker disables its field and button.

<Example example={disabled} label="Disabled example" />

### Right to left

The button sits at the field's left end, and the calendar opens aligned to its right, following the direction of the page or subtree.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

DatePicker follows the WAI-ARIA [date picker dialog example](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/) of the [dialog (modal) pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/). The field is a plain text input named by the label. The button beside it is marked `aria-haspopup="dialog"`, named after the selected date with `changeButtonLabel`, and opens a modal dialog, named by the label too, which holds a [Calendar](../calendar/+page.md) and makes the rest of the page inert until it closes. The dialog opens below the field, or above it where there's no room below.

On opening, focus moves to the selected date, or else today, or else the first date that can be selected. In the calendar, the keys work as in [Calendar](../calendar/+page.md#accessibility), and choosing a date closes the dialog:

| Key                                | Action                                                                 |
| ---------------------------------- | ---------------------------------------------------------------------- |
| Enter (in the field)               | Takes the typed date, without submitting the form if the text changed. |
| Enter, Space (on a date)           | Selects the date, closes the dialog and returns focus to the button.   |
| Escape                             | Closes the dialog without a change, returning focus to the button.     |
| Tab, Shift + Tab                   | Moves focus among the dialog's buttons and dates, staying within it.   |
| Arrow keys                         | Moves focus a day or a week.                                           |
| Home, End                          | Moves focus to the first or last day of the week.                      |
| Page Down, Page Up                 | Moves focus to the same day of the next or previous month.             |
| Shift + Page Down, Shift + Page Up | Moves focus to the same day of the next or previous year.              |

A click on a date selects it and closes the dialog too, and a click outside the dialog closes it without a change.

## Forms

DatePicker takes part in native forms, through a hidden input.

<Example example={form} label="Form example" />

- **`name`** submits the selected date, as `YYYY-MM-DD`, under that name, and `""` when there's none, whatever the field shows.
- **`form`** names the form the date picker belongs to, when it sits outside it.
- **`required`** is a native constraint on the field: the form won't submit while it's empty, and `checkValidity()` reports it.
- **`disabled`** disables the field and button, and the date picker submits nothing.
- **`description`** is shown under the label and linked to the field through `aria-describedby`.
- **`error`** marks the field `aria-invalid` and shows the message. It doesn't block submission: check the value yourself, as the example does.
- **Resetting the form** restores the date the date picker had when it mounted, and calls `onchange` if that changed it.

Enter in the field submits the form only once the field shows the value, so a date typed but not yet taken is never left out.

## Theming

The field and dialog use `--ui-radius-md`, the selected date `--ui-color-accent`, and an error `--ui-color-danger`. DatePicker reads these tokens, and the calendar inside it those of [Calendar](../calendar/+page.md#theming):

<UsedTokens module="date-picker" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="date-picker" />
