<!--
	A scrolling list of articles that loads more as the reader reaches the end, moved through with
	Page Down and Page Up, following the WAI-ARIA feed pattern:
	https://www.w3.org/WAI/ARIA/apg/patterns/feed/
-->
<script lang="ts" generics="T extends FeedItem">
	import '../styles/tokens.css';
	import { DEV } from 'esm-env';
	import type { Attachment } from 'svelte/attachments';
	import { composed, type ElementEvent } from '../events/composed.js';
	import { keyHandlingField } from '../focus/focusable.js';
	import { follows, tabStops } from '../focus/tab-stops.js';
	import { childIndexOf } from '../list-navigation/focus-for-key.js';
	import {
		articleIndexForKey,
		setSizeOf,
		wantsMore,
		type FeedItem,
		type FeedProps
	} from './feed.js';

	let {
		items,
		article,
		label,
		total,
		busy = false,
		onloadmore,
		class: className,
		ref = $bindable(),
		onkeydown: consumerOnkeydown,
		...rest
	}: FeedProps<T> = $props();

	const id = $props.id();
	const ids = (index: number) => ({
		label: `${id}-article-${index}-label`,
		description: `${id}-article-${index}-description`
	});

	// Without its label the article has no name, which the snippet can only miss by mistake.
	const labelled =
		(item: T, label: string): Attachment<HTMLElement> =>
		(article) => {
			if (!DEV || article.querySelector(`[id="${CSS.escape(label)}"]`)) return;
			console.warn(
				`Feed: the article for "${item.value}" holds no element with ids.label as its id, so it has no name.`
			);
		};

	const loadsMore: Attachment<HTMLElement> = (last) => {
		if (!onloadmore || !wantsMore(items.length, total, busy)) return;
		const load = onloadmore;
		const seen = new IntersectionObserver((entries) => {
			if (entries.some((entry) => entry.isIntersecting)) load();
		});
		seen.observe(last);
		return () => seen.disconnect();
	};

	/**
	 * The element Tab reaches when it leaves the feed at its end, or Shift+Tab at its start with
	 * `before`.
	 */
	function besideFeed(feed: HTMLElement, before: boolean): HTMLElement | undefined {
		const root = feed.getRootNode() as Document | ShadowRoot;
		const stops = tabStops(root).filter(
			(element) => !feed.contains(element) && !element.contains(feed)
		);
		// Stops with a positive tabindex come first in the tab order, so Tab never reaches one after
		// the feed, while Shift+Tab reaches the last of them once the stops before the feed run out.
		const inOrder = stops.filter((element) => element.tabIndex <= 0);
		if (!before) return inOrder.find((element) => follows(feed, element));
		return (
			inOrder.findLast((element) => !follows(feed, element)) ??
			stops.findLast((element) => element.tabIndex > 0)
		);
	}

	function targetFor(event: ElementEvent<KeyboardEvent, HTMLDivElement>) {
		const feed = event.currentTarget;
		const { key, altKey, ctrlKey, metaKey, shiftKey } = event;
		if (altKey || metaKey || shiftKey) return undefined;
		if (ctrlKey) {
			if (key !== 'End' && key !== 'Home') return undefined;
			return besideFeed(feed, key === 'Home');
		}
		const articles = [...feed.children] as HTMLElement[];
		const from = childIndexOf(feed, event.target);
		const to = articleIndexForKey(articles.length, from, key);
		return to === undefined ? undefined : articles[to];
	}

	function onkeydown(event: ElementEvent<KeyboardEvent, HTMLDivElement>) {
		// A field that uses the key keeps it. A widget, or a nested feed, that handled it has prevented
		// its default, so `composed` doesn't call this at all.
		if ((event.target as Element).matches(keyHandlingField)) return;
		const target = targetFor(event);
		if (!target) return;
		event.preventDefault();
		target.focus();
	}
</script>

<div
	{...rest}
	bind:this={ref}
	class={['feed', className]}
	role="feed"
	aria-label={label}
	aria-busy={busy}
	onkeydown={composed(consumerOnkeydown, onkeydown)}
>
	{#each items as item, index (item.value)}
		{@const articleIds = ids(index)}
		<!-- The feed pattern makes each article focusable, so Page Down and Up can move between them
			and assistive technology can put focus on the article it's reading. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<article
			class="article"
			tabindex="0"
			aria-labelledby={articleIds.label}
			aria-describedby={articleIds.description}
			aria-posinset={index + 1}
			aria-setsize={setSizeOf(total)}
			{@attach labelled(item, articleIds.label)}
			{@attach index === items.length - 1 && loadsMore}
		>
			{@render article(item, articleIds)}
		</article>
	{/each}
</div>

<style>
	:where(.feed) {
		display: grid;
		gap: var(--ui-space-3);
		color: var(--ui-color-fg);
	}

	:where(.article) {
		padding-block: var(--ui-space-3);
		padding-inline: var(--ui-space-4);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: var(--ui-color-bg);

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: var(--ui-focus-ring-width);
		}
	}
</style>
