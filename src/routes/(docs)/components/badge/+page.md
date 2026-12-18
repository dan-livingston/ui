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
	import * as themed from './examples/Themed.svelte?example';
</script>

# Badge

A short status or category label, such as an issue's status or a feature marked beta.

<Example example={basic} label="Basic example" />

## Import

```js
import { Badge } from '{name}'; // [!eval ="{name}"]
```

## Usage

Badge's content is its label, given as children. It's sized in `em`, so it follows the size of the text it sits in: there's no size prop. It isn't interactive; for a label the user can remove or pick, use a [ToggleGroup](../toggle-group/+page.md) or a [Button](../button/+page.md).

### Variants

A badge's `variant` sets its tone: `neutral`, the default, `accent`, `success`, `warning` or `danger`. Each tone but `neutral` tints the badge with its color and frames it in that color; `neutral` has no tint and a plain border. Keep the label meaningful on its own, as "Urgent" is, since the tone is only color.

<Example example={variants} label="Variants example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

The WAI-ARIA APG has no pattern for a static label, and Badge has no role: it renders a `<span>`, which takes the [`generic` role](https://www.w3.org/TR/wai-aria-1.2/#generic), so screen readers read its label as part of the text around it. Its tone is shown only by color, so the label must carry the meaning by itself, as [WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) asks: write "Done" or "Urgent", not a word that needs its color to be understood. In forced colors mode, every variant shows the same border in the system text color.

| Key | Action                                            |
| --- | ------------------------------------------------- |
| Tab | Passes over Badge, which takes no keyboard input. |

## Theming

A toned badge's background is its tone's token mixed 15% into `--ui-color-bg`, framed in the tone, with text in `--ui-color-fg`; a neutral badge is framed in `--ui-color-border`. Badge reads these tokens:

<UsedTokens module="badge" />

Override them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="badge" />
