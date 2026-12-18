---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as inText from './examples/InText.svelte?example';
	import * as spokenName from './examples/SpokenName.svelte?example';
	import * as platform from './examples/Platform.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Kbd

A key or key combination, such as a keyboard shortcut shown beside the action it runs.

<Example example={basic} label="Basic example" />

## Import

```js
import { Kbd } from '{name}'; // [!eval ="{name}"]
```

## Usage

### In running text

Kbd takes the size, font and color of the text around it, so it reads as part of a sentence. A screen reader reads its keys as words, with a space between them.

<Example example={inText} label="Running text example" />

### In a button

To show the shortcut for a button's action, put Kbd after the button's label, as the example at the top does, and give the button `aria-keyshortcuts`, which tells assistive technology the shortcut in a form it can announce. Hide Kbd with `aria-hidden="true"`, so the button's name stays its label: otherwise a screen reader hears the shortcut twice, and a voice user has to say it to click the button.

The button must handle the shortcut itself: `aria-keyshortcuts` and Kbd only announce it.

### Spoken names

A key whose label reads poorly aloud, such as Apple's `⌘`, which some screen readers read as "place of interest sign", takes a `name` for screen readers to read in its place. The label is hidden from them, and the name is hidden from sight.

<Example example={spokenName} label="Spoken name example" />

### Platform spelling

Kbd shows the keys it's given; it doesn't pick a spelling for the platform. Key names are text the user reads, in the app's language (Ctrl is Strg in German), and a server render can't know the platform. Render the spelling most of your users see, then switch once mounted, as this example does with `onMount`. Give `aria-keyshortcuts` every spelling the app handles.

<Example example={platform} label="Platform example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

The WAI-ARIA APG has no pattern for a key, and HTML's [`<kbd>` element](https://html.spec.whatwg.org/multipage/text-level-semantics.html#the-kbd-element) has no ARIA role. The closest ARIA feature is the [`aria-keyshortcuts` property](https://www.w3.org/TR/wai-aria-1.2/#aria-keyshortcuts), which announces a shortcut that Kbd shows. Kbd renders a `<kbd>` for each key inside a `<kbd>` for the combination, as HTML specifies for input made of several keys. Screen readers read its text like any other, so give each key a [spoken name](#spoken-names) where its label is a symbol, and hide Kbd from them [in a button](#in-a-button) that announces the shortcut with `aria-keyshortcuts`.

| Key | Action                                          |
| --- | ----------------------------------------------- |
| Tab | Passes over Kbd, which takes no keyboard input. |

## Theming

Each key is framed in the text color at 40% opacity, `--ui-border-width` wide, with `--ui-radius-sm` corners, so it follows the color of the text or button it sits in. Kbd reads these tokens:

<UsedTokens module="kbd" />

Override them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does. Set `color` on Kbd, or on the text around it, to change both its text and its frames.

## API

<Api module="kbd" />
