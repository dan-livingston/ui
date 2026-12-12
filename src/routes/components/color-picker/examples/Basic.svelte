<script lang="ts">
	import { ColorPicker } from '@dan-livingston/ui';

	const areaText = (saturation: number, brightness: number) =>
		`${saturation}% saturation, ${brightness}% brightness`;
	const hueText = (hue: number) => `${hue} degrees`;

	let color = $state('#0d9488');
</script>

<ColorPicker
	label="Accent color"
	areaLabel="Saturation and brightness"
	hueLabel="Hue"
	hexLabel="Hex"
	areaValueText={areaText}
	hueValueText={hueText}
	bind:value={color}
/>
