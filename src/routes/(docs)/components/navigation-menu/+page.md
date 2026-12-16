---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as item from './examples/Item.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# NavigationMenu

A site's navigation: links, and buttons that each show a list of links.

<Example example={basic} label="Basic example" />

## Import

```js
import { NavigationMenu } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Items

`items` lists the top level in order. An item with an `href` is a link. An item with `links` in place of an `href` is a section: a button, named by its `label`, that shows and hides a list of those links below it. One section's list shows at a time, and it closes when focus leaves the navigation or a link in it is followed, so it suits an app that changes pages without reloading.

`label` names the navigation landmark, such as "Main", so screen reader users can tell it apart from the page's other navigation. It isn't shown. To name it with a heading on the page instead, point `aria-labelledby` at the heading.

### Current page

`current` takes the `href` of the page being shown, as the [hero example](#navigationmenu) does. The link to it is marked with `aria-current="page"` and drawn underlined in the accent color. It must match that link's `href` exactly, so pass it in the same form as the items' hrefs, such as SvelteKit's `page.url.pathname`. The menu doesn't move the mark itself when a link is followed: only your router knows whether the navigation happened, so update `current` as the page changes.

### Item content

The `item` snippet renders the content of every link and section button in place of its label, such as to add an icon. It gets the item, a section or a link; a link has an `href`. Keep the label as text, or the link or button loses its name.

<Example example={item} label="Item content example" />

### Right to left

In right-to-left text the top level starts at the right, each section's chevron sits at its button's left, and Left Arrow moves forward.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

NavigationMenu follows the [WAI-ARIA disclosure pattern](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/), as the APG's [disclosure navigation menu example](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/) applies it. The APG advises against the menu role for a site's navigation, whose items are links: it's a `nav` landmark named by `label`, holding a list of links and native buttons. Each button announces whether its list is shown with `aria-expanded` and points to it with `aria-controls`. A closed list is left out of the page, so neither the tab order nor assistive technology reaches it. The link to the current page carries `aria-current="page"`.

| Key                     | Action                                                                                                                                    |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Tab                     | Moves focus to the next link or button, through an open list's links.                                                                     |
| Enter                   | On a button, shows or hides its list. On a link, follows it.                                                                              |
| Space                   | On a button, shows or hides its list.                                                                                                     |
| Escape                  | Closes the open list and moves focus to its button.                                                                                       |
| Down Arrow, Right Arrow | On the top level, moves focus to the next item, or, on a button whose list is open, to its first link. In a list, moves to the next link. |
| Up Arrow, Left Arrow    | On the top level, moves focus to the previous item. In a list, moves to the previous link.                                                |
| Home                    | Moves focus to the first item of the top level, or of the list.                                                                           |
| End                     | Moves focus to the last item of the top level, or of the list.                                                                            |

The arrows stop at either end. In right-to-left text, Left Arrow moves forward and Right Arrow back.

## Theming

Links and buttons are tinted with `--ui-color-accent` on hover, draw their focus ring in it, and mark the current page with it. An open list sits on the same surface as other popups, with `--ui-color-border` and `--ui-shadow-popover`. NavigationMenu reads these tokens:

<UsedTokens module="navigation-menu" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="navigation-menu" />
