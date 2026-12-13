<!-- Text fields rendered one after another, `copies` of them, so a server render can show two instances. -->
<script lang="ts">
	import { TextField, type TextFieldProps } from '#lib';

	let {
		label = 'Email',
		copies = 1,
		...props
	}: Omit<TextFieldProps, 'label'> & { label?: string; copies?: number } = $props();
</script>

{#each { length: copies }, copy (copy)}
	<TextField {label} {...props} />
{/each}
