<!--
	Selects whose option snippet is switched on by a plain flag, so a server render driven from the
	browser, where props must be serializable, can still cover it. `copies` renders several side by
	side, to check their IDs differ.
-->
<script lang="ts">
	import { Select, type SelectOption, type SelectProps } from '#lib';

	let {
		withOption = false,
		copies = 1,
		...props
	}: Omit<SelectProps, 'option'> & { withOption?: boolean; copies?: number } = $props();
</script>

{#snippet option(item: SelectOption)}
	<strong>{item.label}</strong>
{/snippet}

{#each { length: copies }, copy (copy)}
	<Select {...props} option={withOption ? option : undefined} />
{/each}
