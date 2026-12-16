<script lang="ts">
	import { Popover } from '@dan-livingston/ui';
</script>

<Popover aria-label="Save status">
	{#snippet trigger()}
		<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
			<circle cx="8" cy="4" r="1.5" />
			<rect x="7" y="7" width="2" height="7" rx="1" />
		</svg>
	{/snippet}
	<p class="text">Saved two minutes ago. Changes save as you type.</p>
</Popover>

<style>
	.text {
		margin: 0;
	}
</style>
