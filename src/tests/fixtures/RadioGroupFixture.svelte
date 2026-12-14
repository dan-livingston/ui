<!--
	Radio groups whose option snippet is switched on by a plain flag, so a server render driven from
	the browser, where props must be serializable, can still cover it. `copies` renders several side
	by side, to check their IDs differ.
-->
<script lang="ts">
	import { RadioGroup, type RadioGroupProps } from '#lib';
	import { strongLabel } from './labelled-snippets.js';

	let {
		withOption = false,
		copies = 1,
		...props
	}: Omit<RadioGroupProps, 'option'> & { withOption?: boolean; copies?: number } = $props();
</script>

{#each { length: copies }, copy (copy)}
	<RadioGroup {...props} option={withOption ? strongLabel : undefined} />
{/each}
