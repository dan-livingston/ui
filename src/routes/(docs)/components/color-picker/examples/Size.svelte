<script lang="ts">
	import { ColorPicker } from '@dan-livingston/ui';

	const areaText = (saturation: number, brightness: number) =>
		`${saturation}% saturation, ${brightness}% brightness`;
	const hueText = (hue: number) => `${hue} degrees`;

	let color = $state('#7c3aed');
</script>

<ColorPicker
	label="Badge color"
	areaLabel="Saturation and brightness"
	hueLabel="Hue"
	hexLabel="Hex"
	areaValueText={areaText}
	hueValueText={hueText}
	bind:value={color}
	style="inline-size: 22rem"
	--color-picker-area-block-size="6rem"
/>
