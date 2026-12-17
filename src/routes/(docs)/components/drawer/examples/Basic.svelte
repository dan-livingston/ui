<script lang="ts">
	import { Button, Drawer } from '@dan-livingston/ui';

	let open = $state(false);
</script>

<Button onclick={() => (open = true)}>Filters</Button>
<Drawer bind:open>
	{#snippet heading()}
		Filters
	{/snippet}
	<fieldset>
		<legend>Show</legend>
		<label><input type="checkbox" checked /> Unread</label>
		<label><input type="checkbox" /> Flagged</label>
		<label><input type="checkbox" /> With attachments</label>
	</fieldset>
	<div class="actions">
		<Button onclick={() => (open = false)}>Apply</Button>
	</div>
</Drawer>

<style>
	fieldset {
		display: grid;
		gap: var(--ui-space-2);
		margin: 0;
		border: none;
		padding: 0;
	}

	.actions {
		display: flex;
		justify-content: flex-end;
		margin-block-start: var(--ui-space-4);
	}
</style>
