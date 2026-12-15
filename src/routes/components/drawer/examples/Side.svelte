<script lang="ts">
	import { Button, Drawer, type DrawerSide } from '@dan-livingston/ui';

	let open = $state(false);
	let side = $state<DrawerSide>('start');

	function show(next: DrawerSide) {
		side = next;
		open = true;
	}
</script>

<div class="buttons">
	<Button onclick={() => show('start')}>Start</Button>
	<Button onclick={() => show('end')}>End</Button>
	<Button onclick={() => show('top')}>Top</Button>
	<Button onclick={() => show('bottom')}>Bottom</Button>
</div>
<Drawer bind:open {side} closeLabel="Close">
	{#snippet heading()}
		From the {side} side
	{/snippet}
	<p>Click the page beside the drawer to close it.</p>
</Drawer>

<style>
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-2);
	}
</style>
