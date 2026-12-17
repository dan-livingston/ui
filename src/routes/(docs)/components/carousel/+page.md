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
	import * as visibleLabel from './examples/VisibleLabel.svelte?example';
	import * as picker from './examples/Picker.svelte?example';
	import * as rotation from './examples/Rotation.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Carousel

A set of slides shown one at a time, moved through with previous and next buttons.

<Example example={basic} label="Basic example" />

## Import

```js
import { Carousel } from '{name}'; // [!eval ="{name}"]
```

## Usage

The `slide` snippet renders each slide. Each slide's `label` names it for assistive technology, so give it the slide's title, or its position, such as "2 of 5", when it has none. `roleDescription` and `slideRoleDescription` tell assistive technology what the carousel and its slides are, such as "carousel" and "slide", in the page's language. With a [slide picker](#slide-picker), the slides are tab panels and go without one. The previous and next buttons wrap around the ends.

### Visible label

Name the carousel by a heading with `aria-labelledby` in place of `label`.

<Example example={visibleLabel} label="Visible label example" />

### Value

`value` names the slide shown, and `bind:value` follows it as it changes. Without one, the first slide shows.

<Example example={value} label="Value example" />

### Slide picker

`pickerLabel` adds a tablist with a tab for each slide, named by the slide's label, to go straight to any slide. The arrow keys move between the tabs, showing each one's slide.

<Example example={picker} label="Slide picker example" />

### Rotation

`rotation` moves to the next slide every `interval` milliseconds, and adds a control, first in the tab order, to stop and restart it, labelled with `stopLabel` or `startLabel`. Rotation pauses while the pointer is over the carousel, and stops whenever keyboard focus moves to anything in it, or a click focuses something inside a slide, until the user restarts it from the rotation control. Assistive technology isn't told of each slide rotation brings, only of those the user picks.

<Example example={rotation} label="Rotation example" />

### Right to left

In right-to-left text the controls run from the right, the previous and next arrows point the other way, and the Left arrow moves to the next tab.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

Carousel follows the [WAI-ARIA carousel pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/). It's a region named with `label`, or with `aria-labelledby` when a visible heading names it, and each slide is a group named by its label, or a tab panel with a picker. Only the shown slide is exposed. Without rotation, the slides are a polite live region, so assistive technology reads the slide the user moves to.

| Key          | Action                                                                                                    |
| ------------ | --------------------------------------------------------------------------------------------------------- |
| Tab          | Moves through the rotation control, the previous button, the picked tab, the next button and the slide.   |
| Enter, Space | On the rotation control, stops or restarts rotation. On the previous or next button, moves to that slide. |
| Right Arrow  | In the picker, moves to the next tab and shows its slide, wrapping at the end.                            |
| Left Arrow   | In the picker, moves to the previous tab and shows its slide, wrapping at the start.                      |
| Home         | In the picker, moves to the first tab.                                                                    |
| End          | In the picker, moves to the last tab.                                                                     |

## Theming

The picked tab's dot is filled with `--ui-color-accent`. Carousel reads these tokens:

<UsedTokens module="carousel" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="carousel" />
