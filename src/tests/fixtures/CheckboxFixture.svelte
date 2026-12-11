<!-- Checkboxes rendered side by side, `copies` of them, so a server render can show two instances. -->
<script lang="ts">
	import { Checkbox, type CheckboxProps } from '#lib';

	let {
		label = 'Subscribe',
		copies = 1,
		...props
	}: Omit<CheckboxProps, 'label'> & { label?: string; copies?: number } = $props();
</script>

{#each { length: copies }, copy (copy)}
	<Checkbox {label} {...props} />
{/each}
