<script lang="ts">
	import { WindowSplitter } from '@dan-livingston/ui';
</script>

<WindowSplitter
	label="Messages"
	orientation="horizontal"
	value={40}
	style="block-size: 14rem; border: var(--ui-border-width) solid var(--ui-color-border)"
>
	{#snippet primary()}
		<ul class="messages">
			<li>Lunch on Friday?</li>
			<li>Quarterly report</li>
			<li>Boat trip photos</li>
		</ul>
	{/snippet}
	{#snippet secondary()}
		<p class="message">Lunch on Friday? The new place by the river opens at noon.</p>
	{/snippet}
</WindowSplitter>

<style>
	.messages,
	.message {
		margin: 0;
		padding: var(--ui-space-3);
	}

	.messages {
		padding-inline-start: var(--ui-space-8);
	}
</style>
