<script lang="ts">
	import { Feed, type FeedArticleIds, type FeedItem } from '@dan-livingston/ui';

	interface Post extends FeedItem {
		title: string;
		body: string;
	}

	const total = 12;

	const page = (first: number): Post[] =>
		Array.from({ length: 3 }, (_, index) => ({
			value: `day-${first + index}`,
			title: `Day ${first + index}`,
			body: `Notes from day ${first + index} of the walk.`
		}));

	let posts = $state(page(1));
	let busy = $state(false);

	function loadMore() {
		busy = true;
		// Stands in for a request to the server.
		setTimeout(() => {
			posts = [...posts, ...page(posts.length + 1)];
			busy = false;
		}, 500);
	}
</script>

<div class="scroller">
	<Feed label="Walk diary" items={posts} {total} {busy} onloadmore={loadMore}>
		{#snippet article(post: Post, ids: FeedArticleIds)}
			<h3 id={ids.label}>{post.title}</h3>
			<p id={ids.description}>{post.body}</p>
		{/snippet}
	</Feed>
</div>

<style>
	.scroller {
		max-block-size: 16rem;
		overflow: auto;
	}
</style>
