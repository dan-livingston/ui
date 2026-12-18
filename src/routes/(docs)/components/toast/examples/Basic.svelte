<script lang="ts">
	import { Button, Toast, createToaster } from '@dan-livingston/ui';

	const toaster = createToaster();
</script>

<Button onclick={() => toaster.success('Draft saved.')}>Save draft</Button>
<Toast label="Notifications" dismissLabel="Dismiss" bind:toasts={toaster.toasts} />
