<!--
	Comboboxes whose snippets are switched on by plain flags, so a server render driven from the
	browser, where props must be serializable, can still cover the snippet states. `copies` renders
	several side by side, to check their IDs differ.
-->
<script lang="ts">
	import { Combobox, type ComboboxOption, type ComboboxProps } from '#lib';

	let {
		withOption = false,
		withEmpty = false,
		copies = 1,
		...props
	}: Omit<ComboboxProps, 'option' | 'empty'> & {
		withOption?: boolean;
		withEmpty?: boolean;
		copies?: number;
	} = $props();
</script>

{#snippet option(item: ComboboxOption)}
	<strong>{item.label}</strong>
{/snippet}

{#snippet empty(query: string)}
	No match for {query}
{/snippet}

{#each { length: copies }, copy (copy)}
	<Combobox
		{...props}
		option={withOption ? option : undefined}
		empty={withEmpty ? empty : undefined}
	/>
{/each}
