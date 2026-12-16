---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as labelled from './examples/Labelled.svelte?example';
	import * as size from './examples/Size.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Spinner

A spinning ring that shows a task is under way while how far it has got is unknown.

<Example example={basic} label="Basic example" />

## Import

```js
import { Spinner } from '{name}'; // [!eval ="{name}"]
```

## Usage

A spinner never shows how far a task has got. Where you know that, such as the bytes of an upload, use a [ProgressBar](../progress-bar/+page.md) with a `value` instead.

For a user who asked for reduced motion, the ring holds still.

### Labelling

`label` shows a label beside the ring and names the spinner. Without it, name the spinner with `aria-labelledby`, pointing at a heading or other text on the page, or with `aria-label`.

<Example example={labelled} label="Labelling example" />

### Size

The ring is as wide as `--ui-icon-size`. Override it on the spinner, or on an element around it, to make the ring larger; the label keeps the surrounding font.

<Example example={size} label="Size example" />

### Right to left

In right-to-left text the ring sits at the right, with the label to its left. It still turns clockwise.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

The WAI-ARIA APG has no pattern for a spinner. Spinner has the [`progressbar` role](https://www.w3.org/TR/wai-aria-1.2/#progressbar) with no `aria-valuenow`, which makes it an indeterminate progress bar, and otherwise follows the closest pattern, the [meter pattern](https://www.w3.org/WAI/ARIA/apg/patterns/meter/). Its label names it through `aria-labelledby`, and the ring is hidden from assistive technology. It shows activity rather than taking input, so it isn't focusable.

Spinner isn't a live region, so screen readers don't announce it appearing or going. While a region of the page is loading, set `aria-busy="true"` on it, and point its `aria-describedby` at the spinner. To tell users a task has finished, announce it yourself, such as with a [Toast](../toast/+page.md).

| Key | Action                                                  |
| --- | ------------------------------------------------------- |
| Tab | Passes over the spinner, which takes no keyboard input. |

## Theming

The ring's arc is drawn in `--ui-color-accent`, over a faint track mixed from the same color. Spinner reads these tokens:

<UsedTokens module="spinner" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="spinner" />
