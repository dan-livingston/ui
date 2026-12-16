---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as acknowledgement from './examples/Acknowledgement.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# AlertDialog

A modal dialog that interrupts the user with an urgent message and asks them to respond.

<Example example={basic} label="Basic example" />

## Import

```js
import { AlertDialog } from '{name}'; // [!eval ="{name}"]
```

## Usage

Use an alert dialog only for a message the user must answer before going on, such as confirming an action that can't be undone. For anything else, use a [Dialog](../dialog/+page.md).

### Open

Bind `open` to a button of your own that opens the dialog, and set it back to `false` to close it, as an action does once it's done. `onopenchange` is called only when the dialog closes itself: on Escape or from its cancel button. While it's open the rest of the page is inert, and once it closes focus returns to the element that had it, such as the button that opened it.

### Heading and message

The `heading` snippet is the dialog's title, and gives it its accessible name. `description` is the alert message under it: assistive technology reads it with the name as soon as the dialog opens, so say there what's at stake.

### Cancel button

`cancelLabel` names the button that closes the dialog without acting. It's the least destructive choice, so it comes first and takes focus when the dialog opens, and pressing Enter by mistake does no harm.

### Actions

The `actions` snippet holds the buttons after the cancel button, such as the action the dialog confirms. Close the dialog from them once they're done. Leave it out for a message the user only acknowledges, where the cancel button is the one way on:

<Example example={acknowledgement} label="Acknowledgement example" />

### Right to left

In right-to-left text the heading starts at the right, and the buttons line up on the left.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

AlertDialog follows the [WAI-ARIA alert dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/). It's a native `<dialog>` with `role="alertdialog"`, opened as a modal and marked `aria-modal="true"`, named by its heading through `aria-labelledby` and described by its message through `aria-describedby`, so assistive technology announces both when it opens. Everything outside it is inert while it's open, so neither the pointer, the keyboard nor assistive technology reaches the page behind.

When it opens, focus moves to the cancel button. To start somewhere else, mark an element in `actions` with `autofocus`, silencing Svelte's `a11y_autofocus` warning with `<!-- svelte-ignore a11y_autofocus -->`; but keep focus on the cancel button where the action destroys something. When the dialog closes, focus returns to the element that had it before. Where that element is gone, as when an action deletes the row that opened the dialog, or the next step lies elsewhere, move focus yourself. On Escape or the cancel button, do it in `onopenchange`: the dialog has closed by then, so your choice stands. From an action, set `open` to `false`, `await tick()` from `svelte` so the dialog has closed and the page is no longer inert, and then move focus.

| Key         | Action                                                                                            |
| ----------- | ------------------------------------------------------------------------------------------------- |
| Tab         | Moves focus to the next focusable element in the dialog, wrapping from the last to the first.     |
| Shift + Tab | Moves focus to the previous focusable element in the dialog, wrapping from the first to the last. |
| Escape      | Closes the dialog, as its cancel button does.                                                     |

## Theming

`--ui-color-backdrop` dims the page behind the dialog. AlertDialog reads these tokens:

<UsedTokens module="alert-dialog" />

Its cancel button is a [Button](../button/+page.md), which reads its own. Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="alert-dialog" />
