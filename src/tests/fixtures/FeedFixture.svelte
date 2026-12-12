<!--
	A feed of posts, each a heading that labels it and a paragraph that describes it, with more
	content switched on by flags, so a server render driven from the browser, where props must be
	serializable, can still cover them. `copies` renders several side by side, to check their IDs
	differ.
-->
<script lang="ts">
	import { Feed, type FeedArticleIds, type FeedProps } from '#lib';
	import type { Post } from './posts.js';

	let {
		withLink = false,
		withField = false,
		withButton = false,
		copies = 1,
		...props
	}: Omit<FeedProps<Post>, 'article'> & {
		/** A "Read <title>" link in each post. */
		withLink?: boolean;
		/** A "Reply to <title>" text field in each post. */
		withField?: boolean;
		/** A "Like <title>" button in each post, which handles Page Down itself. */
		withButton?: boolean;
		copies?: number;
	} = $props();

	function likeKeys(event: KeyboardEvent) {
		if (event.key === 'PageDown') event.preventDefault();
	}
</script>

{#snippet article(post: Post, ids: FeedArticleIds)}
	<h2 id={ids.label}>{post.title}</h2>
	<p id={ids.description}>{post.body}</p>
	{#if withLink}
		<a href="#{post.value}">Read {post.title}</a>
	{/if}
	{#if withField}
		<input aria-label="Reply to {post.title}" />
	{/if}
	{#if withButton}
		<button type="button" onkeydown={likeKeys}>Like {post.title}</button>
	{/if}
{/snippet}

{#each { length: copies }, copy (copy)}
	<Feed {...props} {article} />
{/each}
