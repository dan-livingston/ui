<script lang="ts">
	import { Popover } from '@dan-livingston/ui';
</script>

<Popover disabled>
	{#snippet trigger()}
		Share
	{/snippet}
	<p class="text">Anyone with the link can view this file.</p>
</Popover>

<style>
	.text {
		margin: 0;
	}
</style>
