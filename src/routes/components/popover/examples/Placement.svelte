<script lang="ts">
	import { Popover } from '@dan-livingston/ui';
</script>

<div class="row">
	<Popover side="top" align="center">
		{#snippet trigger()}
			Above
		{/snippet}
		<p class="text">Centered above the button.</p>
	</Popover>
	<Popover side="end" align="center">
		{#snippet trigger()}
			Beside
		{/snippet}
		<p class="text">Centered after the button.</p>
	</Popover>
	<Popover align="end">
		{#snippet trigger()}
			Below
		{/snippet}
		<p class="text">Below the button, lined up with its end.</p>
	</Popover>
</div>

<style>
	.row {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-2);
	}

	.text {
		margin: 0;
	}
</style>
