---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as checked from './examples/Checked.svelte?example';
	import * as submenu from './examples/Submenu.svelte?example';
	import * as disabled from './examples/Disabled.svelte?example';
	import * as inside from './examples/Inside.svelte?example';
	import * as itemSnippet from './examples/ItemSnippet.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# ContextMenu

An area that opens a menu of commands where the user right-clicks it, or from the keyboard.

<Example example={basic} label="Basic example" />

## Import

```js
import { ContextMenu } from '{name}'; // [!eval ="{name}"]
```

## Usage

Wrap the content the menu belongs to in `ContextMenu`, and list the menu's entries in `items`. A right-click opens the menu where it lands, in place of the browser's own, and so does a long press where the browser opens context menus that way, as Android's do but Safari on iOS doesn't; Shift+F10 or the Menu key opens it at the focused element. Picking an item calls `onselect` with its value, closes the menu and returns focus to where it opened from. Values must be unique across the whole menu, submenus included.

### Checkbox and radio items

An entry with `type: 'checkbox'` turns on and off, and a `type: 'radio-group'` holds items of which one at a time is on. `checked` lists the values of every item that's on, and `oncheckedchange` reports each change. Enter or a click changes an item and closes the menu; Space changes it and keeps the menu open.

<Example example={checked} label="Checkbox and radio items example" />

### Submenus

An entry with its own `items` opens a submenu beside the menu. Submenus nest to any depth.

<Example example={submenu} label="Submenu example" />

### Separators

A `{ type: 'separator' }` entry draws a line between groups of entries, as in the [basic example](#contextmenu).

### Disabled items

A disabled item does nothing when picked, and a disabled item with a submenu doesn't open it. Unlike a disabled button, it stays focusable, so keyboard and screen reader users can still find it with the arrow keys or by typing its first letter, as the APG recommends for menus.

<Example example={disabled} label="Disabled items example" />

### Focusable content

The area is in the tab order, so keyboard users can reach it and open its menu. When its content has focusable elements of its own, such as a list of files, pass `tabindex={-1}`: the menu opens from any of them just the same, and returns focus to it on closing. To learn which one it opened from, listen for `contextmenu` and `focus` on them, as below, and name the menu after it.

<Example example={inside} label="Focusable content example" />

### Item snippet

The `item` snippet renders each item's content in place of its label, such as to show a keyboard shortcut beside it. The item's `label` still names it for typeahead.

<Example example={itemSnippet} label="Item snippet example" />

### Right to left

In right-to-left text the menu opens toward the left of the pointer, submenus open to the left, and the Left and Right arrows swap.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

`--context-menu-max-block-size` sets how tall the menu grows before it scrolls.

<Example example={themed} label="Theming example" />

## Accessibility

ContextMenu's menu follows the [WAI-ARIA menu and menubar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/). Name it with `label`, such as after the thing it acts on; each submenu takes its name from the item that opens it. The area takes focus, so keyboard users can open the menu, but has no role of its own: give it one and a name that say what it holds, such as `role="region"` with `aria-label`, or pass `tabindex={-1}` when its content takes focus itself. Nothing in ARIA tells assistive technology that an element has a context menu, so mention it where users need to know, such as in the area's description. The menu opens with focus on its first item, flipping to fit in the viewport, and closes when focus leaves it.

| Key                  | Action                                                                          |
| -------------------- | ------------------------------------------------------------------------------- |
| Shift+F10, Menu      | On the area or an element inside it, opens the menu at its first item.          |
| Down Arrow, Up Arrow | Moves to the next or previous item, wrapping.                                   |
| Home, End            | Moves to the first or last item.                                                |
| Enter                | Opens the focused item's submenu, or picks the item, closing every menu.        |
| Space                | As Enter, except that a checkbox or radio item changes and its menu stays open. |
| Right Arrow          | Opens the focused item's submenu at its first item.                             |
| Left Arrow           | Closes a submenu, returning to the item that opened it.                         |
| Escape               | Closes a submenu, or the menu, returning focus to where it opened from.         |
| Tab, Shift+Tab       | Closes the menu and moves on from where it opened.                              |
| A character          | Moves to the next item whose label starts with it.                              |

In right-to-left text, Left Arrow and Right Arrow swap.

## Theming

The menu is drawn like other popups, with `--ui-color-bg`, `--ui-shadow-popover` and `--ui-color-border`, and the focused item is tinted with `--ui-color-accent`, which also draws the focus ring around the area. ContextMenu reads these tokens:

<UsedTokens module="context-menu" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does. `--context-menu-max-block-size` sets how tall its menu grows, as [the example](#theming-a-subtree) shows.

## API

<Api module="context-menu" />
