<script lang="ts">
	import { Button, Popover } from '@dan-livingston/ui';

	let open = $state(false);
	let copied = $state(false);

	function onopenchange(next: boolean) {
		if (next) copied = false;
	}

	function copy() {
		copied = true;
		open = false;
	}
</script>

<Popover bind:open {onopenchange}>
	{#snippet trigger()}
		{copied ? 'Link copied' : 'Share'}
	{/snippet}
	<p class="text">Anyone with the link can view this file.</p>
	<Button onclick={copy}>Copy link</Button>
</Popover>

<style>
	.text {
		margin-block: 0 var(--ui-space-2);
	}
</style>
