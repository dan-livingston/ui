---
section: Components
---

<script>
	import { name } from '../../../../package.json';
	import Api from '../../../site/Api.svelte';
	import Example from '../../../site/Example.svelte';
	import UsedTokens from '../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as sides from './examples/Sides.svelte?example';
	import * as delay from './examples/Delay.svelte?example';
	import * as ownAttributes from './examples/OwnAttributes.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Tooltip

A short description of a control, shown while it's hovered or focused.

<Example example={basic} label="Basic example" />

## Import

```js
import { Tooltip } from '{name}'; // [!eval ="{name}"]
```

## Usage

### The trigger

The `children` snippet renders the trigger, which must be focusable, such as a [Button](../button/+page.md). Spread the `trigger()` it receives on it: the attributes that position the tooltip and link it to the trigger.

### Sides

`side` puts the tooltip on the `top`, `bottom`, `start` or `end` of its trigger, and `align` lines it up with the trigger's `start`, `center` or `end`. It flips to the other side when it doesn't fit.

<Example example={sides} label="Sides example" />

### Delay

`delay` is how long, in milliseconds, the pointer rests on the trigger before the tooltip shows. Focus shows it at once.

<Example example={delay} label="Delay example" />

### Attributes of your own

Pass your own `aria-describedby` and `style` to `trigger()`, so they merge with the tooltip's instead of replacing them.

<Example example={ownAttributes} label="Own attributes example" />

### Right to left

`start` and `end` follow the direction of the trigger's subtree. Firefox misplaces the tooltip in a right-to-left part of a left-to-right page, as this one is ([bug 2019601](https://bugzilla.mozilla.org/show_bug.cgi?id=2019601)).

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

Tooltip follows the [WAI-ARIA tooltip pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/). Its text becomes the trigger's accessible description, so it adds to the trigger's name rather than replacing it: an icon-only trigger still needs an `aria-label`. The tooltip stays open while the pointer is on the trigger or the tooltip, so it can be read, as [WCAG 1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html) asks.

| Key    | Action                                                          |
| ------ | --------------------------------------------------------------- |
| Tab    | Moving focus to the trigger shows the tooltip.                  |
| Escape | Hides the tooltip until the trigger is next hovered or focused. |

## Theming

The tooltip is drawn in the inverse of the page's colors: `--ui-color-fg` behind `--ui-color-bg` text. Tooltip reads these tokens:

<UsedTokens module="tooltip" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="tooltip" />
