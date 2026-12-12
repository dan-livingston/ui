<script lang="ts">
	import { WindowSplitter } from '@dan-livingston/ui';
</script>

<div class="brand">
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
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-color-border: light-dark(oklch(55% 0.06 165), oklch(60% 0.06 165));
		--ui-space-2: 0.75rem;
	}

	.folders,
	.message {
		margin: 0;
		padding: var(--ui-space-3);
	}

	.folders {
		padding-inline-start: var(--ui-space-8);
	}
</style>
