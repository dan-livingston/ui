<!-- Number fields rendered one after another, `copies` of them, so a server render can show two instances. -->
<script lang="ts">
	import { NumberField, type NumberFieldProps } from '#lib';

	let {
		label = 'Quantity',
		copies = 1,
		...props
	}: Omit<NumberFieldProps, 'label'> & { label?: string; copies?: number } = $props();
</script>

{#each { length: copies }, copy (copy)}
	<NumberField {label} {...props} />
{/each}
