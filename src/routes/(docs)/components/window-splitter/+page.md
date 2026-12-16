---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as horizontal from './examples/Horizontal.svelte?example';
	import * as range from './examples/Range.svelte?example';
	import * as visibleLabel from './examples/VisibleLabel.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# WindowSplitter

Two panes with a splitter between them that you drag, or move with the keyboard, to resize them.

<Example example={basic} label="Basic example" />

## Import

```js
import { WindowSplitter } from '{name}'; // [!eval ="{name}"]
```

## Usage

Render the panes' content with the `primary` and `secondary` snippets. The primary pane is the one the splitter resizes, and comes first: on the inline start side, the left in left-to-right text. Name the splitter with `label`, which should name the primary pane too, as the splitter is announced as that pane's size.

WindowSplitter fills the width it's given. Give it a height with `style` or `class`, both of which go to the root element; a pane whose content doesn't fit scrolls, and takes a place in the tab order so the keyboard can scroll it too.

### Horizontal

Set `orientation` to `"horizontal"` to stack the panes, with the primary pane on top. The orientation is the splitter's own, as ARIA names it: a vertical splitter stands between panes side by side, and a horizontal one lies between panes stacked one above the other.

<Example example={horizontal} label="Horizontal example" />

### Range and step

`value` is the primary pane's share of the space beside the splitter, as a percentage: 50, splitting it equally, unless you set it. Bind `value` to follow it, or pass `onchange`. `min` and `max` set the primary pane's smallest and largest share, 0 and 100 unless you set them, and the arrow keys move the splitter by `step` percentage points, 5 unless you set it. Dragging sets the share to a tenth of a percent.

A value outside the range moves to its nearest end. A bound outside 0 to 100 moves to its nearest end, a bound that isn't a number falls back to its default, a `max` below `min` is raised to meet it, and a `step` that isn't a positive number falls back to 5.

<Example example={range} label="Range and step example" />

### Collapsing

Enter collapses the primary pane to `min`, and Enter again restores the size it had before. A pane that starts collapsed, with no size to restore, opens to an equal split, kept within `min` and `max`. Leave `min` at 0 for a pane that collapses away entirely: with a larger `min`, the collapsed pane stays that size, so its content stays usable. A pane with no space at all, the primary one at 0 or the secondary one at 100, is inert: its content leaves the tab order and the accessibility tree until it opens again.

### Visible label

Where the primary pane has a visible heading, point `aria-labelledby` at it: it names the splitter in place of `label`.

<Example example={visibleLabel} label="Visible label example" />

### Right to left

In right-to-left text the primary pane is on the right. The arrows still move the splitter the way they point, so Left Arrow grows the primary pane and Right Arrow shrinks it. A horizontal splitter has no left or right, so its keys don't change.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

WindowSplitter follows the [WAI-ARIA window splitter pattern](https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/). The splitter is a focusable `separator`, named by `label`, with the primary pane's share in `aria-valuenow`, its range in `aria-valuemin` and `aria-valuemax`, its orientation in `aria-orientation`, and the primary pane in `aria-controls`. It sits in the tab order between the panes' content.

| Key         | Action                                                                                    |
| ----------- | ----------------------------------------------------------------------------------------- |
| Left Arrow  | Moves a vertical splitter left.                                                           |
| Right Arrow | Moves a vertical splitter right.                                                          |
| Up Arrow    | Moves a horizontal splitter up.                                                           |
| Down Arrow  | Moves a horizontal splitter down.                                                         |
| Enter       | Collapses the primary pane to `min`, or, when it's collapsed, restores its previous size. |
| Home        | Gives the primary pane its smallest share, `min`.                                         |
| End         | Gives the primary pane its largest share, `max`.                                          |
| Tab         | Moves on to the secondary pane's content.                                                 |

The pattern's optional F6, which moves between the panes, is left to your app: it cycles through every pane of the window, which only the app knows. WindowSplitter is the pattern's variable splitter; it doesn't offer the fixed splitter, which only toggles between two positions with Enter.

## Theming

The splitter is `--ui-space-2` thick, with a `--ui-border-width` line down its middle in `--ui-color-border`, which turns `--ui-color-accent` under the pointer. WindowSplitter reads these tokens:

<UsedTokens module="window-splitter" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does. WindowSplitter has no border or padding of its own: frame it with `style` or `class`, as the examples do.

## API

<Api module="window-splitter" />
