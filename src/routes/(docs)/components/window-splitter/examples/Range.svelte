<script lang="ts">
	import { WindowSplitter } from '@dan-livingston/ui';

	let value = $state(30);
</script>

<WindowSplitter
	label="Folders"
	bind:value
	min={15}
	max={60}
	step={10}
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
		<p class="message">The folders take {value}% of the width.</p>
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
