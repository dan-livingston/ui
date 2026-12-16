---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as description from './examples/Description.svelte?example';
	import * as closeButton from './examples/CloseButton.svelte?example';
	import * as form from './examples/Form.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Dialog

A modal dialog that keeps the user's attention on its content until they close it.

<Example example={basic} label="Basic example" />

## Import

```js
import { Dialog } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Open

Bind `open` to a button of your own that opens the dialog, and set it back to `false` to close it. `onopenchange` is called only when the dialog closes itself: on Escape, from its close button, or from a form inside it. While it's open the rest of the page is inert, and once it closes focus returns to the element that had it, such as the button that opened it.

The `heading` snippet is the dialog's title, and gives it its accessible name.

### Description

`description` is a line under the heading that assistive technology reads with the dialog's name when it opens. Leave it out for a dialog whose content speaks for itself.

<Example example={description} label="Description example" />

### Close button

Give `closeLabel` to add a close button in the dialog's top corner, named by the label. Without it there's no such button, so give the dialog a way to close in its content, as the other examples do: Escape needs a keyboard.

<Example example={closeButton} label="Close button example" />

### Closing from a form

A `<form method="dialog">` inside the dialog closes it when submitted, after its constraints such as `required` pass. The form's own `onsubmit` runs first, so it can keep what was entered.

<Example example={form} label="Closing from a form example" />

### Right to left

In right-to-left text the heading starts at the right, and the close button sits in the top left corner.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

Dialog follows the [WAI-ARIA dialog (modal) pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/). It's a native `<dialog>` opened as a modal, marked `aria-modal="true"`, named by its heading through `aria-labelledby` and, given a `description`, described by it through `aria-describedby`. Everything outside it is inert while it's open, so neither the pointer, the keyboard nor assistive technology reaches the page behind.

When it opens, focus moves to the first focusable element inside it, or to the element in its content marked `autofocus`. Mark the least destructive action, such as Cancel, or the one a user most likely wants. For long content, mark a static element at the start with `tabindex="-1"` and `autofocus`, so the dialog opens scrolled to the top. Svelte warns about `autofocus` (`a11y_autofocus`), since on a page it moves focus unasked; inside a dialog moving focus is the point, so silence the warning with `<!-- svelte-ignore a11y_autofocus -->`. When the dialog closes, focus returns to the element that had it before. Where that element is gone, or the next step lies elsewhere, move focus in `onopenchange`: the dialog has closed by then, so your choice stands.

| Key         | Action                                                                                            |
| ----------- | ------------------------------------------------------------------------------------------------- |
| Tab         | Moves focus to the next focusable element in the dialog, wrapping from the last to the first.     |
| Shift + Tab | Moves focus to the previous focusable element in the dialog, wrapping from the first to the last. |
| Escape      | Closes the dialog.                                                                                |

## Theming

The close button is tinted with `--ui-color-accent` on hover, and draws its focus ring in it. `--ui-color-backdrop` dims the page behind the dialog. Dialog reads these tokens:

<UsedTokens module="dialog" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="dialog" />
