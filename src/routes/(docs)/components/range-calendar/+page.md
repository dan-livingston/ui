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
	import * as years from './examples/Years.svelte?example';
	import * as month from './examples/Month.svelte?example';
	import * as minMax from './examples/MinMax.svelte?example';
	import * as locale from './examples/Locale.svelte?example';
	import * as disabled from './examples/Disabled.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as form from './examples/Form.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# RangeCalendar

A month of dates, always on show, to select a range from.

<Example example={basic} label="Basic example" />

## Import

```js
import { RangeCalendar } from '{name}'; // [!eval ="{name}"]
```

## Usage

`value` is the selected range, a `DateRange` with a `start` and an `end`, each as `YYYY-MM-DD`, the form a native date input's value takes, so they carry no time or time zone. `startLabel` and `endLabel` describe the range's first and last dates to assistive technology, such as "Check-in" and "Check-out". `previousMonthLabel` and `nextMonthLabel` name the buttons either side of the month, which show only an arrow. For a range typed into fields, with the calendar in a popup, use [DateRangePicker](../date-range-picker/+page.md).

### Choosing a range

The first date the user chooses starts a new range and the second ends it, in either order; the same date twice makes a range of one day. Between the two, the dates from the first to the one hovered or focused show as the range the second would make, and Escape drops the first, showing the value again. `value` changes, and `onchange` fires, only once both dates are chosen. Give `endPrompt` to show and announce text asking for the second date once the first is chosen, such as "Now choose the check-out date". Bind `value` to follow it; the range calendar replaces the object rather than changing it:

<Example example={value} label="Value example" />

### Year buttons

`previousYearLabel` and `nextYearLabel` add buttons beside the month buttons that move a year at a time, for ranges that span one, such as a lease. Without them there are no year buttons, and Shift + Page Up and Page Down move a year from the keyboard.

<Example example={years} label="Year buttons example" />

### Month

`month`, as `YYYY-MM`, is the month shown. Bind it to follow or change the month the user moves to. Without it, the calendar starts at the month of the range's first date, or else the current month. The current month depends on the clock and time zone, which can differ between your server and the user's browser, so pass `month` or `value` when you render on the server.

<Example example={month} label="Month example" />

### Min and max

`min` and `max` bound the dates that can be selected. Dates outside them are struck through and can't be chosen, the keyboard stops at them, and a range shown while choosing stops at them too.

<Example example={minMax} label="Min and max example" />

### Locale

`locale` names the months and days in another language, in its own digits, and defaults to `en-US`. `firstDayOfWeek` sets the column the week starts in, from `0` for Sunday to `6` for Saturday, and defaults to Sunday.

<Example example={locale} label="Locale example" />

### Disabled

A disabled range calendar leaves the tab order, ignores clicks and keys, and disables its buttons.

<Example example={disabled} label="Disabled example" />

### Right to left

The week runs from right to left, the buttons swap sides and their arrows turn, following the direction of the page or subtree.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

RangeCalendar is a [Calendar](../calendar/+page.md) that selects a range, so it follows the [WAI-ARIA grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/) as the [date picker dialog example](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/) applies it to a month of dates. The WAI-ARIA Authoring Practices have no pattern for a range of dates. Every date in the range is marked `aria-selected`, so a screen reader announces each as selected. The range's first date is described by `startLabel` and its last by `endLabel`, so a screen reader tells the ends from the dates between, which are a lighter shade than the ends, or only outlined in forced colors mode. While the user chooses the second date, the range it would make is drawn the same way and its ends are described the same way, but only the first date is marked `aria-selected`, so a screen reader never announces a date as selected that the user hasn't chosen. `endPrompt`, if given, is announced through a polite live region.

The grid is one tab stop, on the range's first date, or else today, or else the first date that can be selected in the month. The keys work as in [Calendar](../calendar/+page.md#accessibility):

| Key                                | Action                                                              |
| ---------------------------------- | ------------------------------------------------------------------- |
| Right Arrow, Left Arrow            | Moves focus to the next or previous day.                            |
| Down Arrow, Up Arrow               | Moves focus to the same day of the next or previous week.           |
| Home, End                          | Moves focus to the first or last day of the week, within the month. |
| Page Down, Page Up                 | Moves focus to the same day of the next or previous month.          |
| Shift + Page Down, Shift + Page Up | Moves focus to the same day of the next or previous year.           |
| Enter, Space                       | Starts the range at the focused date, or ends it there.             |
| Escape                             | Drops the first date chosen, before the second.                     |

A click on a date chooses it too. ARIA doesn't allow `aria-required` or `aria-invalid` on a grid, so the dates themselves carry them.

## Forms

RangeCalendar takes part in native forms, through a hidden input for each date.

<Example example={form} label="Form example" />

- **`startName`** and **`endName`** submit the range's first and last dates, as `YYYY-MM-DD`, under those names, and `""` for a date it doesn't have. A first date chosen without a second submits nothing new.
- **`form`** names the form the range calendar belongs to, when it sits outside it.
- **`required`** is a native constraint: the form won't submit until the range has both dates, and `checkValidity()` reports it. When a submit is blocked, the range calendar shows the browser's own message as its error, and focuses its tab stop if it's the first invalid field.
- **`disabled`** stops the range calendar changing, and it submits nothing.
- **`description`** is shown under the label and linked to the grid through `aria-describedby`.
- **`error`** marks the dates `aria-invalid` and shows the message, in place of the browser's. It doesn't block submission: check the range yourself, as the example does.
- **Resetting the form** restores the range and month the range calendar had when it mounted, drops a first date chosen, and calls `onchange` if that changed the range.

Enter chooses a date rather than submitting the form, as it does in a native date picker.

## Theming

The range is filled with `--ui-color-accent`, and an error uses `--ui-color-danger`. RangeCalendar reads these tokens:

<UsedTokens module="range-calendar" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="range-calendar" />
