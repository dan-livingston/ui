<!--
	Buttons whose content is plain text, so a server render driven from the browser, where props
	must be serializable, can still give them children. `copies` renders several side by side.
-->
<script lang="ts">
	import { Button, type ButtonProps } from '#lib';

	let {
		text = 'Save',
		copies = 1,
		...props
	}: Omit<ButtonProps, 'children'> & { text?: string; copies?: number } = $props();
</script>

{#each { length: copies }, copy (copy)}
	<Button {...props}>{text}</Button>
{/each}
