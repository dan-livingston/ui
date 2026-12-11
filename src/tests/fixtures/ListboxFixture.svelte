<!--
	Listboxes whose option snippet is switched on by a plain flag, so a server render driven from the
	browser, where props must be serializable, can still cover it. `copies` renders several side by
	side, to check their IDs differ.
-->
<script lang="ts">
	import { Listbox, type ListboxOption, type ListboxProps } from '#lib';

	let {
		withOption = false,
		copies = 1,
		...props
	}: Omit<ListboxProps, 'option'> & { withOption?: boolean; copies?: number } = $props();
</script>

{#snippet option(item: ListboxOption)}
	<strong>{item.label}</strong>
{/snippet}

{#each { length: copies }, copy (copy)}
	<Listbox {...props} option={withOption ? option : undefined} />
{/each}
