<script lang="ts">
	import { Alert, Button } from '@dan-livingston/ui';

	let failed = $state(false);
</script>

<div class="stack">
	<Button onclick={() => (failed = true)}>Renew subscription</Button>
	{#if failed}
		<Alert>
			<strong>Payment failed.</strong>
			<a href="https://example.com/billing">Update your card</a> to keep your subscription.
		</Alert>
	{/if}
</div>

<style>
	.stack {
		display: grid;
		justify-items: start;
		gap: var(--ui-space-3);
	}
</style>
