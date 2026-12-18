<!--
	Toast with its snippet switched on by a flag, so a server render driven from the browser, where
	props must be serializable, can still cover it. The snippet shows the message in bold, marked
	with the toast's variant, beside an Undo button that dismisses the toast. `copies` renders
	several side by side.
-->
<script lang="ts">
	import { Toast, type ToastItem, type ToastProps } from '#lib';

	let {
		toasts = $bindable([]),
		withToast = false,
		copies = 1,
		...props
	}: Omit<ToastProps, 'toast'> & { withToast?: boolean; copies?: number } = $props();
</script>

{#snippet toast(item: ToastItem, dismiss: () => void)}
	<strong data-tone={item.variant}>{item.message}</strong>
	<button type="button" onclick={dismiss}>Undo</button>
{/snippet}

{#each { length: copies }, copy (copy)}
	<Toast {...props} bind:toasts toast={withToast ? toast : undefined} />
{/each}
