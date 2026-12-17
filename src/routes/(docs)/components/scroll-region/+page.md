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
	import * as blockSize from './examples/BlockSize.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# ScrollRegion

A scroller for content that may not fit, such as a wide table, code or an image, which the keyboard can scroll.

<Example example={basic} label="Basic example" />

## Import

```js
import { ScrollRegion } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Scrolling content that doesn't fit

ScrollRegion fills its container, and its content keeps its own width. When the content is wider, as a long line of code is on a narrow screen, it scrolls sideways inside the region, and the page doesn't. While it scrolls, the region takes a tab stop, so a keyboard can scroll it with the arrow keys, and has the `region` role, named by its `aria-label`, so a screen reader says what took focus. While the content fits, the region is neither, and Tab passes it by. The hero example above shows this: narrow the window until the command doesn't fit, and Tab stops on it.

`class` and `style` go on the scroller, along with any other attribute. ScrollRegion has no margin or border of its own: add them with a class.

### Naming

Name the region with `aria-label`, or, where its name is already on the page, such as a heading, with `aria-labelledby`. Without either, the region still takes a tab stop while its content overflows, but has no role, as a region needs a name.

<Example example={labelled} label="Naming example" />

### Scrolling up and down

Given a block size, such as a `max-block-size` in `style`, the region scrolls content taller than it too, and takes a tab stop while it does.

<Example example={blockSize} label="Block size example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

The WAI-ARIA APG has no pattern for a scroller. While its content overflows, ScrollRegion is a [`region`](https://www.w3.org/TR/wai-aria-1.2/#region) in the tab order, as the APG's [landmark regions practice](https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/) describes for an area a screen reader user should be able to find and name. Chrome and Firefox make a scroller a tab stop by themselves, but only while nothing inside it is focusable, and Safari never does, so ScrollRegion adds the tab stop in every browser. The role and tab stop come and go as the content or the container changes size.

| Key                | Action                                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------------------------ |
| Tab                | Moves focus to the region while its content overflows it, then to any link or control inside, and out again. |
| Arrow keys         | Scroll the focused region.                                                                                   |
| Page Up, Page Down | Scroll the focused region up or down by a page.                                                              |
| Home, End          | Scroll the focused region to its top or bottom.                                                              |

## Theming

The region draws its content in `--ui-color-fg`, and a focus ring `--ui-focus-ring-width` wide in `--ui-color-accent`, inside its edge so a container that clips its overflow keeps it. ScrollRegion reads these tokens:

<UsedTokens module="scroll-region" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="scroll-region" />
