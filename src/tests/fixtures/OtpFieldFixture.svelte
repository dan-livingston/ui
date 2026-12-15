<!--
	One-time code fields rendered one after another, `copies` of them, so a server render can show
	two instances. With `echo`, each binds its value and shows it in an output, so a test can see
	the component take typing once hydrated.
-->
<script lang="ts">
	import { OtpField, type OtpFieldProps } from '#lib';

	let {
		label = 'Code',
		copies = 1,
		echo = false,
		value = $bindable(''),
		...props
	}: Omit<OtpFieldProps, 'label'> & { label?: string; copies?: number; echo?: boolean } = $props();
</script>

{#each { length: copies }, copy (copy)}
	<OtpField {label} bind:value {...props} />
	{#if echo}
		<output>{value}</output>
	{/if}
{/each}
