<script lang="ts">
	import { Alert, Button } from '@dan-livingston/ui';

	let message = $state('');
</script>

<div class="stack">
	<Button onclick={() => (message = 'Your changes could not be published. Try again in a minute.')}>
		Publish
	</Button>
	<Alert>{message}</Alert>
</div>

<style>
	.stack {
		display: grid;
		justify-items: start;
		gap: var(--ui-space-3);
	}
</style>
