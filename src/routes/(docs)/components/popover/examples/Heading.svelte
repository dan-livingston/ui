<script lang="ts">
	import { Button, Popover } from '@dan-livingston/ui';
</script>

<Popover closeLabel="Close">
	{#snippet trigger()}
		Share
	{/snippet}
	{#snippet heading()}
		Share file
	{/snippet}
	<p class="text">Anyone with the link can view this file.</p>
	<Button>Copy link</Button>
</Popover>

<style>
	.text {
		margin-block: 0 var(--ui-space-2);
	}
</style>
