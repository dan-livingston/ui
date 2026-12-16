<script lang="ts">
	import { WindowSplitter } from '@dan-livingston/ui';
</script>

<WindowSplitter
	label="Folders"
	aria-labelledby="folders-heading"
	value={35}
	style="block-size: 12rem; border: var(--ui-border-width) solid var(--ui-color-border)"
>
	{#snippet primary()}
		<div class="pane">
			<h3 id="folders-heading">Folders</h3>
			<ul>
				<li><a href="https://example.com/mail/inbox">Inbox</a></li>
				<li><a href="https://example.com/mail/drafts">Drafts</a></li>
			</ul>
		</div>
	{/snippet}
	{#snippet secondary()}
		<p class="pane">Lunch on Friday? The new place by the river opens at noon.</p>
	{/snippet}
</WindowSplitter>

<style>
	.pane {
		margin: 0;
		padding: var(--ui-space-3);
	}

	h3 {
		margin: 0;
	}
</style>
