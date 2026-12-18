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
	import * as toaster from './examples/Toaster.svelte?example';
	import * as variants from './examples/Variants.svelte?example';
</script>

# Toast

Brief messages that appear in a corner of the viewport, are announced politely, and go away on their own.

<Example example={basic} label="Basic example" />

## Import

```js
import { Toast, createToaster } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Showing a toast

Render one Toast for your app, give it a `label` that names the region holding the toasts, and bind its `toasts` to a toaster's: `createToaster()` makes one, and its `show(message)` shows a toast and returns the toast's id. Where a page has more than one Toast, as this one does for its examples, give each its own label, so screen reader users can tell the regions apart. The newest toast sits nearest the bottom corner. The region floats in the top layer, above the rest of the page however it's stacked, though a dialog opened later covers it.

Use a toast for news the user can safely miss, such as a confirmation. For something they must notice, use an [Alert](../alert/+page.md) in the page instead, and for something they must answer, an [AlertDialog](../alert-dialog/+page.md).

### Variants

A toast's `variant` sets its tone: `neutral`, the default, `success`, `warning` or `danger`. Each tone but `neutral` gives the toast a colored edge at its start and an icon, so color isn't the only cue. The toaster's `success()`, `warning()` and `danger()` show a toast in their tone, taking the same options as `show()` but `variant`.

Screen readers don't announce the tone, and every tone is announced politely, so a toast never interrupts: let the message's wording carry what it means, as "Upload failed" does. An error the user must notice or act on belongs in an [Alert](../alert/+page.md) or an [AlertDialog](../alert-dialog/+page.md), not a toast.

<Example example={variants} label="Variants example" />

### Toaster

Create your app's toaster in a module of its own and import it wherever a toast is shown, plain `.ts` files included, such as a fetch wrapper or a store. The library keeps no toaster itself: on the server, a module's state is shared by every request, so the app decides where its toaster lives.

```ts title="toaster.ts"
import { createToaster } from '{name}'; // [!eval ="{name}"]

export const toaster = createToaster();
```

```ts title="drafts.ts"
import { toaster } from './toaster.ts';

export async function saveDraft(): Promise<void> {
	const id = toaster.show('Saving draft…', { duration: Infinity });
	// Stands in for a request to the server.
	await new Promise((resolve) => setTimeout(resolve, 1000));
	toaster.success('Draft saved.', { id });
}
```

Toasts get ids `ui-toast-1`, `ui-toast-2` and on, counted per toaster. Pass your own `id` to replace the toast shown under it, as `saveDraft` does: the toast keeps its place, screen readers announce its new message, and its time starts again, by its new `duration`, unless its message, variant and duration are all unchanged. Your own ids mustn't start with `ui-toast-`. `dismiss(id)` and `clear()` remove toasts without calling `ondismiss`.

<Example example={toaster} label="Toaster example" />

### Binding toasts yourself

A toaster is a convenience over the `toasts` array, which you can bind to your own state instead, as the examples below do. Push a toast onto it to show it: an `id`, unique among the toasts shown, a `message`, and optionally a `variant` and a `duration`. A toast whose id shows another message, variant or duration is timed again from the start; rebuilding the array with equal items leaves every toast's time running.

### Timing

A toast dismisses itself after `duration` milliseconds, 5 seconds unless you set it. A toast's own `duration` takes the place of Toast's, and `Infinity` keeps it until it's dismissed: give that to a toast that reports a failure, or holds an action that matters. A toast's tone doesn't change its time, so a `danger` toast goes after `duration` too unless you give it `Infinity`.

The time runs only while the pointer and focus are outside the region and the page is visible, so a user who reads slowly, or reaches the toasts by keyboard, has the time they need.

<Example example={duration} label="Timing example" />

### Dismissing

Every toast has a dismiss button, named by `dismissLabel`, so a pointer or a finger can always dismiss it, even one with no time limit. Escape dismisses the toast that holds focus, or the newest one while the list itself holds focus, as it does after F8.

Toast removes a dismissed toast from `toasts`, then calls `ondismiss` with it, however it went: its button, Escape, running out of time, or `dismiss` from the `toast` snippet. A toast you remove from `toasts` yourself isn't reported.

<Example example={dismissed} label="Dismissing example" />

### Content

The `toast` snippet renders a toast's content in place of its message. It gets the toast, and a `dismiss` function that dismisses it, for an action such as Undo. It replaces only the message: a toned toast keeps its edge and icon, and the snippet can read the tone from the toast's `variant`. Screen readers read all of the content when the toast appears, so keep it short. A toaster shows only text, so bind `toasts` yourself for content like this.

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

Each toast is drawn on `--ui-color-bg` with a border in `--ui-color-border` and the popover shadow. A toned toast draws its edge and icon in `--ui-color-success`, `--ui-color-warning` or `--ui-color-danger`. The dismiss button is tinted with `--ui-color-accent` on hover, and draws its focus ring in it. Toast reads these tokens:

<UsedTokens module="toast" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does. To place the region elsewhere, such as the top of the viewport, give it a `class` that sets its inset.

## API

<Api module="toast" />
