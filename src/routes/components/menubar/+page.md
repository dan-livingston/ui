---
section: Components
---

<script>
	import { name } from '../../../../package.json';
	import Api from '../../../site/Api.svelte';
	import Example from '../../../site/Example.svelte';
	import UsedTokens from '../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as checked from './examples/Checked.svelte?example';
	import * as submenu from './examples/Submenu.svelte?example';
	import * as disabled from './examples/Disabled.svelte?example';
	import * as itemSnippet from './examples/ItemSnippet.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Menubar

A row of items that open menus of commands, as at the top of a desktop app.

<Example example={basic} label="Basic example" />

## Import

```js
import { Menubar } from '{name}'; // [!eval ="{name}"]
```

## Usage

Each item in `items` either opens a menu, listed in its own `items`, or runs a command itself, as Help does above. Picking an item with no menu calls `onselect` with its value. Values must be unique across the whole menubar.

### Checkbox and radio items

A menu entry with `type: 'checkbox'` turns on and off, and a `type: 'radio-group'` holds items of which one at a time is on. `checked` lists the values of every item that's on, and `oncheckedchange` reports each change. Enter or a click changes an item and closes the menu; Space changes it and keeps the menu open.

<Example example={checked} label="Checkbox and radio items example" />

### Submenus

An entry with its own `items` opens a submenu beside its menu. Submenus nest to any depth.

<Example example={submenu} label="Submenu example" />

### Separators

A `{ type: 'separator' }` entry draws a line between groups of entries, as in the [basic example](#menubar).

### Disabled items

A disabled item does nothing when picked, and a disabled item with a menu doesn't open it. Unlike a disabled button, it stays focusable, so keyboard and screen reader users can still find it with the arrow keys or by typing its first letter, as the APG recommends for menus.

<Example example={disabled} label="Disabled items example" />

### Item snippet

The `item` snippet renders each item's content in place of its label, such as to show a keyboard shortcut beside it. The item's `label` still names it for typeahead.

<Example example={itemSnippet} label="Item snippet example" />

### Right to left

In right-to-left text the menubar runs from the right, submenus open to the left, and the Left and Right arrows swap. Firefox misplaces the menus in a right-to-left part of a left-to-right page, as this one is ([bug 2019601](https://bugzilla.mozilla.org/show_bug.cgi?id=2019601)).

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

`--menubar-max-block-size` sets how tall a menu grows before it scrolls.

<Example example={themed} label="Theming example" />

## Accessibility

Menubar follows the [WAI-ARIA menubar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/). Name the menubar with `label`, or with `aria-labelledby` when a visible heading names it; each menu takes its name from the item that opens it. Only one menubar item is in the tab order: the first, when focus comes in from outside. While a menu is open, pointing at another menubar item opens its menu instead.

| Key                     | Action                                                                                                                    |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Tab, Shift+Tab          | Moves focus into or out of the menubar, closing any open menu.                                                            |
| Right Arrow, Left Arrow | On the menubar, moves to the next or previous item, wrapping, and opens its menu if one was open.                         |
| Down Arrow              | On the menubar, opens the item's menu at its first item. In a menu, moves to the next item, wrapping.                     |
| Up Arrow                | On the menubar, opens the item's menu at its last item. In a menu, moves to the previous item, wrapping.                  |
| Enter                   | Opens the focused item's menu or submenu, or picks the item, closing every menu.                                          |
| Space                   | As Enter, except that a checkbox or radio item changes and its menu stays open.                                           |
| Right Arrow (in a menu) | Opens the focused item's submenu. On an item with no submenu, moves to the next menubar item and opens its menu.          |
| Left Arrow (in a menu)  | Closes a submenu, returning to the item that opened it. In a menubar item's menu, moves to the previous one and opens it. |
| Escape                  | Closes the menu, returning focus to the item that opened it.                                                              |
| Home, End               | Moves to the first or last item of the menubar or menu.                                                                   |
| A character             | Moves to the next item whose label starts with it.                                                                        |

In right-to-left text, Left Arrow and Right Arrow swap.

## Theming

Menus are drawn like other popups, with `--ui-color-bg`, `--ui-shadow-popover` and `--ui-color-border`, and the focused item and the open menu's item are tinted with `--ui-color-accent`. Menubar reads these tokens:

<UsedTokens module="menubar" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does. `--menubar-max-block-size` sets how tall its menus grow, as [the example](#theming-a-subtree) shows.

## API

<Api module="menubar" />
