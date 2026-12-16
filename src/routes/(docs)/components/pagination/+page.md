---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as links from './examples/Links.svelte?example';
	import * as range from './examples/Range.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Pagination

Controls to move between the pages of a long list, such as search results.

<Example example={basic} label="Basic example" />

## Import

```js
import { Pagination } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Pages

`count` is the number of pages, and `page` the current one, from 1 and defaulting to 1. Clicking a page, or the previous or next button, changes `page`: bind it, or follow `onchange`, which fires only when the page changes. A page out of range shows as the nearest one.

`label` names the navigation landmark, such as "Pagination", so screen reader users can tell it apart from the page's other navigation. It isn't shown. To name it with a heading on the page instead, point `aria-labelledby` at the heading. `previousLabel` and `nextLabel` are the text of the previous and next buttons.

### Page labels

A page's number alone names its button. `pageLabel` names it in full for assistive technology, such as "Page 3", as the example above does. It gets the number as shown, so keep the number in the name: speech input users say what they see.

### Links

`href` gives each page a URL, and makes every page a link, which works before JavaScript loads. Read `page` from the URL, as in SvelteKit's `page.url.searchParams`: following a link leaves `page` to the URL, and never calls `onchange`. The previous and next links carry `rel="prev"` and `rel="next"`, and at either end the one that can't go further is a disabled link with no URL.

<Example example={links} label="Links example" />

### Pages shown

Pagination always shows the first and last page, the current page and one page either side of it, with an ellipsis for each run of pages left out. An ellipsis never stands for a single page: that page is shown instead, so the number of controls stays the same on every page and the next button never moves under the pointer. `siblingCount` sets how many pages show either side of the current one, and `boundaryCount` how many show at each end.

<Example example={range} label="Pages shown example" />

### Right to left

The pages run from right to left, the buttons swap sides and their arrows turn, following the direction of the page or subtree. `locale` writes the page numbers in a language's own digits, and defaults to `en-US`.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

The APG has no pagination pattern, so Pagination is a navigation landmark, as the [WAI-ARIA landmarks pattern](https://www.w3.org/WAI/ARIA/apg/patterns/landmarks/) describes, named by `label`. It holds the previous button, a list of pages and the next button, all plain buttons or links. The current page carries `aria-current="page"`, and the ellipses are hidden from assistive technology.

Each page keeps its button as the pages around it change, so focus stays where it was. At the first or last page, the previous or next button is disabled; if it had focus, focus moves on to the current page rather than dropping to the document.

Focus stays on the control the user pressed, and screen readers don't announce `aria-current` moving to another page, so Pagination doesn't say which page is now shown. Announce it with the results that change: move focus to their heading, or put a summary such as "Page 3 of 10" in a polite live region.

| Key   | Action                                            |
| ----- | ------------------------------------------------- |
| Tab   | Moves focus to the next control.                  |
| Enter | Goes to the focused page.                         |
| Space | Goes to the focused page, when pages are buttons. |

## Theming

The current page is filled with `--ui-color-accent`, and the ellipses take `--ui-color-fg-muted`. Pagination reads these tokens:

<UsedTokens module="pagination" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="pagination" />
