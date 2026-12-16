---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as loadMore from './examples/LoadMore.svelte?example';
	import * as visibleLabel from './examples/VisibleLabel.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Feed

A list of articles that loads more as the reader scrolls, moved through with Page Down and Page Up.

<Example example={basic} label="Basic example" />

## Import

```js
import { Feed } from '{name}'; // [!eval ="{name}"]
```

## Usage

Pass the articles loaded so far as `items`, each with a unique `value`, starting from the feed's first article: each article reports its position counting from it. Render each one's content with the `article` snippet. The snippet gets the item and a pair of IDs: put `ids.label` on what tells the article apart, such as its heading, and `ids.description` on its main content. They name and describe the article to assistive technology, which reads the description when the reader lands on it. An article holding no element with its `ids.label` has no name, and Feed warns about it in development.

### Loading more

`onloadmore` is called when the last article scrolls into view, which also happens when Page Down moves focus to it. Set `busy` while the new articles load, so assistive technology waits for them, and set it back to false once they're in `items`; `onloadmore` isn't called while `busy`. Pass `total` once you know how many articles there are: each article reports it as its set size, and `onloadmore` stops once `items` holds that many. Without it, the set size is unknown, and `onloadmore` is called each time the last article comes into view, so set `total` once the last articles have loaded.

The feed loads in its scrolling container, or in the page when it has none.

<Example example={loadMore} label="Loading more example" />

### Visible label

Name the feed by a heading with `aria-labelledby` in place of `label`. Articles can hold links and other controls: Tab moves through them, and Page Down moves on to the next article from any of them.

<Example example={visibleLabel} label="Visible label example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

Feed follows the [WAI-ARIA feed pattern](https://www.w3.org/WAI/ARIA/apg/patterns/feed/). Name it with `label`, or with `aria-labelledby` when a visible heading names it. Each article is in the tab order, carries its position in the feed, and is named and described by the elements the `article` snippet marks with its IDs.

Readers can't discover these keys on their own, since feeds share no keyboard convention, so tell them about Page Down and Page Up near the feed where your readers rely on the keyboard.

| Key            | Action                                                                   |
| -------------- | ------------------------------------------------------------------------ |
| Page Down      | Moves focus to the next article, from the article or anything inside it. |
| Page Up        | Moves focus to the previous article.                                     |
| Control + End  | Moves focus to the element Tab reaches after the feed.                   |
| Control + Home | Moves focus to the element Shift+Tab reaches before the feed.            |
| Tab            | Moves through the articles and the controls inside them.                 |

A feed can nest in an article, such as the comments on a post. Page Down and Page Up move within the nested feed, and on from its last article to the outer feed's next one. Control+End leaves the nested feed for what Tab reaches after it: the outer feed's next article, or a control in the same article that follows the nested feed.

A text field, select or other control inside an article that uses one of these keys itself keeps it, as does a widget that handles the key and prevents its default action. Page Down on the last article and Page Up on the first leave the key to the browser, which scrolls.

## Theming

Feed draws each article as a bordered surface. It reads these tokens:

<UsedTokens module="feed" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="feed" />
