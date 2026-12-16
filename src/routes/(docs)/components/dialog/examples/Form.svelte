<script lang="ts">
	import { Button, Dialog } from '@dan-livingston/ui';

	let open = $state(false);
	let name = $state('Quarterly report');
	let draft = $state('');
	let changes = $state(0);

	function start() {
		draft = name;
		open = true;
	}
</script>

<Button onclick={start}>Rename “{name}”</Button>
<Dialog bind:open onopenchange={() => changes++}>
	{#snippet heading()}
		Rename file
	{/snippet}
	<form method="dialog" onsubmit={() => (name = draft)}>
		<label>
			Name
			<input bind:value={draft} required />
		</label>
		<Button type="submit">Rename</Button>
	</form>
</Dialog>
<p>Closed from inside {changes} {changes === 1 ? 'time' : 'times'}</p>

<style>
	form {
		display: flex;
		align-items: end;
		gap: var(--ui-space-2);
	}

	label {
		display: grid;
		flex: 1;
		gap: var(--ui-space-1);
	}
</style>
