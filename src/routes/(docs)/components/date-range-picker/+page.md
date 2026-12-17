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

# DateRangePicker

Two fields to type the first and last dates of a range into, with a button that opens a calendar to choose both from.

<Example example={basic} label="Basic example" />

## Import

```js
import { DateRangePicker } from '{name}'; // [!eval ="{name}"]
```

## Usage

`value` is the selected range, a `DateRange` with a `start` and an `end`, each as `YYYY-MM-DD`, the form a native date input's value takes, so they carry no time or time zone. Either may be missing while the user enters the range. `label` names the range as a whole, and `startLabel` and `endLabel` name its two fields. `buttonLabel` names the button beside them, which shows only an icon. Give `changeButtonLabel` to name it after the selected range while it has both dates: it receives each date in full and returns the name, such as "Change dates, Thursday, March 12, 2026 to Sunday, March 15, 2026". `previousMonthLabel` and `nextMonthLabel` name the calendar's month buttons.

### Choosing a range

The calendar, a [RangeCalendar](../range-calendar/+page.md), opens on the range's first date, or else today, with every date in the range selected. The first date the user chooses starts a new range, shown selected alone, and the second ends it, closing the calendar. The two can come in either order, and the same date twice makes a range of one day. Between the two, the dates from the first to the one hovered or focused show as the range the second would make, and Escape drops the first, showing the range again. Closing the calendar after only one date leaves the range as it was. Give `endPrompt` to show and announce text asking for the second date once the first is chosen, such as "Now choose the check-out date", as the [calendar buttons example](#calendar-buttons) does.

### Typing a range

Each field shows its date in the numeric form of `locale`, such as `03/12/2026` in `en-US`, and reads a date typed the same way once it loses focus or on Enter: the day, month and 4-digit year in the locale's order, with any separators and no leading zeros needed. `YYYY-MM-DD` is read in every locale. Text that names no date, one outside `min` and `max`, or one that would put the range out of order, such as a first date after the last, reverts to the date before; empty the other field first to move the range past it. An emptied field clears its date. Say which form you expect in `description`, as every example here does: a screen reader reads it with each field, which a `placeholder` isn't. Leaving a field without editing it never changes the value. Bind `value` to follow it; the date range picker replaces the object rather than changing it:

<Example example={value} label="Value example" />

### Calendar buttons

`previousYearLabel` and `nextYearLabel` add buttons that move a year at a time, for ranges that span one, such as a lease. `closeLabel` adds a button that closes the calendar without a change, for users without an Escape key, as on a touch screen. Without them there are no such buttons. The example also names the button after the range with `changeButtonLabel`, and asks for the second date with `endPrompt`.

<Example example={buttons} label="Calendar buttons example" />

### Min and max

`min` and `max` bound the dates the user can select or type. They don't check a `value` you pass, which submits as it is: the form doesn't block one outside them, so check it yourself if your own code might set one.

<Example example={minMax} label="Min and max example" />

### Locale

`locale` sets the form dates are written and read in, and names the calendar's months and days, in its own digits. It defaults to `en-US`. `firstDayOfWeek` sets the day the calendar's weeks start on, from `0` for Sunday to `6` for Saturday, and defaults to Sunday.

<Example example={locale} label="Locale example" />

### Disabled

A disabled date range picker disables both fields and the button.

<Example example={disabled} label="Disabled example" />

### Right to left

The fields run from right to left, the first date's on the right, with the button at their left end, and the calendar opens aligned to their right, following the direction of the page or subtree.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

The WAI-ARIA Authoring Practices have no pattern for a date range. DateRangePicker follows the [date picker dialog example](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/) of the [dialog (modal) pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), choosing two dates where it chooses one. The two fields are plain text inputs, each named by its own label, in a `group` named by the label. The description and error describe both fields. The button beside them is marked `aria-haspopup="dialog"`, named after the range with `changeButtonLabel`, and opens a modal dialog, named by the label too, which holds a [RangeCalendar](../range-calendar/+page.md) and makes the rest of the page inert until it closes. The dialog opens below the fields, or above them where there's no room below.

In the calendar, every date in the range is marked `aria-selected`, so a screen reader announces each as selected. The range's first date is described by `startLabel` and its last by `endLabel`, so a screen reader tells the ends from the dates between, which are a lighter shade than the ends, or only outlined in forced colors mode. Once the first date is chosen, it alone is selected, the ends of the range it would make with the date hovered or focused are described by the same labels, and `endPrompt`, if given, is announced through a polite live region. On opening, focus moves to the range's first date, or else today, or else the first date that can be selected. The keys work as in [Calendar](../calendar/+page.md#accessibility), and choosing the second date closes the dialog:

| Key                                | Action                                                                                                                       |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Enter (in a field)                 | Takes the typed date, without submitting the form if the text changed.                                                       |
| Enter, Space (on a date)           | Starts the range at the date, or ends it there, closing the dialog and returning focus to the button.                        |
| Escape                             | Drops the first date chosen, before the second; otherwise closes the dialog without a change, returning focus to the button. |
| Tab, Shift + Tab                   | Moves focus among the dialog's buttons and dates, staying within it.                                                         |
| Arrow keys                         | Moves focus a day or a week.                                                                                                 |
| Home, End                          | Moves focus to the first or last day of the week.                                                                            |
| Page Down, Page Up                 | Moves focus to the same day of the next or previous month.                                                                   |
| Shift + Page Down, Shift + Page Up | Moves focus to the same day of the next or previous year.                                                                    |

A click on a date chooses it too, and a click outside the dialog closes it without a change.

## Forms

DateRangePicker takes part in native forms, through a hidden input for each date.

<Example example={form} label="Form example" />

- **`startName`** and **`endName`** submit the range's first and last dates, as `YYYY-MM-DD`, under those names, and `""` for a date it doesn't have, whatever the fields show.
- **`form`** names the form the date range picker belongs to, when it sits outside it.
- **`required`** is a native constraint on both fields: the form won't submit while either is empty, and `checkValidity()` reports it.
- **`disabled`** disables both fields and the button, and the date range picker submits nothing.
- **`description`** is shown under the label and linked to both fields through `aria-describedby`.
- **`error`** marks both fields `aria-invalid` and shows the message. It doesn't block submission: check the range yourself, as the example does.
- **Resetting the form** restores the range the date range picker had when it mounted, and calls `onchange` if that changed it.

Enter in a field submits the form only once the field shows its date, so a date typed but not yet taken is never left out. A form with more than one text field submits on Enter only if it has a submit button, as the example does.

## Theming

The fields, button and dialog use `--ui-radius-md`, the range `--ui-color-accent`, and an error `--ui-color-danger`. DateRangePicker reads these tokens, and the calendar inside it those of [RangeCalendar](../range-calendar/+page.md#theming) and [Calendar](../calendar/+page.md#theming):

<UsedTokens module="date-range-picker" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="date-range-picker" />
