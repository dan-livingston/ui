<script lang="ts">
	import { Feed, type FeedArticleIds, type FeedItem } from '@dan-livingston/ui';

	interface Post extends FeedItem {
		title: string;
		body: string;
	}

	const posts: Post[] = [
		{ value: 'tide', title: 'Spring tide', body: 'The lowest tide of the year.' },
		{ value: 'wind', title: 'Gale warning', body: 'Boats stay in harbour today.' }
	];
</script>

<h3 id="coast-heading">Coast news</h3>
<Feed aria-labelledby="coast-heading" items={posts} total={posts.length}>
	{#snippet article(post: Post, ids: FeedArticleIds)}
		<h4 id={ids.label}>{post.title}</h4>
		<p id={ids.description}>{post.body}</p>
		<a href="https://example.com/news/{post.value}">Read more</a>
	{/snippet}
</Feed>
