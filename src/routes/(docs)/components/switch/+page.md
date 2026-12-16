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
	import * as group from './examples/Group.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
	import * as form from './examples/Form.svelte?example';
</script>

# Switch

A control that turns a setting on or off, taking effect as soon as it changes.

<Example example={basic} label="Basic example" />

## Import

```js
import { Switch } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Checked

Bind `checked` to follow the switch, or set it to start it on; it's off unless you do. `onchange` receives the new state each time the user turns the switch on or off.

Keep `label` the same whichever way the switch is set: it names the setting, and screen readers announce the state themselves.

### Disabled

A disabled switch can't be turned on or off, is left out of the tab order, and submits nothing.

<Example example={disabled} label="Disabled example" />

### Groups

Put switches for related settings in a `fieldset` whose `legend` names them, so screen readers announce the group's name as focus enters it.

<Example example={group} label="Group example" />

### Right to left

In right-to-left text the switch sits at the right with its label to its left, and the thumb moves to the left when on.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

Switch follows the [WAI-ARIA switch pattern](https://www.w3.org/WAI/ARIA/apg/patterns/switch/). It's a native checkbox with the `switch` role, so screen readers announce it as a switch that's on or off, and its label names it. Clicking the switch or its label toggles it.

| Key   | Action                      |
| ----- | --------------------------- |
| Tab   | Moves focus to the switch.  |
| Space | Turns the switch on or off. |

Enter does nothing, as on a native checkbox: the pattern makes it optional.

## Forms

Switch takes part in native forms. While it's on, a hidden input submits `value` under `name`, `"on"` unless you set it; while it's off, it submits nothing, as a checkbox does.

<Example example={form} label="Form example" />

- **`name`** submits the value under that name.
- **`form`** names the form the switch belongs to, when it sits outside it.
- **`required`** stops the form submitting until the switch is on.
- **`disabled`** stops the switch changing, and it submits nothing.
- **`description`** is shown under the label and linked to the switch through `aria-describedby`.
- **`error`** marks the switch `aria-invalid`, borders the track in the danger color, and shows the message. It doesn't block submission: check the value yourself, as the example does.
- **Resetting the form** restores the state the switch had when it mounted, and calls `onchange` if that changed it.

## Theming

An off switch is a track bordered in `--ui-color-border` with a thumb in `--ui-color-fg-muted`; an on one fills the track with `--ui-color-accent`, and its thumb takes `--ui-color-bg`. The thumb is `--ui-space-4` across. Switch reads these tokens:

<UsedTokens module="switch" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="switch" />
