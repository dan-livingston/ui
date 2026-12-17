---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as multiple from './examples/Multiple.svelte?example';
	import * as itemSnippet from './examples/ItemSnippet.svelte?example';
	import * as disabled from './examples/Disabled.svelte?example';
	import * as vertical from './examples/Vertical.svelte?example';
	import * as visibleLabel from './examples/VisibleLabel.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# ToggleGroup

A set of toggle buttons, one or several of which can be pressed.

<Example example={basic} label="Basic example" />

## Import

```js
import { ToggleGroup } from '{name}'; // [!eval ="{name}"]
```

## Usage

`value` lists the values of the pressed items, and `onchange` reports it each time an item is pressed or released. By default one item is pressed at a time: pressing another releases it, and pressing it again releases it, leaving none pressed.

### Multiple

With `multiple`, any number of items can be pressed at once, and pressing one leaves the others as they are. `value` lists them in item order.

<Example example={multiple} label="Multiple example" />

### Item snippet

The `item` snippet renders each button's content, such as an icon, in place of its label. The label stays the button's accessible name, so keep any text the snippet shows the same as the label.

<Example example={itemSnippet} label="Item snippet example" />

### Disabled

A disabled item can't be pressed, and the arrow keys skip it. Unless `multiple`, a disabled item that `value` presses is still released when another item is pressed, so no more than one is ever pressed. `disabled` disables the whole group, which then has no tab stop.

<Example example={disabled} label="Disabled example" />

### Vertical

`orientation="vertical"` stacks the buttons, and the Up and Down arrows move between them.

<Example example={vertical} label="Vertical example" />

### Visible label

Leave out `label` when a visible heading names the group, and pass the heading's ID as `aria-labelledby`.

<Example example={visibleLabel} label="Visible label example" />

### Right to left

In right-to-left text the buttons run from the right, and the Left arrow moves to the next one.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

The WAI-ARIA APG has no toggle group pattern. Each button is a toggle button of the [WAI-ARIA button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/), its state exposed through `aria-pressed`, and the group moves between them as the [toolbar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/) does. The group carries the `toolbar` role, so screen readers announce that the arrow keys move between its buttons, and its `aria-orientation` says which way. Being a toolbar itself, it doesn't go inside a [Toolbar](../toolbar/+page.md): put it beside one instead. Name it with `label`, or with `aria-labelledby`. Only one button is in the tab order: the first pressed, or the first, until another takes focus, so Tab back into the group returns to the button last used.

ToggleGroup isn't a form control: like a native toggle button, a pressed item submits nothing. A choice that must reach a form belongs in a [RadioGroup](../radio-group/+page.md) or a [Checkbox](../checkbox/+page.md).

| Key          | Action                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------ |
| Tab          | Moves focus into the group, to the button last focused, and out of it on the next press.   |
| Right Arrow  | Moves to the next button, wrapping at the end. In a vertical group, Down Arrow.            |
| Left Arrow   | Moves to the previous button, wrapping at the start. In a vertical group, Up Arrow.        |
| Home         | Moves to the first button.                                                                 |
| End          | Moves to the last button.                                                                  |
| Enter, Space | Presses the focused button, or releases it. Unless `multiple`, releases the one before it. |

## Theming

A pressed button is filled with `--ui-color-accent`. ToggleGroup reads these tokens:

<UsedTokens module="toggle-group" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="toggle-group" />
