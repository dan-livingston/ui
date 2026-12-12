<script lang="ts">
	import { ColorPicker } from '@dan-livingston/ui';

	const areaText = (saturation: number, brightness: number) =>
		`${saturation}% saturation, ${brightness}% brightness`;
	const hueText = (hue: number) => `${hue} degrees`;

	const color = '#0d9488';
</script>

<ColorPicker
	label="Accent color"
	areaLabel="Saturation and brightness"
	hueLabel="Hue"
	hexLabel="Hex"
	areaValueText={areaText}
	hueValueText={hueText}
	value={color}
	disabled
/>
