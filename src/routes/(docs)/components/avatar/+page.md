---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as initials from './examples/Initials.svelte?example';
	import * as customInitials from './examples/CustomInitials.svelte?example';
	import * as decorative from './examples/Decorative.svelte?example';
	import * as sizes from './examples/Sizes.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Avatar

A picture or initials that stand for a person, such as beside a comment or in an account menu.

<Example example={basic} label="Basic example" />

## Import

```js
import { Avatar } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Initials

Without `src`, the avatar shows the initials of `name`: the first letter of its first and last words, or of its only word. It shows them too while the picture loads, and in its place if the picture fails to load, so a broken link never shows a broken image.

<Example example={initials} label="Initials example" />

### Custom initials

Set `initials` where the first and last words don't suit, such as a name with a title, or a language whose letters upper-case differently from English.

<Example example={customInitials} label="Custom initials example" />

### Decorative

Screen readers announce an avatar by its `name`. Where the name is already written beside it, as in a byline, set `decorative` to hide the avatar from assistive technology, so the name isn't read twice.

<Example example={decorative} label="Decorative example" />

### Sizes

An avatar is 2.5rem across. Set `--avatar-size` to resize it: `1lh` makes it one line of the text it sits in, as in a button. Its width and height both follow, so a flex row's stretch can't pull it out of its circle, and it never grows or shrinks with the row. The initials scale with it, but never below 0.75rem, so they stay legible in a small avatar, unless they wouldn't fit at that size. Below about 1.5rem, wide initials such as WW may be clipped at the circle's edge.

<Example example={sizes} label="Sizes example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

The WAI-ARIA APG has no avatar pattern. Avatar has the [`img` role](https://www.w3.org/TR/wai-aria-1.2/#img), named by `name` through `aria-label`, whether it shows the picture or the initials; the picture itself has empty alt text, so nothing is read twice, and a picture that fails to load is never announced by its file name. A `decorative` avatar is hidden with `aria-hidden`, and so is one whose `name` is empty, such as while it loads, since an image with no name is an error to a screen reader. To name it from text on the page instead, point `aria-labelledby` at that text. It shows who someone is rather than doing anything, so it isn't focusable: to make it a link or a button, put it inside one, and name that.

| Key | Action                                                 |
| --- | ------------------------------------------------------ |
| Tab | Passes over the avatar, which takes no keyboard input. |

## Theming

The initials sit in `--ui-color-fg` on a tint of `--ui-color-accent` mixed into `--ui-color-bg`. In forced colors mode, which drops the tint, a `--ui-border-width` outline shows the avatar's shape. Avatar reads these tokens:

<UsedTokens module="avatar" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does. `--avatar-size` sets its size, as [Sizes](#sizes) shows.

## API

<Api module="avatar" />
