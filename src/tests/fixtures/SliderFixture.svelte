<!--
	Sliders whose valueText is switched on by a plain flag, so a server render driven from the
	browser, where props must be serializable, can still cover it. `copies` renders several side by
	side, to check their IDs differ.
-->
<script lang="ts">
	import { Slider, type SliderProps } from '#lib';

	let {
		label = 'Volume',
		withValueText = false,
		copies = 1,
		...props
	}: Omit<SliderProps, 'label' | 'valueText'> & {
		label?: string;
		withValueText?: boolean;
		copies?: number;
	} = $props();

	const percent = (value: number) => `${value}%`;
</script>

{#each { length: copies }, copy (copy)}
	<Slider {label} {...props} valueText={withValueText ? percent : undefined} />
{/each}
