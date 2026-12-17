---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as heading from './examples/Heading.svelte?example';
	import * as open from './examples/Open.svelte?example';
	import * as placement from './examples/Placement.svelte?example';
	import * as iconOnly from './examples/IconOnly.svelte?example';
	import * as disabled from './examples/Disabled.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Popover

A button that opens a panel of content beside it, while the rest of the page stays usable.

<Example example={basic} label="Basic example" />

## Import

```js
import { Popover } from '{name}'; // [!eval ="{name}"]
```

## Usage

The `trigger` snippet is the button's content, and `Popover`'s own content fills the panel. A click, Enter or Space opens the panel below the button and moves focus to its first focusable element, or to the panel itself when it has none. It closes on a second click, on Escape, when focus leaves it, and on a click anywhere outside it. Unlike [Dialog](../dialog/+page.md), the popover isn't modal: the page behind it stays usable, and Tab moves through the panel as if it followed the button.

### Heading and close button

The `heading` snippet is the panel's title, and names it in place of the button. Give `closeLabel` to add a close button in the panel's top corner, named by the label.

<Example example={heading} label="Heading and close button example" />

### Open

Bind `open` to follow whether the panel is shown, or to show or hide it yourself, such as once an action inside it is done. `onopenchange` is called only when the popover opens or closes itself, not when you set `open`. When it closes with focus inside, focus returns to the button.

<Example example={open} label="Open example" />

### Placement

`side` puts the panel on the `top`, `bottom`, `start` or `end` of the button, and `align` lines it up with the button's `start`, `center` or `end`. Where it doesn't fit, it flips to the other side. `--popover-max-inline-size` caps its width, `20rem` unless set.

<Example example={placement} label="Placement example" />

### Icon button

For a button that shows only an icon, hide the icon from assistive technology with `aria-hidden="true"` and name the button with `aria-label`, which names the panel too.

<Example example={iconOnly} label="Icon button example" />

### Disabled

`disabled` disables the button, which then can't open the panel or take focus.

<Example example={disabled} label="Disabled example" />

### Right to left

In right-to-left text the panel lines up with the button's right edge, and the close button sits in its top left corner.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

The APG has no popover pattern. The button follows the [WAI-ARIA disclosure pattern](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/): it tells assistive technology it opens a dialog, whether that's open, and which element it controls. The panel is a non-modal [`dialog`](https://www.w3.org/TR/wai-aria-1.2/#dialog), named by its heading, or by the button without one. It opens in the top layer, so no ancestor clips it, and flips to fit in the viewport.

| Key          | Action                                                                           |
| ------------ | -------------------------------------------------------------------------------- |
| Enter, Space | On the button, opens the panel and moves focus into it, or closes it.            |
| Tab          | Moves through the panel as if it followed the button; leaving its end closes it. |
| Shift + Tab  | Moves back through the panel to the button, which keeps it open.                 |
| Escape       | Closes the panel, returning focus to the button when focus was inside.           |

## Theming

The panel is drawn like other popups, with `--ui-color-bg`, `--ui-color-border` and `--ui-shadow-popover`, and the button like [Button](../button/+page.md). `--ui-color-accent` draws the focus rings and tints the close button on hover. Popover reads these tokens:

<UsedTokens module="popover" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does. `--popover-max-inline-size` caps the panel's width, as [the example](#theming-a-subtree) shows.

## API

<Api module="popover" />
