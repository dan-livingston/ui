<script lang="ts">
	import { WindowSplitter } from '@dan-livingston/ui';
</script>

<WindowSplitter
	label="Folders"
	value={30}
	style="block-size: 10rem; border: var(--ui-border-width) solid var(--ui-color-border)"
>
	{#snippet primary()}
		<ul class="folders">
			<li>Inbox</li>
			<li>Drafts</li>
			<li>Sent</li>
		</ul>
	{/snippet}
	{#snippet secondary()}
		<p class="message">Lunch on Friday? The new place by the river opens at noon.</p>
	{/snippet}
</WindowSplitter>

<style>
	.folders,
	.message {
		margin: 0;
		padding: var(--ui-space-3);
	}

	.folders {
		padding-inline-start: var(--ui-space-8);
	}
</style>
