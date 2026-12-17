---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as valueExample from './examples/Value.svelte?example';
	import * as nodeSnippet from './examples/NodeSnippet.svelte?example';
	import * as disabled from './examples/Disabled.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# TreeView

A hierarchy of nodes, such as folders and files, whose parents expand and collapse.

<Example example={basic} label="Basic example" />

## Import

```js
import { TreeView } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Value and expanded parents

`value` is the selected node's value, and `expanded` lists the values of the parents that are open. A node with `children`, even an empty list, is a parent. Selection follows focus, so the arrow keys select each node they move to, as in a file browser's folder tree. Bind `value` to follow the selection, or pass `onchange`, which gets the new value each time it changes. Bind `expanded` to follow which parents are open.

The children of a collapsed parent aren't rendered. While the selected node is hidden inside one, the nearest parent shown above it takes focus when the tree does.

<Example example={valueExample} label="Value and expanded example" />

### Node snippet

The `node` snippet renders each node's content in place of its label, such as an icon beside it. The snippet's text names the node, so hide decoration with `aria-hidden`.

<Example example={nodeSnippet} label="Node snippet example" />

### Disabled nodes

A disabled node can take focus, so the keyboard still moves through the tree's shape, but it can't be selected, expanded or collapsed.

<Example example={disabled} label="Disabled node example" />

### Right to left

In right-to-left text the tree is indented from the right, and the Left arrow expands a parent.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

TreeView follows the [WAI-ARIA tree view pattern](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/), with one node selected at a time. Name the tree with `label`, or with `aria-labelledby` when a visible heading names it. Only one node is in the tab order: the selected one, or the first node when none is.

| Key         | Action                                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------------------------ |
| Tab         | Moves focus into the tree, to the selected node, and out again.                                              |
| Down Arrow  | Moves to the next shown node, selecting it.                                                                  |
| Up Arrow    | Moves to the previous shown node, selecting it.                                                              |
| Right Arrow | Expands a collapsed parent. On an expanded one, moves to its first child. In right-to-left text, Left Arrow. |
| Left Arrow  | Collapses an expanded parent. Otherwise moves to the node's parent. In right-to-left text, Right Arrow.      |
| Home        | Moves to the first node.                                                                                     |
| End         | Moves to the last shown node.                                                                                |
| Enter       | Expands or collapses a parent.                                                                               |
| Space       | Selects the focused node.                                                                                    |
| \*          | Expands every parent at the focused node's level.                                                            |
| A character | Moves to the next shown node whose label starts with it; typing quickly matches a whole word.                |

## Theming

The selected node is tinted with `--ui-color-accent`. TreeView reads these tokens:

<UsedTokens module="tree-view" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="tree-view" />
