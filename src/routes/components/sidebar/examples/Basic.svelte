<script lang="ts">
	import { Sidebar } from '@dan-livingston/ui';
</script>

<Sidebar aria-label="Mail">
	{#snippet toggle()}
		Menu
	{/snippet}
	<ul class="links">
		<li><a href="https://example.com/inbox" aria-current="page">Inbox</a></li>
		<li><a href="https://example.com/drafts">Drafts</a></li>
		<li><a href="https://example.com/sent">Sent</a></li>
	</ul>
</Sidebar>

<style>
	.links {
		display: grid;
		gap: var(--ui-space-1);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	[aria-current='page'] {
		font-weight: 600;
	}
</style>
