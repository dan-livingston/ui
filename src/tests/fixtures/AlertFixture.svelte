<!--
	Alerts holding `message` as plain text, so a server render driven from the browser, where props
	must be serializable, can still give them content. `copies` renders several side by side.
-->
<script lang="ts">
	import { Alert, type AlertProps } from '#lib';

	let {
		message = 'Your session expires in two minutes.',
		copies = 1,
		...props
	}: Omit<AlertProps, 'children'> & { message?: string; copies?: number } = $props();
</script>

{#each { length: copies }, copy (copy)}
	<Alert {...props}>{message}</Alert>
{/each}
