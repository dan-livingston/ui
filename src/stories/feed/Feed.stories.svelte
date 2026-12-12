<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { Feed, type FeedArticleIds, type FeedItem } from '#lib';
	import preview from '../../../.storybook/preview';

	interface Post extends FeedItem {
		author: string;
		title: string;
		body: string;
	}

	const headlines = [
		['Rivers', 'The river rose overnight', 'Water reached the second step of the boathouse.'],
		['Garden', 'First tomatoes of the year', 'Three ripened at once on the south wall.'],
		['Kitchen', 'A better loaf', 'A longer rise gave the crumb an even, open texture.']
	];

	const posts: Post[] = headlines.map(([author, title, body], index) => ({
		value: `post-${index + 1}`,
		author,
		title,
		body
	}));

	const manyPosts: Post[] = Array.from({ length: 30 }, (_, index) => ({
		value: `post-${index + 1}`,
		author: 'Archive',
		title: `Entry ${index + 1}: notes on a long and winding walk along the old canal path`,
		body: 'The towpath narrows past the lock, where the hedges close in on both sides.'
	}));

	async function focusArticle({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getAllByRole('article')[0]).toHaveFocus();
	}

	const { Story } = preview.meta({
		title: 'Components/Feed',
		component: Feed,
		tags: ['autodocs'],
		args: {
			label: 'Latest posts',
			items: posts,
			article: post,
			onloadmore: fn()
		},
		argTypes: {
			items: { control: false },
			article: { control: false },
			onloadmore: { control: false },
			ref: { control: false },
			class: { control: false }
		}
	});
</script>

<!-- The stories' meta sees Feed's items as plain FeedItems, so the snippet takes one and casts. -->
{#snippet post(item: FeedItem, ids: FeedArticleIds)}
	{@const { value, author, title, body } = item as Post}
	<h2 id={ids.label} class="title">{title}</h2>
	<p class="author">{author}</p>
	<p id={ids.description}>{body}</p>
	<a href="#{value}">Comments</a>
{/snippet}

<Story name="Default" />

<Story name="Focused" play={focusArticle} />

<Story name="Many articles" args={{ items: manyPosts, style: 'max-inline-size: 24rem' }} />

<Story name="Themed" play={focusArticle}>
	{#snippet template(args)}
		<div class="brand">
			<Feed {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" play={focusArticle}>
	{#snippet template(args)}
		<div class="forced-dark">
			<Feed {...args} />
		</div>
	{/snippet}
</Story>

<style>
	.title {
		margin: 0;
		font-size: var(--ui-font-size-heading);
	}

	.author {
		margin-block: 0;
		color: var(--ui-color-fg-muted);
	}
</style>
