---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as title from './examples/Title.svelte?example';
	import * as highlighted from './examples/Highlighted.svelte?example';
	import * as noCopy from './examples/NoCopy.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# CodeBlock

A block of code with a button that copies it, such as an install command or a file's source.

<Example example={basic} label="Basic example" />

## Import

```js
import { CodeBlock } from '{name}'; // [!eval ="{name}"]
```

## Usage

CodeBlock shows `code` as plain text, keeping its line breaks and indentation. Long lines wrap rather than scroll, since a reader can scroll only a region that takes focus.

### Copy button

`copyLabel` names the copy button and shows as its tooltip; with no `copyLabel` there's no button. Once the code is copied, the block shows and announces `copiedMessage` beside the button for two seconds, or `copyFailedMessage` if the browser refuses, as it does outside a secure context. Copying needs JavaScript, so the button is hidden until it loads.

Where a page shows several blocks, name each button after its code, as "Copy code of theme.css" does in the next example, so a screen reader user can tell them apart.

### Title

`title` shows above the code, such as its file name.

<Example example={title} label="Title example" />

### Highlighted code

CodeBlock doesn't highlight code itself. To show highlighted code, render it as `children`: a `<pre>` holding the same text as `code`, which the block frames and sets as it does its own. The button still copies `code`, so it copies the text without the markup. A highlighter that writes HTML, such as one run at build time, can fill `children` with `{@html}`, provided it escapes the code.

<Example example={highlighted} label="Highlighted example" />

### Without a copy button

Leave out `copyLabel` for code a reader shouldn't paste as it is, such as a command shown with its output.

<Example example={noCopy} label="Without copy button example" />

### Right to left

Code reads left to right in every script, so on a right-to-left page the code and its copy button keep that direction. The title, and the message shown after copying, follow the page.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

The WAI-ARIA APG has no pattern for a block of code. CodeBlock renders a `<pre>` holding a `<code>`, as the [HTML spec](https://html.spec.whatwg.org/multipage/grouping-content.html#the-pre-element) shows computer code, so screen readers read it as text. The copy button follows the [button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/): it's icon-only, so `copyLabel` gives it its name, and a [Tooltip](../tooltip/+page.md) shows the same text. Its outcome is announced through a [`status` region](https://www.w3.org/TR/wai-aria-1.2/#status), which is in the page from the start, since a live region is read only when it changes.

| Key           | Action                          |
| ------------- | ------------------------------- |
| Tab           | Moves focus to the copy button. |
| Enter / Space | Copies the code.                |

## Theming

The code sits on `--ui-color-fg` mixed 3% into `--ui-color-bg`, framed in `--ui-color-border` with `--ui-radius-md` corners, in the text color `--ui-color-fg`. CodeBlock reads these tokens:

<UsedTokens module="code-block" />

Override them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does. To color highlighted code, style the markup you render as `children`.

## API

<Api module="code-block" />
