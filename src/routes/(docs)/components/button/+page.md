---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as variants from './examples/Variants.svelte?example';
	import * as toggle from './examples/Toggle.svelte?example';
	import * as icon from './examples/Icon.svelte?example';
	import * as disabled from './examples/Disabled.svelte?example';
	import * as submit from './examples/Submit.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Button

A button that runs an action, or a toggle button that turns something on and off.

<Example example={basic} label="Basic example" />

## Import

```js
import { Button } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Variants

Set `variant` to `primary` for the main action on a screen, such as saving a form, and to `danger` for one that destroys something, such as deleting. A primary button fills with `--ui-color-accent` and a danger button with `--ui-color-danger`, both with `--ui-color-bg` text, and hovering shades the fill toward `--ui-color-fg`. In forced colors mode, where fills are replaced, both draw a doubled border. The `default` variant suits every other action.

Give a screen one primary button at most, and keep a toggle button on `default`: its pressed state already fills it with the accent.

<Example example={variants} label="Variants example" />

### Toggle button

Bind `pressed` to make a toggle button. It flips on every press, is announced as pressed or not, and calls `onpressedchange`. Keep its content the same in both states: the pressed state is what changes.

<Example example={toggle} label="Toggle button example" />

### Content

The content snippet gives the button its accessible name. An icon beside text is decoration, so hide it with `aria-hidden`. A button with only an icon needs an `aria-label`, and a [Tooltip](../tooltip/+page.md) to show it.

<Example example={icon} label="Icon example" />

### Disabled

<Example example={disabled} label="Disabled example" />

### Submitting a form

A button's `type` is `button`, so it doesn't submit the form it's in unless you ask it to with `type="submit"`.

<Example example={submit} label="Submit example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

Button is a native `<button>`, following the [WAI-ARIA button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/). A toggle button exposes its state through `aria-pressed`. A disabled button uses the `disabled` attribute, so it leaves the tab order.

| Key   | Action                                          |
| ----- | ----------------------------------------------- |
| Enter | Activates the button, or flips a toggle button. |
| Space | Activates the button, or flips a toggle button. |

## Theming

The pressed state and the primary variant fill the button with `--ui-color-accent`, and the danger variant with `--ui-color-danger`. Button reads these tokens:

<UsedTokens module="button" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="button" />
