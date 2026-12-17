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
	import * as separator from './examples/Separator.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Breadcrumb

A trail of links from the top of a site down to the current page.

<Example example={basic} label="Basic example" />

## Import

```js
import { Breadcrumb } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Items

`items` lists the pages from the top of the site down to the current one, each with a `label` and an `href`. The last item is the current page: it's still a link, marked with `aria-current="page"` and shown as plain text.

`label` names the navigation landmark, such as "Breadcrumb", so screen reader users can tell it apart from the page's other navigation. It isn't shown. To name it with a heading on the page instead, point `aria-labelledby` at the heading.

### Item content

The `item` snippet renders a link's content in place of its label, such as to add an icon. Keep the label as text, or the link loses its name.

<Example example={item} label="Item content example" />

### Separator

A slash sits between links. The `separator` snippet renders another mark in its place. Separators are hidden from assistive technology, which announces the trail as a list. A mark that points along the line, such as an arrow, should point the other way in right-to-left text.

<Example example={separator} label="Separator example" />

### Right to left

In right-to-left text the trail starts at the right.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

Breadcrumb follows the [WAI-ARIA breadcrumb pattern](https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/). It's a `nav` landmark named by `label`, holding an ordered list of links. The link to the current page carries `aria-current="page"`, and the separators between links are hidden from assistive technology.

| Key   | Action                                     |
| ----- | ------------------------------------------ |
| Tab   | Moves focus to the next link in the trail. |
| Enter | Follows the focused link.                  |

## Theming

Links take `--ui-color-accent`, the current page `--ui-color-fg` and the separators `--ui-color-fg-muted`, spaced by `--ui-space-2`. Breadcrumb reads these tokens:

<UsedTokens module="breadcrumb" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="breadcrumb" />
