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
	import * as labelled from './examples/Labelled.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Meter

A bar that shows a value within a known range, such as storage used or battery left.

<Example example={basic} label="Basic example" />

## Import

```js
import { Meter } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Value text

Screen readers announce the bare number, often as a percentage. Set `valueText` to say what the value means instead; the meter shows it beside the label too.

<Example example={valueText} label="Value text example" />

### Range

The range runs from `min` to `max`, 0 to 100 unless you set them. A value outside the range is shown at its nearest end. Keep `max` above `min`: a `max` below it is raised to meet it, and a bound that isn't a number falls back to its default. A meter shows a measurement; for progress toward finishing a task, use [ProgressBar](../progress-bar/+page.md) instead.

<Example example={range} label="Range example" />

### Labelling

`label` shows a label above the bar and names the meter. Without it, name the meter with `aria-labelledby`, pointing at a heading or other text on the page, or with `aria-label`.

<Example example={labelled} label="Labelling example" />

### Right to left

In right-to-left text the label starts at the right, the value text sits at the left, and the bar fills from the right.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

Meter follows the [WAI-ARIA meter pattern](https://www.w3.org/WAI/ARIA/apg/patterns/meter/). It has the `meter` role, with its value and range in `aria-valuenow`, `aria-valuemin` and `aria-valuemax`, and `valueText` in `aria-valuetext`. Its label names it through `aria-labelledby`. It shows a value rather than taking one, so it isn't focusable.

| Key | Action                                                |
| --- | ----------------------------------------------------- |
| Tab | Passes over the meter, which takes no keyboard input. |

## Theming

The bar fills with `--ui-color-accent` inside a track bordered with `--ui-color-border`. Meter reads these tokens:

<UsedTokens module="meter" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="meter" />
