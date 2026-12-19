---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as trailing from './examples/Trailing.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# NavList

A vertical list of links for a sidebar, in sections under optional headings, with the current page marked.

<Example example={basic} label="Basic example" />

## Import

```js
import { NavList } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Sections

`sections` lists the links in groups, in order, each with its `links` and an optional `heading`. A heading shows above its links and names their list, so a screen reader announces it on entering the list. A section with no heading, such as the first one in the [hero example](#navlist), is a list with no name.

NavList isn't a landmark itself, so put it inside one that names the navigation, such as a [Sidebar](../sidebar/+page.md) with an `aria-label`, or your own `nav`. Other attributes, such as `class`, go to the element around the lists.

### Current page

`current` takes the `href` of the page being shown, as the hero example does. The link to it is marked with `aria-current="page"` and shown on an accent tint, in a heavier weight. It must match that link's `href` exactly, so pass it in the same form as the links' hrefs, such as SvelteKit's `page.url.pathname`. The list doesn't move the mark itself when a link is followed: only your router knows whether the navigation happened, so update `current` as the page changes.

### Trailing content

The `trailing` snippet renders content at the end of each link, such as a count of the items behind it, in the muted text color. It gets the link, with any other fields you gave it, such as `count` here. The content is part of the link's name, so a screen reader reads "All issues 29".

<Example example={trailing} label="Trailing content example" />

### Right to left

In right-to-left text each link's trailing content sits at its left end.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

The WAI-ARIA APG has no pattern for a list of links; the closest is the [breadcrumb pattern](https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/), a list of links marking the current page, though NavList's links aren't a trail. Each section is a [list](https://www.w3.org/TR/wai-aria-1.2/#list) of links, named by its heading with `aria-labelledby`. NavList isn't a landmark itself: put it in a [navigation landmark](https://www.w3.org/WAI/ARIA/apg/patterns/landmarks/examples/navigation.html), such as Sidebar. The link to the current page carries `aria-current="page"`. In forced colors mode the current page shows as a selected item, as well as in its heavier weight.

| Key   | Action                        |
| ----- | ----------------------------- |
| Tab   | Moves focus to the next link. |
| Enter | Follows the focused link.     |

## Theming

Links are tinted with `--ui-color-accent` on hover, more strongly for the current page, which also takes `--ui-font-weight-heading`, and draw their focus ring in it. Headings and trailing content take `--ui-color-fg-muted`. NavList reads these tokens:

<UsedTokens module="nav-list" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="nav-list" />
