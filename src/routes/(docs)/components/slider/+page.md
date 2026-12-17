---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as valueText from './examples/ValueText.svelte?example';
	import * as range from './examples/Range.svelte?example';
	import * as vertical from './examples/Vertical.svelte?example';
	import * as disabled from './examples/Disabled.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
	import * as form from './examples/Form.svelte?example';
</script>

# Slider

A thumb you drag along a track, or move with the keyboard, to pick a number from a range.

<Example example={basic} label="Basic example" />

## Import

```js
import { Slider } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Value text

Screen readers announce the bare number. Set `valueText` to a function that puts the value in words, such as a price or a temperature: the slider announces what it returns, and shows it beside the label.

<Example example={valueText} label="Value text example" />

### Range and step

The range runs from `min` to `max`, 0 to 100 unless you set them, in steps of `step`, counted from `min`. The arrow keys move one step, and Page Up and Page Down move `pageStep`, a tenth of the range unless you set it. Bind `value` to follow it; without one, the slider starts halfway along, as a native range input does.

As in a native range input, a value off a step moves to the nearest one, and one outside the range to its nearest end. When a whole number of steps doesn't fit, the last step that does is the highest value. A bound that isn't a number falls back to its default, a `max` below `min` is raised to meet it, and a `step` that isn't a positive number falls back to 1.

<Example example={range} label="Range and step example" />

### Vertical

Set `orientation` to `"vertical"` for a slider that rises from `min` at the bottom. `--slider-block-size` sets its length, `10rem` unless you set it.

<Example example={vertical} label="Vertical example" />

### Disabled

A disabled slider can't be moved, is left out of the tab order, and submits nothing.

<Example example={disabled} label="Disabled example" />

### Right to left

In right-to-left text the label starts at the right, the value text sits at the left, and the slider fills from the right. The left arrow moves it toward the end, the right arrow toward the start. A vertical slider has no left or right end, so its arrows don't swap.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

Slider follows the [WAI-ARIA slider pattern](https://www.w3.org/WAI/ARIA/apg/patterns/slider/). Its thumb has the `slider` role and takes focus, with its value and range in `aria-valuenow`, `aria-valuemin` and `aria-valuemax`, `valueText` in `aria-valuetext`, and its orientation in `aria-orientation`. Its label names it through `aria-labelledby`. Pressing anywhere along the track moves the thumb there, and dragging moves it on.

| Key                    | Action                             |
| ---------------------- | ---------------------------------- |
| Right Arrow, Up Arrow  | Increases the value by one step.   |
| Left Arrow, Down Arrow | Decreases the value by one step.   |
| Page Up                | Increases the value by `pageStep`. |
| Page Down              | Decreases the value by `pageStep`. |
| Home                   | Sets the value to the minimum.     |
| End                    | Sets the value to the maximum.     |

In right-to-left text, Left Arrow increases a horizontal slider's value and Right Arrow decreases it. A vertical slider keeps Right Arrow increasing.

## Forms

Slider takes part in native forms. A hidden input submits its value.

<Example example={form} label="Form example" />

- **`name`** submits the value under that name.
- **`form`** names the form the slider belongs to, when it sits outside it.
- **`disabled`** stops the slider changing, and it submits nothing.
- **`description`** is shown under the label and linked to the thumb through `aria-describedby`.
- **`error`** marks the thumb `aria-invalid`, borders the track in the danger color, and shows the message. It doesn't block submission: check the value yourself, as the example does.
- **Resetting the form** restores the value the slider had when it mounted, and calls `onchange` if that changed it.

A slider always holds a value, so there's no `required`, as a native range input ignores it.

## Theming

The track fills with `--ui-color-accent` inside a border of `--ui-color-border`, and the thumb is a ring of the accent, `--ui-space-4` across. Slider reads these tokens:

<UsedTokens module="slider" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="slider" />
