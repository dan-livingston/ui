---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as open from './examples/Open.svelte?example';
	import * as summary from './examples/Summary.svelte?example';
	import * as disabled from './examples/Disabled.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Disclosure

A button that shows and hides a section of content.

<Example example={basic} label="Basic example" />

## Import

```js
import { Disclosure } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Open

The content starts hidden. Set `open` to show it from the start, or bind it to follow the state. `onopenchange` is called each time the button shows or hides the content.

<Example example={open} label="Open example" />

### Summary snippet

The `summary` snippet is the button's content, and gives it its accessible name. An icon beside the text is decoration, so hide it with `aria-hidden`. The content can hold any markup.

<Example example={summary} label="Summary snippet example" />

### Disabled

A disabled disclosure's button can't be activated and leaves the tab order, so its content stays as it is.

<Example example={disabled} label="Disabled example" />

### Right to left

In right-to-left text the summary starts at the right, and the chevron sits at the left.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

Disclosure follows the [WAI-ARIA disclosure pattern](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/). Its button is a native `<button>` that announces whether the content is shown with `aria-expanded` and points to the content with `aria-controls`. Hidden content is left out of the page, so neither the tab order nor assistive technology reaches it. The chevron is decoration, hidden from assistive technology.

| Key   | Action                      |
| ----- | --------------------------- |
| Tab   | Moves focus to the button.  |
| Enter | Shows or hides the content. |
| Space | Shows or hides the content. |

## Theming

The button is tinted with `--ui-color-accent` on hover, and draws its focus ring in it. Disclosure reads these tokens:

<UsedTokens module="disclosure" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="disclosure" />
