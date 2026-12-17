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
	import * as decorative from './examples/Decorative.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Separator

A line that divides groups of content, such as sections of a page or sets of links.

<Example example={basic} label="Basic example" />

## Import

```js
import { Separator } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Vertical

Set `orientation` to `"vertical"` to divide items laid out in a row. The line stretches to the height of the flex or grid row it sits in, such as the height of the buttons beside it.

<Example example={vertical} label="Vertical example" />

### Decorative

Screen readers announce a separator, which helps a reader tell groups apart. Where the line only decorates, and the content around it already reads as one piece, such as a heading and the text under it, set `decorative` to hide it from assistive technology.

<Example example={decorative} label="Decorative example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

The WAI-ARIA APG has no pattern for a static separator. Separator has the [`separator` role](https://www.w3.org/TR/wai-aria-1.2/#separator), with its `orientation` in `aria-orientation`, unless it's `decorative`, which leaves it no role. Name it with `aria-label` where the groups it divides need telling apart. It divides content rather than resizing it, so it isn't focusable: for a separator the user drags or moves with the arrow keys to resize the panes beside it, follow the [window splitter pattern](https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/) instead.

| Key | Action                                                    |
| --- | --------------------------------------------------------- |
| Tab | Passes over the separator, which takes no keyboard input. |

## Theming

The line is `--ui-border-width` wide, in `--ui-color-border`. Separator reads these tokens:

<UsedTokens module="separator" />

Override either of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does. Separator has no margin of its own: space it with a margin, or with the gap of the layout it sits in.

## API

<Api module="separator" />
