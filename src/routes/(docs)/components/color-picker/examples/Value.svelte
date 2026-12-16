<script lang="ts">
	import { ColorPicker } from '@dan-livingston/ui';

	const areaText = (saturation: number, brightness: number) =>
		`${saturation}% saturation, ${brightness}% brightness`;
	const hueText = (hue: number) => `${hue} degrees`;

	let color = $state('#e11d48');
</script>

<ColorPicker
	label="Highlight"
	areaLabel="Saturation and brightness"
	hueLabel="Hue"
	hexLabel="Hex"
	areaValueText={areaText}
	hueValueText={hueText}
	bind:value={color}
/>
<p>Highlighting in {color}</p>
