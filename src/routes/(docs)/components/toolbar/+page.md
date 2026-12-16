---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as vertical from './examples/Vertical.svelte?example';
	import * as visibleLabel from './examples/VisibleLabel.svelte?example';
	import * as mixed from './examples/Mixed.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Toolbar

A row of controls that takes a single tab stop, moved through with the arrow keys.

<Example example={basic} label="Basic example" />

## Import

```js
import { Toolbar } from '{name}'; // [!eval ="{name}"]
```

## Usage

Put the controls in the toolbar as children. Group three or more controls in a toolbar; for fewer, plain buttons are easier to reach.

### Vertical

`orientation="vertical"` stacks the controls, and the Up and Down arrows move between them.

<Example example={vertical} label="Vertical example" />

### Visible label and disabled controls

Name the toolbar by a heading with `aria-labelledby` in place of `label`. The arrow keys skip a disabled control.

<Example example={visibleLabel} label="Visible label example" />

### Mixed controls

The arrow keys move between every control that can take focus: buttons, links, selects and fields. A control that uses an arrow key itself keeps it, such as Down opening a select, a slider's arrows changing its value or a radio button's moving within its group, and a text field keeps every arrow key, Home and End to move its caret. The arrow keys can't move on from such a control, so put it last, where Tab leaves the toolbar from it and Shift+Tab goes back.

<Example example={mixed} label="Mixed controls example" />

### Right to left

In right-to-left text the controls run from the right, and the Left arrow moves to the next one.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

Toolbar follows the [WAI-ARIA toolbar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/). Name it with `label`, or with `aria-labelledby` when a visible heading names it. Only one control is in the tab order: the first, until another takes focus, so Tab back into the toolbar returns to the control last used. Before JavaScript loads, every control is in the tab order.

| Key         | Action                                                                                      |
| ----------- | ------------------------------------------------------------------------------------------- |
| Tab         | Moves focus into the toolbar, to the control last focused, and out of it on the next press. |
| Right Arrow | Moves to the next control, wrapping at the end. In a vertical toolbar, Down Arrow.          |
| Left Arrow  | Moves to the previous control, wrapping at the start. In a vertical toolbar, Up Arrow.      |
| Home        | Moves to the first control.                                                                 |
| End         | Moves to the last control.                                                                  |

## Theming

Toolbar draws a bordered surface around its controls. It reads these tokens:

<UsedTokens module="toolbar" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="toolbar" />
