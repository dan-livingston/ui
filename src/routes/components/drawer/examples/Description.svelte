<script lang="ts">
	import { Button, Drawer } from '@dan-livingston/ui';

	let open = $state(false);
</script>

<Button onclick={() => (open = true)}>Share</Button>
<Drawer bind:open description="Anyone with the link can view “Quarterly report.pdf”.">
	{#snippet heading()}
		Share file
	{/snippet}
	<div class="actions">
		<Button onclick={() => (open = false)}>Copy link</Button>
	</div>
</Drawer>

<style>
	.actions {
		display: flex;
		justify-content: flex-end;
	}
</style>
