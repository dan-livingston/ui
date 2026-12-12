<script lang="ts">
	import { ColorPicker } from '@dan-livingston/ui';

	const areaText = (saturation: number, brightness: number) =>
		`${saturation}% saturation, ${brightness}% brightness`;
	const hueText = (hue: number) => `${hue} degrees`;

	let color = $state('#0d9488');
</script>

<div class="brand">
	<ColorPicker
		label="Accent color"
		areaLabel="Saturation and brightness"
		hueLabel="Hue"
		hexLabel="Hex"
		areaValueText={areaText}
		hueValueText={hueText}
		bind:value={color}
	/>
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-radius-md: 12px;
		--ui-radius-sm: 8px;
	}
</style>
