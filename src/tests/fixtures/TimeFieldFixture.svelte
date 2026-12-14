<!-- Time fields rendered one after another, `copies` of them, so a server render can show two instances. -->
<script lang="ts">
	import { TimeField, type TimeFieldProps } from '#lib';

	let {
		label = 'Start',
		copies = 1,
		...props
	}: Omit<TimeFieldProps, 'label'> & { label?: string; copies?: number } = $props();
</script>

{#each { length: copies }, copy (copy)}
	<TimeField {label} {...props} />
{/each}
