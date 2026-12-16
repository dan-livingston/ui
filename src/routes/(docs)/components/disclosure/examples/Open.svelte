<script lang="ts">
	import { Disclosure } from '@dan-livingston/ui';

	let open = $state(true);
</script>

<Disclosure bind:open>
	{#snippet summary()}
		Returns
	{/snippet}
	Send anything back within 30 days for a full refund.
</Disclosure>
<p>Returns are {open ? 'shown' : 'hidden'}</p>
