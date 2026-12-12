<script lang="ts">
	import { Feed, type FeedArticleIds, type FeedItem } from '@dan-livingston/ui';

	interface Post extends FeedItem {
		title: string;
		body: string;
	}

	const posts: Post[] = [
		{ value: 'river', title: 'The river rose overnight', body: 'It reached the boathouse.' },
		{ value: 'garden', title: 'First tomatoes', body: 'Three ripened on the south wall.' }
	];
</script>

<div class="brand">
	<Feed label="Latest posts" items={posts} total={posts.length}>
		{#snippet article(post: Post, ids: FeedArticleIds)}
			<h3 id={ids.label}>{post.title}</h3>
			<p id={ids.description}>{post.body}</p>
		{/snippet}
	</Feed>
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-color-border: light-dark(oklch(55% 0.06 165), oklch(60% 0.06 165));
		--ui-radius-md: 12px;
	}
</style>
