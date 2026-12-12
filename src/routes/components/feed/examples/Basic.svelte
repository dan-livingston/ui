<script lang="ts">
	import { Feed, type FeedArticleIds, type FeedItem } from '@dan-livingston/ui';

	interface Post extends FeedItem {
		title: string;
		body: string;
	}

	const posts: Post[] = [
		{ value: 'river', title: 'The river rose overnight', body: 'It reached the boathouse.' },
		{ value: 'garden', title: 'First tomatoes', body: 'Three ripened on the south wall.' },
		{ value: 'kitchen', title: 'A better loaf', body: 'A longer rise opened the crumb.' }
	];
</script>

<Feed label="Latest posts" items={posts} total={posts.length}>
	{#snippet article(post: Post, ids: FeedArticleIds)}
		<h2 id={ids.label}>{post.title}</h2>
		<p id={ids.description}>{post.body}</p>
	{/snippet}
</Feed>
