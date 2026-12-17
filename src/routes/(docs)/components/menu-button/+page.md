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
	import * as iconOnly from './examples/IconOnly.svelte?example';
	import * as itemSnippet from './examples/ItemSnippet.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# MenuButton

A button that opens a menu of commands.

<Example example={basic} label="Basic example" />

## Import

```js
import { MenuButton } from '{name}'; // [!eval ="{name}"]
```

## Usage

Put the button's label in `MenuButton`'s content, and list the menu's entries in `items`. A click, Enter, Space or Down Arrow opens the menu below the button with focus on its first item, and Up Arrow on its last. Picking an item calls `onselect` with its value, closes the menu and returns focus to the button. Values must be unique across the whole menu, submenus included.

### Checkbox and radio items

An entry with `type: 'checkbox'` turns on and off, and a `type: 'radio-group'` holds items of which one at a time is on. `checked` lists the values of every item that's on, and `oncheckedchange` reports each change. Enter or a click changes an item and closes the menu; Space changes it and keeps the menu open.

<Example example={checked} label="Checkbox and radio items example" />

### Submenus

An entry with its own `items` opens a submenu beside the menu. Submenus nest to any depth.

<Example example={submenu} label="Submenu example" />

### Separators

A `{ type: 'separator' }` entry draws a line between groups of entries, as in the [basic example](#menubutton).

### Disabled

`disabled` disables the button, which then can't open its menu or take focus. A disabled item does nothing when picked, and a disabled item with a submenu doesn't open it. Unlike a disabled button, it stays focusable, so keyboard and screen reader users can still find it with the arrow keys or by typing its first letter, as the APG recommends for menus.

<Example example={disabled} label="Disabled example" />

### Icon button

For a button that shows only an icon, hide the icon from assistive technology with `aria-hidden="true"` and name the button with `aria-label`, which names its menu too.

<Example example={iconOnly} label="Icon button example" />

### Item snippet

The `item` snippet renders each item's content in place of its label, such as to show a keyboard shortcut beside it. The item's `label` still names it for typeahead.

<Example example={itemSnippet} label="Item snippet example" />

### Right to left

In right-to-left text the chevron sits on the button's left, the menu lines up with the button's right edge, submenus open to the left, and the Left and Right arrows swap.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

`--menu-button-max-block-size` sets how tall the menu grows before it scrolls.

<Example example={themed} label="Theming example" />

## Accessibility

MenuButton follows the [WAI-ARIA menu button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/), and its menu the [menu and menubar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/). The button tells assistive technology it opens a menu and whether the menu is open, and names the menu; each submenu takes its name from the item that opens it. The menu is at least as wide as the button, flips to fit in the viewport, and closes when focus leaves it.

| Key                      | Action                                                                          |
| ------------------------ | ------------------------------------------------------------------------------- |
| Enter, Space, Down Arrow | On the button, opens the menu at its first item.                                |
| Up Arrow                 | On the button, opens the menu at its last item.                                 |
| Down Arrow, Up Arrow     | In the menu, moves to the next or previous item, wrapping.                      |
| Home, End                | Moves to the first or last item.                                                |
| Enter                    | Opens the focused item's submenu, or picks the item, closing every menu.        |
| Space                    | As Enter, except that a checkbox or radio item changes and its menu stays open. |
| Right Arrow              | Opens the focused item's submenu at its first item.                             |
| Left Arrow               | Closes a submenu, returning to the item that opened it.                         |
| Escape                   | Closes a submenu, or the menu, returning focus to the button.                   |
| Tab, Shift+Tab           | Closes the menu and moves on from the button.                                   |
| A character              | Moves to the next item whose label starts with it.                              |

In right-to-left text, Left Arrow and Right Arrow swap.

## Theming

The button is drawn like [Button](../button/+page.md), and the menu like other popups, with `--ui-color-bg`, `--ui-shadow-popover` and `--ui-color-border`. The focused item is tinted with `--ui-color-accent`, which also draws the button's focus ring. MenuButton reads these tokens:

<UsedTokens module="menu-button" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does. `--menu-button-max-block-size` sets how tall its menu grows, as [the example](#theming-a-subtree) shows.

## API

<Api module="menu-button" />
