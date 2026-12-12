<!--
	Color pickers with fixed labels and value text, so a server render driven from the browser, where
	props must be serializable, needs only the props under test. `copies` renders several side by
	side, to check their IDs differ.
-->
<script lang="ts">
	import { ColorPicker, type ColorPickerProps } from '#lib';

	let {
		label = 'Accent',
		copies = 1,
		...props
	}: Omit<
		ColorPickerProps,
		'label' | 'areaLabel' | 'hueLabel' | 'hexLabel' | 'areaValueText' | 'hueValueText'
	> & {
		label?: string;
		copies?: number;
	} = $props();

	const areaText = (saturation: number, brightness: number) =>
		`Saturation ${saturation}%, brightness ${brightness}%`;
	const hueText = (hue: number) => `${hue} degrees`;
</script>

{#each { length: copies }, copy (copy)}
	<ColorPicker
		{label}
		areaLabel="Saturation and brightness"
		hueLabel="Hue"
		hexLabel="Hex"
		areaValueText={areaText}
		hueValueText={hueText}
		{...props}
	/>
{/each}
