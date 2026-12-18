---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as columns from './examples/Columns.svelte?example';
	import * as spanning from './examples/Spanning.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# FieldGroup

Lays out a group of form fields, stacked or in columns, with a row of actions after them.

<Example example={basic} label="Basic example" />

## Import

```js
import { FieldGroup } from '{name}'; // [!eval ="{name}"]
```

## Usage

Put the fields in FieldGroup, and FieldGroup in a `<form>`. FieldGroup fills the width of its container, in a flex row too. Each field fills the width it's given, so FieldGroup sets their widths: it stacks them, each as wide as the group, a gap apart, unless `layout` lays them in columns. Use one FieldGroup for each set of fields a form divides into.

### Columns

`layout="columns"` sets the fields side by side, in as many columns as fit, each at least `--ui-field-min-inline-size` wide, wrapping onto more rows as the space narrows. Every column has the same width, so a short last row lines up with the rows above it. Where the group is narrower than one column, the fields shrink to fit it.

<Example example={columns} label="Columns example" />

### Spanning a row

Each field is a cell of FieldGroup's grid, so `style="grid-column: 1 / -1"` on a field spans it across the whole row, as a title or a description often does. Use a class instead where you'd rather keep styles out of the markup.

<Example example={spanning} label="Spanning example" />

### Legend

`legend` names the group, as the example at the top shows: FieldGroup becomes a `<fieldset>`, which a screen reader announces by its legend as focus enters the group, such as "Contact, group". Without one, FieldGroup is a `<div>` with no role, which lays out the fields and says nothing of them.

### Actions

The `actions` snippet sets its buttons in a row after the fields, at the end of the line, as the example at the top shows with Cancel and Send. The row spans every column and wraps where the buttons don't fit. Put the form's submit button last, so it sits at the end, where the eye finishes reading the form.

### Right to left

In right-to-left text the columns run from the right, and the actions sit at the left end of the line.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

The WAI-ARIA APG has no pattern for a group of fields. With a `legend`, FieldGroup is an HTML [`<fieldset>`](https://html.spec.whatwg.org/multipage/form-elements.html#the-fieldset-element), whose [`group`](https://www.w3.org/TR/wai-aria-1.2/#group) role the legend names, as WCAG's technique [H71](https://www.w3.org/WAI/WCAG22/Techniques/html/H71) describes for related controls. Give it a legend where the fields share a meaning a reader needs, such as a shipping address beside a billing one; leave it out where the form's own heading already says it. The fields keep their own labels, descriptions and errors.

| Key | Action                                                                      |
| --- | --------------------------------------------------------------------------- |
| Tab | Moves through the fields, then the actions, in order; the group takes none. |

## Theming

Fields and rows sit `--ui-space-4` apart and the actions `--ui-space-2` apart. A column is at least `--ui-field-min-inline-size` wide, the width every field keeps where it has room. The legend is in `--ui-color-fg` at `--ui-font-weight-heading`, `--ui-space-3` above the fields. FieldGroup reads these tokens:

<UsedTokens module="field-group" />

Override them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="field-group" />
