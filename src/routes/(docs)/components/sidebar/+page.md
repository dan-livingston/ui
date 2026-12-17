---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as closeButton from './examples/CloseButton.svelte?example';
	import * as layout from './examples/Layout.svelte?example';
	import * as toggle from './examples/Toggle.svelte?example';
	import * as size from './examples/Size.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Sidebar

A navigation or complementary landmark that shows beside the page on wide screens and collapses into a drawer behind a toggle on narrow ones.

<Example example={basic} label="Basic example" />

## Import

```js
import { Sidebar } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Wide and narrow screens

At a viewport `48rem` wide or more, the sidebar shows in place, where your layout puts it, and its toggle is hidden. Narrower, it collapses behind the toggle: a button whose content is the `toggle` snippet, which also names it. The toggle opens the sidebar as a drawer over the page, along the start edge at full height, with the page dimmed behind it. Narrow your browser to see the examples on this page collapse.

The drawer is a native popover, so the toggle opens it even before the page's JavaScript loads. Escape and a click outside close it, as does moving focus out of it, so the drawer never covers the element focus moved to.

### Toggle snippet

The `toggle` snippet is the toggle button's content, and gives it its accessible name. An icon beside the text, such as the usual three lines, is decoration, so hide it with `aria-hidden`. The button lays its content out in a row, so an icon needs no wrapper. Keep text in the snippet: an icon alone leaves the button with no name.

<Example example={toggle} label="Toggle snippet example" />

### Naming the landmark

The sidebar is a `navigation` landmark by default: a `<nav>`. Name it with `aria-label` or `aria-labelledby`, which go to the landmark, so a screen reader user can tell it from the page's other navigation. Set `landmark="complementary"` for content that supports the page rather than navigating it, such as related articles: the sidebar is then an `<aside>`. A complementary landmark must not sit inside another landmark, such as `main`, so put it beside the page's `main`, not in it.

```svelte
<Sidebar landmark="complementary" aria-label="Related articles">…</Sidebar>
```

### Close button

Give `closeLabel` to add a close button in the drawer's end corner, named by the label. It shows only in the drawer. The drawer usually covers its toggle, and on a touch screen there's no Escape, so give one where the drawer is wide enough to leave little page to tap outside it.

<Example example={closeButton} label="Close button example" />

### Open state and layout

Bind `open` to follow or set whether the drawer is open. `onopenchange` is called whenever the drawer opens or closes itself: from the toggle, the close button, Escape, a click outside, focus leaving it, or the viewport widening past `48rem`, which closes it. An `open` you set on a wide screen opens the drawer once the viewport narrows.

Place the sidebar with your own layout, such as a grid column beside the page's content on wide screens. In an app that navigates without reloading, a link changes the page under the drawer, so close it when one is clicked: other attributes, such as `onclick`, go to the landmark.

<Example example={layout} label="Open state and layout example" />

### Size

The drawer is `16rem` wide; set `--sidebar-inline-size` to change it. It always leaves `4rem` of the page beside it, to tap to close it. On wide screens the sidebar takes the width your layout gives it.

<Example example={size} label="Size example" />

### Right to left

In right-to-left text the drawer opens along the right edge, and its close button sits in its top left corner.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

The WAI-ARIA APG has no sidebar pattern. Sidebar is a [navigation](https://www.w3.org/WAI/ARIA/apg/patterns/landmarks/examples/navigation.html) or [complementary](https://www.w3.org/WAI/ARIA/apg/patterns/landmarks/examples/complementary.html) landmark, and its toggle follows the [disclosure pattern](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/): a button with `aria-expanded`, which `aria-controls` the landmark. A collapsed drawer is hidden from assistive technology and out of the tab order. The drawer isn't modal: the page behind it stays reachable, and the drawer closes as soon as focus leaves it, so focus never lands on an element it covers. Tab moves from the toggle into the drawer. When Escape, the toggle or the close button closes the drawer while focus is inside it, focus returns to the toggle. A click outside leaves focus where the click put it, as with any popover: on what was clicked, or on the page when that can't take focus.

The toggle's `aria-expanded` follows `open`, which the page's JavaScript keeps in step. A drawer opened before the JavaScript loads is open, but its toggle reads as collapsed until it does.

| Key           | Action                                                                                     |
| ------------- | ------------------------------------------------------------------------------------------ |
| Enter / Space | On the toggle, opens or closes the drawer.                                                 |
| Tab           | Moves from the toggle into the drawer; from its last element, closes it and moves past it. |
| Shift + Tab   | From the drawer's first element, closes the drawer and moves focus back to the toggle.     |
| Escape        | Closes the drawer and returns focus to the toggle.                                         |

## Theming

The drawer's background is `--ui-color-bg`, its edge `--ui-color-border` and its shadow `--ui-color-shadow`, and `--ui-color-backdrop` dims the page behind it. The toggle and close button are tinted with `--ui-color-accent` on hover, and draw their focus rings in it. On wide screens the sidebar has no background or border of its own, so it takes your layout's. Sidebar reads these tokens:

<UsedTokens module="sidebar" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does. `--sidebar-inline-size` sets the drawer's width, as [Size](#size) shows.

## API

<Api module="sidebar" />
