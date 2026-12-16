<script lang="ts">
	import { ColorPicker } from '@dan-livingston/ui';

	const number = (value: number) => value.toLocaleString('ar-EG');
	const areaText = (saturation: number, brightness: number) =>
		`التشبع ${number(saturation)}٪، السطوع ${number(brightness)}٪`;
	const hueText = (hue: number) => `${number(hue)} درجة`;

	let color = $state('#0d9488');
</script>

<div dir="rtl" lang="ar">
	<ColorPicker
		label="لون التمييز"
		areaLabel="التشبع والسطوع"
		hueLabel="درجة اللون"
		hexLabel="الرمز"
		areaValueText={areaText}
		hueValueText={hueText}
		bind:value={color}
	/>
</div>
