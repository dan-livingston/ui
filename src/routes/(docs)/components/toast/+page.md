---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as duration from './examples/Duration.svelte?example';
	import * as dismissed from './examples/Dismissed.svelte?example';
	import * as content from './examples/Content.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Toast

Brief messages that appear in a corner of the viewport, are announced politely, and go away on their own.

<Example example={basic} label="Basic example" />

## Import

```js
import { Toast } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Showing a toast

Render one Toast for your app, give it a `label` that names the region holding the toasts, and bind `toasts`. Where a page has more than one, as this one does for its examples, give each its own label, so screen reader users can tell the regions apart. Push a toast onto `toasts` to show it: an `id`, unique among the toasts shown, and a `message`. The newest toast sits nearest the bottom corner. The region floats in the top layer, above the rest of the page however it's stacked, though a dialog opened later covers it.

Use a toast for news the user can safely miss, such as a confirmation. For something they must notice, use an [Alert](../alert/+page.md) in the page instead, and for something they must answer, an [AlertDialog](../alert-dialog/+page.md).

### Timing

A toast dismisses itself after `duration` milliseconds, 5 seconds unless you set it. A toast's own `duration` takes the place of Toast's, and `Infinity` keeps it until it's dismissed: give that to a toast that reports a failure, or holds an action that matters.

The time runs only while the pointer and focus are outside the region and the page is visible, so a user who reads slowly, or reaches the toasts by keyboard, has the time they need.

<Example example={duration} label="Timing example" />

### Dismissing

Every toast has a dismiss button, named by `dismissLabel`, so a pointer or a finger can always dismiss it, even one with no time limit. Escape dismisses the toast that holds focus, or the newest one while the list itself holds focus, as it does after F8.

Toast removes a dismissed toast from `toasts`, then calls `ondismiss` with it, however it went: its button, Escape, running out of time, or `dismiss` from the `toast` snippet. A toast you remove from `toasts` yourself isn't reported.

<Example example={dismissed} label="Dismissing example" />

### Content

The `toast` snippet renders a toast's content in place of its message. It gets the toast, and a `dismiss` function that dismisses it, for an action such as Undo. Screen readers read all of the content when the toast appears, so keep it short.

<Example example={content} label="Content example" />

### Right to left

In right-to-left text the region sits in the bottom left corner, and each dismiss button at a toast's left.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

The WAI-ARIA APG has no toast pattern. Toast follows its [alert pattern](https://www.w3.org/WAI/ARIA/apg/patterns/alert/) in announcing messages without moving focus, but politely: screen readers finish what they're saying first, since a toast mustn't interrupt.

The toasts sit in a list inside a region landmark named by `label`, so screen reader users can find them again from the landmarks list. The list is a live region that's on the page from the start, even while empty, because screen readers announce content added to a live region more reliably than a new one. A toast already on the page as it loads isn't announced.

Time limits follow WCAG 2.2.1 (timing adjustable): the time stops while the pointer or focus is in the region, and a toast with an infinite `duration` stays. A screen reader user hears a polite announcement once the reader is free, and may need F8 and Tab to reach the toast, so pausing on focus isn't enough for them: give a toast that holds an action an infinite `duration`, or it doesn't meet 2.2.1.

While a modal dialog is open, such as a [Dialog](../dialog/+page.md) or an [AlertDialog](../alert-dialog/+page.md), everything outside it is inert, the toasts included: a toast shown then is neither announced nor reachable, by pointer or keyboard. Report what happens inside a dialog with an [Alert](../alert/+page.md) in the dialog, and show the toast once it closes.

| Key         | Action                                                                                   |
| ----------- | ---------------------------------------------------------------------------------------- |
| F8          | Moves focus to the toasts, while there are any.                                          |
| Tab         | Moves focus to the next control in the toasts, then on to the page.                      |
| Escape      | Dismisses the toast that holds focus, or the newest one while the list itself has focus. |
| Enter/Space | On a dismiss button, dismisses its toast.                                                |

When the toast holding focus is dismissed, focus moves to the next toast, or the one before it. Once none are left, focus returns to where it was before it entered the toasts.

## Theming

Each toast is drawn on `--ui-color-bg` with a border in `--ui-color-border` and the popover shadow. The dismiss button is tinted with `--ui-color-accent` on hover, and draws its focus ring in it. Toast reads these tokens:

<UsedTokens module="toast" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does. To place the region elsewhere, such as the top of the viewport, give it a `class` that sets its inset.

## API

<Api module="toast" />
