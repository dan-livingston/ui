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
	import * as indeterminate from './examples/Indeterminate.svelte?example';
	import * as range from './examples/Range.svelte?example';
	import * as labelled from './examples/Labelled.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# ProgressBar

A bar that shows how far a task has got, such as an upload or an install.

<Example example={basic} label="Basic example" />

## Import

```js
import { ProgressBar } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Value text

Screen readers announce the bare number, often as a percentage. Set `valueText` to say what the progress means instead; the bar shows it beside the label too.

<Example example={valueText} label="Value text example" />

### Indeterminate

Leave out `value` while you can't tell how far the task has got. A value that isn't a finite number, such as `loaded / total` while `total` is 0, counts as unknown too. The bar then announces no number, and a segment sweeps across it; for a user who asked for reduced motion, the segment holds still in the middle. `valueText` can still say what's happening. Pass a value once one is known, and the bar fills from the start.

<Example example={indeterminate} label="Indeterminate example" />

### Range

The range runs from `min` to `max`, 0 to 100 unless you set them. A value outside the range is shown at its nearest end. Keep `max` above `min`: a `max` below it is raised to meet it, and a bound that isn't a number falls back to its default. A progress bar shows a task moving toward its end; for a measurement within a range, such as storage used, use [Meter](../meter/+page.md) instead.

<Example example={range} label="Range example" />

### Labelling

`label` shows a label above the bar and names it. Without it, name the bar with `aria-labelledby`, pointing at a heading or other text on the page, or with `aria-label`.

<Example example={labelled} label="Labelling example" />

### Right to left

In right-to-left text the label starts at the right, the value text sits at the left, and the bar fills, and sweeps, from the right.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

The WAI-ARIA APG has no pattern for a progress bar. ProgressBar has the [`progressbar` role](https://www.w3.org/TR/wai-aria-1.2/#progressbar), and otherwise follows the closest pattern, the [meter pattern](https://www.w3.org/WAI/ARIA/apg/patterns/meter/), which shows a value in a range the same way. Its value and range are in `aria-valuenow`, `aria-valuemin` and `aria-valuemax`, and `valueText` in `aria-valuetext`; while indeterminate it has no `aria-valuenow`. Its label names it through `aria-labelledby`. It shows progress rather than taking input, so it isn't focusable.

ProgressBar isn't a live region, so screen readers don't announce each change of value. To tell users a task has finished, announce it yourself, such as with a [Toast](../toast/+page.md). While a region of the page is loading, set `aria-busy="true"` on it, and point its `aria-describedby` at the bar.

| Key | Action                                                       |
| --- | ------------------------------------------------------------ |
| Tab | Passes over the progress bar, which takes no keyboard input. |

## Theming

The bar fills with `--ui-color-accent` inside a track bordered with `--ui-color-border`. ProgressBar reads these tokens:

<UsedTokens module="progress-bar" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="progress-bar" />
