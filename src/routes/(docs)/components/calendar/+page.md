---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as month from './examples/Month.svelte?example';
	import * as years from './examples/Years.svelte?example';
	import * as minMax from './examples/MinMax.svelte?example';
	import * as locale from './examples/Locale.svelte?example';
	import * as disabled from './examples/Disabled.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as form from './examples/Form.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Calendar

A month of dates, always on show, to select one from. To select a range, use [RangeCalendar](../range-calendar/+page.md).

<Example example={basic} label="Basic example" />

## Import

```js
import { Calendar } from '{name}'; // [!eval ="{name}"]
```

## Usage

`value` is the selected date as `YYYY-MM-DD`, the form a native date input's value takes, so it carries no time or time zone. `previousMonthLabel` and `nextMonthLabel` name the buttons either side of the month, which show only an arrow.

### Year buttons

`previousYearLabel` and `nextYearLabel` add buttons beside the month buttons that move a year at a time, for dates far off, such as a birthday. Without them there are no year buttons, and Shift + Page Up and Page Down move a year from the keyboard.

<Example example={years} label="Year buttons example" />

### Month

`month`, as `YYYY-MM`, is the month shown. Bind it to follow or change the month the user moves to. Without it, the calendar starts at the month of `value`, or else the current month. The current month depends on the clock and time zone, which can differ between your server and the user's browser, so pass `month` or `value` when you render on the server. Today's date is marked once the calendar has mounted in the browser.

<Example example={month} label="Month example" />

### Min and max

`min` and `max` bound the dates that can be selected. Dates outside them are struck through and can't be selected, the keyboard stops at them, and the buttons skip no further than the months they fall in.

<Example example={minMax} label="Min and max example" />

### Locale

`locale` names the months and days in another language, in its own digits, and defaults to `en-US`. `firstDayOfWeek` sets the column the week starts in, from `0` for Sunday to `6` for Saturday, and defaults to Sunday. Pass both from your app's language settings, along with the labels.

<Example example={locale} label="Locale example" />

### Disabled

A disabled calendar leaves the tab order, ignores clicks and keys, and disables its buttons.

<Example example={disabled} label="Disabled example" />

### Right to left

The week runs from right to left, the buttons swap sides and their arrows turn, following the direction of the page or subtree.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

Calendar follows the [WAI-ARIA grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/) as the [date picker dialog example](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/) applies it to a month of dates. The dates sit in a `grid` named by the label and the month, under column headers that give each day's full name. Each date is named in full, such as "Thursday, March 12, 2026", marked `aria-selected` when selected (and no other date is marked), `aria-current="date"` when it's today, and `aria-disabled` outside `min` and `max`. The month's name is a polite live region, so a month changed from the buttons is announced.

The grid is one tab stop, on the selected date, or else today, or else the first date that can be selected in the month. The arrow keys move focus, and only Enter, Space or a click selects:

| Key                                | Action                                                              |
| ---------------------------------- | ------------------------------------------------------------------- |
| Right Arrow, Left Arrow            | Moves focus to the next or previous day.                            |
| Down Arrow, Up Arrow               | Moves focus to the same day of the next or previous week.           |
| Home, End                          | Moves focus to the first or last day of the week, within the month. |
| Page Down, Page Up                 | Moves focus to the same day of the next or previous month.          |
| Shift + Page Down, Shift + Page Up | Moves focus to the same day of the next or previous year.           |
| Enter, Space                       | Selects the focused date.                                           |

Focus moves into the next or previous month past either end of this one, and stops at `min` and `max`. Moving to a day a shorter month lacks, such as the 31st, lands on its last day. In right-to-left text, Left Arrow moves to the next day and Right Arrow to the previous one.

ARIA doesn't allow `aria-required` or `aria-invalid` on a grid, so the dates themselves carry them: `aria-required` when `required` is set, and `aria-invalid` when there's an error. Screen readers announce both on the focused date.

## Forms

Calendar takes part in native forms, through hidden inputs.

<Example example={form} label="Form example" />

- **`name`** submits the selected date, as `YYYY-MM-DD`, under that name, and `""` when none is selected.
- **`form`** names the form the calendar belongs to, when it sits outside it.
- **`required`** is a native constraint: the form won't submit until a date is selected, and `checkValidity()` reports it. When a submit is blocked, the calendar shows the browser's own message as its error, and focuses its tab stop if it's the first invalid field. Calling `checkValidity()` from script shows the message and moves focus the same way.
- **`disabled`** stops the calendar changing, and it submits nothing.
- **`description`** is shown under the label and linked to the grid through `aria-describedby`.
- **`error`** marks the dates `aria-invalid` and shows the message, in place of the browser's. It doesn't block submission: check the value yourself, as the example does.
- **Resetting the form** restores the date and month the calendar had when it mounted, and calls `onchange` if that changed the date.

Enter selects a date rather than submitting the form, as it does in a native date picker.

## Theming

The selected date is filled with `--ui-color-accent`, and an error uses `--ui-color-danger`. Calendar reads these tokens:

<UsedTokens module="calendar" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="calendar" />
