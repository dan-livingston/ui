---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as value from './examples/Value.svelte?example';
	import * as multiple from './examples/Multiple.svelte?example';
	import * as notCollapsible from './examples/NotCollapsible.svelte?example';
	import * as headerSnippet from './examples/HeaderSnippet.svelte?example';
	import * as disabled from './examples/Disabled.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Accordion

A stack of headers that each show and hide a section of content.

<Example example={basic} label="Basic example" />

This example sets `headingLevel={2}` because it sits right under the page title; see [Accessibility](#accessibility).

## Import

```js
import { Accordion } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Expanded panels

Every panel starts collapsed. `value` lists the values of the expanded items: set it to expand some from the start, or bind it to follow the state. `onchange` is called with the new list each time a header expands or collapses a panel.

<Example example={value} label="Expanded panels example" />

### Multiple

By default, expanding a panel collapses the one that was expanded, and only the first item `value` names is expanded. With `multiple`, any number of panels can be expanded at once, and `value` lists them in item order.

<Example example={multiple} label="Multiple example" />

### Not collapsible

With `collapsible={false}`, the expanded panel stays expanded until another one is, so one is always shown once any has been. Its header is marked `aria-disabled`, which tells assistive technology it can't be collapsed, and stays in the tab order. It applies only without `multiple`.

<Example example={notCollapsible} label="Not collapsible example" />

### Header snippet

The `header` snippet renders each header's content in place of its label, and gives the header its accessible name. An icon beside the text is decoration, so hide it with `aria-hidden`.

<Example example={headerSnippet} label="Header snippet example" />

### Disabled items

A disabled item's header can't be activated, leaves the tab order, and the arrow keys skip it, so its panel stays as it is.

<Example example={disabled} label="Disabled item example" />

### Right to left

In right-to-left text each header's label starts at the right, and the chevron sits at the left.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

Accordion follows the [WAI-ARIA accordion pattern](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/). Each header is a native `<button>` inside a heading, which announces whether its panel is shown with `aria-expanded` and points to it with `aria-controls`. Headings are `<h3>` by default; set `headingLevel` so they fit the page's outline, one level below the heading the accordion sits under. Each panel is a region named by its header. Where many panels can be expanded at once, as in a long FAQ with `multiple`, set `regions={false}` so the panels don't crowd the page's landmarks; headers still point to them with `aria-controls`. Collapsed panels are left out of the page, so neither the tab order nor assistive technology reaches them. The chevron is decoration, hidden from assistive technology.

| Key        | Action                                                               |
| ---------- | -------------------------------------------------------------------- |
| Tab        | Moves focus to the next header, or into an expanded panel's content. |
| Enter      | Expands the focused header's panel, or collapses it.                 |
| Space      | Expands the focused header's panel, or collapses it.                 |
| Down Arrow | Moves focus to the next header, wrapping at the end.                 |
| Up Arrow   | Moves focus to the previous header, wrapping at the start.           |
| Home       | Moves focus to the first header.                                     |
| End        | Moves focus to the last header.                                      |

## Theming

Items are divided by lines in `--ui-color-border`. Headers are tinted with `--ui-color-accent` on hover, and draw their focus ring in it. Accordion reads these tokens:

<UsedTokens module="accordion" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="accordion" />
