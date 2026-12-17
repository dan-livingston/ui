---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as side from './examples/Side.svelte?example';
	import * as description from './examples/Description.svelte?example';
	import * as closeButton from './examples/CloseButton.svelte?example';
	import * as size from './examples/Size.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Drawer

A modal panel that opens along an edge of the screen, keeping the user on its content until they close it.

<Example example={basic} label="Basic example" />

## Import

```js
import { Drawer } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Open

Bind `open` to a button of your own that opens the drawer, and set it back to `false` to close it. `onopenchange` is called only when the drawer closes itself: on Escape, from a click on the page beside it, from its close button, or from a `<form method="dialog">` inside it. While it's open the rest of the page is inert, and once it closes focus returns to the element that had it, such as the button that opened it.

The `heading` snippet is the drawer's title, and gives it its accessible name.

A drawer is a modal dialog that keeps the page in view beside it. For a panel of navigation that shows in place on wide screens, use [Sidebar](../sidebar/+page.md) instead.

### Side

`side` picks the edge the drawer opens from: `end`, the default, `start`, `top` or `bottom`. `start` and `end` follow the text direction. A `start` or `end` drawer takes the screen's full height; a `top` or `bottom` one its full width, and the height of its content. Each leaves at least `4rem` of the page beside it to click to close it, and scrolls content too long for the rest.

<Example example={side} label="Side example" />

### Description

`description` is a line under the heading that assistive technology reads with the drawer's name when it opens. Leave it out for a drawer whose content speaks for itself.

<Example example={description} label="Description example" />

### Close button

Give `closeLabel` to add a close button in the drawer's top corner, named by the label. Without it, a click beside the drawer or Escape closes it, but a pointer user may not know to click outside, so give the drawer a close button or a way to close in its content.

<Example example={closeButton} label="Close button example" />

### Size

A `start` or `end` drawer is `20rem` wide; set `--drawer-inline-size` to change it. A `top` or `bottom` drawer is as tall as its content; set `--drawer-block-size` to fix its height.

<Example example={size} label="Size example" />

### Right to left

In right-to-left text a `start` drawer opens from the right edge and an `end` drawer from the left, and the close button sits in the top left corner.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

Drawer follows the [WAI-ARIA dialog (modal) pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/). It's a native `<dialog>` opened as a modal, marked `aria-modal="true"`, named by its heading through `aria-labelledby` and, given a `description`, described by it through `aria-describedby`. Everything outside it is inert while it's open, so neither the pointer, the keyboard nor assistive technology reaches the page behind: a click there closes the drawer rather than reaching what's under it.

When it opens, focus moves to the first focusable element inside it, or to the element in its content marked `autofocus`. When it closes, focus returns to the element that had it before. Where that element is gone, or the next step lies elsewhere, move focus in `onopenchange`: the drawer has closed by then, so your choice stands.

| Key         | Action                                                                                            |
| ----------- | ------------------------------------------------------------------------------------------------- |
| Tab         | Moves focus to the next focusable element in the drawer, wrapping from the last to the first.     |
| Shift + Tab | Moves focus to the previous focusable element in the drawer, wrapping from the first to the last. |
| Escape      | Closes the drawer.                                                                                |

## Theming

The drawer's background is `--ui-color-bg`, its inner edge `--ui-color-border` and its shadow `--ui-color-shadow`, and `--ui-color-backdrop` dims the page beside it. The close button is tinted with `--ui-color-accent` on hover, and draws its focus ring in it. Drawer reads these tokens:

<UsedTokens module="drawer" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does. `--drawer-inline-size` and `--drawer-block-size` set its size, as [Size](#size) shows.

## API

<Api module="drawer" />
