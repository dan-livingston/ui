---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as message from './examples/Message.svelte?example';
	import * as content from './examples/Content.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Alert

An important message that screen readers announce as soon as it appears, without moving focus.

<Example example={basic} label="Basic example" />

## Import

```js
import { Alert } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Showing a message

Screen readers announce an alert's message when it appears or changes, but not one already on the page when it loads. So show an alert in response to something, such as a failed save, rather than as part of the page. Use it only for what the user needs to know at once: an announcement interrupts whatever the screen reader was saying.

Keep the alert on the page and change its message, as this example does. Screen readers announce a change to an alert that's already on the page more reliably than a new one. While its message is empty, the alert takes no room. Rendering the alert only when there's a message works too, as the next example does.

<Example example={message} label="Message example" />

An alert stays until you take it away. Don't remove it on a timer: someone who reads slowly, or who looked away, would miss it.

### Content

The message can hold any markup, such as emphasis or a link. Screen readers read it all out, so keep it short.

<Example example={content} label="Content example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

Alert follows the [WAI-ARIA alert pattern](https://www.w3.org/WAI/ARIA/apg/patterns/alert/). It has the `alert` role, which makes it an assertive live region: screen readers announce its message as soon as it appears or changes. It doesn't take focus, so the user carries on where they were. For a message the user must answer before going on, use an [AlertDialog](../alert-dialog/+page.md) instead.

| Key | Action                                                                  |
| --- | ----------------------------------------------------------------------- |
| Tab | Passes over the alert itself, stopping only at links or controls in it. |

## Theming

The alert is drawn with a border in `--ui-color-accent`, over a background tinted with it. Alert reads these tokens:

<UsedTokens module="alert" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="alert" />
