<!--
	Text areas rendered one after another, `copies` of them, so a server render can show two
	instances. With `echo`, each binds its value and shows it in an output, so a test can see the
	component take typing once hydrated.
-->
<script lang="ts">
	import { TextArea, type TextAreaProps } from '#lib';

	let {
		label = 'Message',
		copies = 1,
		echo = false,
		value = $bindable(''),
		...props
	}: Omit<TextAreaProps, 'label'> & { label?: string; copies?: number; echo?: boolean } = $props();
</script>

{#each { length: copies }, copy (copy)}
	<TextArea {label} bind:value {...props} />
	{#if echo}
		<output>{value}</output>
	{/if}
{/each}
