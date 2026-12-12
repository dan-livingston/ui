<script lang="ts">
	import { Button, Toast, type ToastItem } from '@dan-livingston/ui';

	let toasts: ToastItem[] = $state([]);
	let saves = 0;
</script>

<Button onclick={() => toasts.push({ id: `save-${++saves}`, message: 'Draft saved.' })}>
	Save draft
</Button>
<Toast label="Notifications" dismissLabel="Dismiss" bind:toasts />
