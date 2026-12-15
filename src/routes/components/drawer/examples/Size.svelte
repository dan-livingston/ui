<script lang="ts">
	import { Button, Drawer } from '@dan-livingston/ui';

	let open = $state(false);
</script>

<Button onclick={() => (open = true)}>Details</Button>
<Drawer bind:open closeLabel="Close" style="--drawer-inline-size: 30rem">
	{#snippet heading()}
		Quarterly report.pdf
	{/snippet}
	<dl>
		<dt>Size</dt>
		<dd>2.4 MB</dd>
		<dt>Owner</dt>
		<dd>Ada Lovelace</dd>
		<dt>Modified</dt>
		<dd>Yesterday</dd>
	</dl>
</Drawer>
