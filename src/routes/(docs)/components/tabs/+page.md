---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as vertical from './examples/Vertical.svelte?example';
	import * as manual from './examples/Manual.svelte?example';
	import * as tabSnippet from './examples/TabSnippet.svelte?example';
	import * as disabled from './examples/Disabled.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Tabs

A set of panels shown one at a time, picked from a list of tabs.

<Example example={basic} label="Basic example" />

## Import

```js
import { Tabs } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Vertical

`orientation="vertical"` stacks the tabs beside the panel, and the Up and Down arrows move between them.

<Example example={vertical} label="Vertical example" />

### Manual activation

By default, moving focus to a tab shows its panel. With `activation="manual"` the arrow keys only move focus, and Enter or Space shows the panel, for panels that are slow to show.

<Example example={manual} label="Manual activation example" />

### Tab snippet

The `tab` snippet renders each tab's content in place of its label.

<Example example={tabSnippet} label="Tab snippet example" />

### Disabled tabs

A disabled tab can't be selected, and the arrow keys skip it.

<Example example={disabled} label="Disabled tab example" />

### Right to left

In right-to-left text the tabs run from the right, and the Left arrow moves to the next tab.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

Tabs follows the [WAI-ARIA tabs pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/). Name the tablist with `label`, or with `aria-labelledby` when a visible heading names it. Only the selected tab is in the tab order, and each panel is focusable, so keyboard users reach a panel with nothing focusable inside.

| Key          | Action                                                                             |
| ------------ | ---------------------------------------------------------------------------------- |
| Tab          | Moves focus into the tablist, to the selected tab, then to its panel.              |
| Right Arrow  | Moves to the next tab, wrapping at the end. In a vertical tablist, Down Arrow.     |
| Left Arrow   | Moves to the previous tab, wrapping at the start. In a vertical tablist, Up Arrow. |
| Home         | Moves to the first tab.                                                            |
| End          | Moves to the last tab.                                                             |
| Enter, Space | With manual activation, shows the focused tab's panel.                             |

## Theming

The selected tab is underlined with `--ui-color-accent`. Tabs reads these tokens:

<UsedTokens module="tabs" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="tabs" />
