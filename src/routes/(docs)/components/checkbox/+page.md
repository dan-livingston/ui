---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as disabled from './examples/Disabled.svelte?example';
	import * as form from './examples/Form.svelte?example';
	import * as group from './examples/Group.svelte?example';
	import * as labelHidden from './examples/LabelHidden.svelte?example';
	import * as mixed from './examples/Mixed.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Checkbox

A box the user checks or unchecks to choose an option, or to agree to something.

<Example example={basic} label="Basic example" />

## Import

```js
import { Checkbox } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Checked

Bind `checked` to follow the checkbox, or set it to start it checked; it's unchecked unless you do. `onchange` receives the new state each time the user checks or unchecks it.

### Mixed

Set `indeterminate` to show a checkbox as partly checked, with a dash: screen readers announce it as mixed. It suits a checkbox that checks or unchecks a group of options, while only some of them are checked. Checking or unchecking it clears `indeterminate`, as on a native checkbox, so derive it from the options, as the example does, or bind it.

The input reads `indeterminate` once the page has loaded its JavaScript: until then, the box draws the dash, but the input reports only whether it's checked.

<Example example={mixed} label="Mixed example" />

### Disabled

A disabled checkbox can't be checked or unchecked, is left out of the tab order, and submits nothing.

<Example example={disabled} label="Disabled example" />

### Groups

Put checkboxes for related options in a `fieldset` whose `legend` names them, so screen readers announce the group's name as focus enters it. Give them one `name` and a `value` each, and the form submits the value of every checked one.

<Example example={group} label="Group example" />

### Hidden label

Set `labelHidden` to show only the box, where what's around it says what the checkbox is for, such as a column of checkboxes that select rows. The label stays in the page, out of sight, so screen readers still announce it as the checkbox's name: make it say which row, as in "Select the message from Ana", rather than just "Select". A description or error still shows, beside the box.

<Example example={labelHidden} label="Hidden label example" />

### Right to left

In right-to-left text the checkbox sits at the right with its label to its left.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

Checkbox follows the [WAI-ARIA checkbox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/). It's a native checkbox, so screen readers announce it as checked, unchecked or mixed, and its label names it. Clicking the checkbox or its label toggles it.

| Key   | Action                                                 |
| ----- | ------------------------------------------------------ |
| Tab   | Moves focus to the checkbox.                           |
| Space | Checks or unchecks the checkbox, clearing a mixed one. |

## Forms

Checkbox takes part in native forms. While it's checked, a hidden input submits `value` under `name`, `"on"` unless you set it; while it's unchecked, it submits nothing, as a native checkbox does. A mixed checkbox submits by whether it's checked underneath.

<Example example={form} label="Form example" />

- **`name`** submits the value under that name.
- **`form`** names the form the checkbox belongs to, when it sits outside it.
- **`required`** stops the form submitting until the checkbox is checked.
- **`disabled`** stops the checkbox changing, and it submits nothing.
- **`description`** is shown under the label and linked to the checkbox through `aria-describedby`.
- **`error`** marks the checkbox `aria-invalid`, borders the box in the danger color, and shows the message. It doesn't block submission: check the value yourself, as the example does.
- **Resetting the form** restores the state the checkbox had when it mounted, mixed included, and calls `onchange` if that changed whether it's checked.

## Theming

An unchecked checkbox is a box bordered in `--ui-color-border` on `--ui-color-bg`; a checked or mixed one fills the box with `--ui-color-accent`, and draws its mark in `--ui-color-bg`. The box is `--ui-icon-size` across. Checkbox reads these tokens:

<UsedTokens module="checkbox" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="checkbox" />
