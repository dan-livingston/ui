<script lang="ts">
	import { Button, Dialog } from '@dan-livingston/ui';

	let open = $state(false);
</script>

<Button onclick={() => (open = true)}>Keyboard shortcuts</Button>
<Dialog bind:open closeLabel="Close">
	{#snippet heading()}
		Keyboard shortcuts
	{/snippet}
	<dl>
		<dt>Ctrl+S</dt>
		<dd>Save</dd>
		<dt>Ctrl+P</dt>
		<dd>Print</dd>
	</dl>
</Dialog>
