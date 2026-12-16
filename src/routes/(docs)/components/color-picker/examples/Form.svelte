<script lang="ts">
	import { Button, ColorPicker } from '@dan-livingston/ui';

	const areaText = (saturation: number, brightness: number) =>
		`${saturation}% saturation, ${brightness}% brightness`;
	const hueText = (hue: number) => `${hue} degrees`;

	const initial = '#fde047';

	let submitted = $state('');
	let error: string | undefined = $state();

	/** Whether white text is hard to read on `hex`: a rough check of its luminance. */
	function tooLight(hex: string) {
		const [red, green, blue] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
		return 0.2126 * red + 0.7152 * green + 0.0722 * blue > 150;
	}
</script>

<form
	onsubmit={(event) => {
		event.preventDefault();
		const color = new FormData(event.currentTarget).get('banner') as string;
		error = tooLight(color) ? 'Pick a darker color, so white text on it stays readable' : undefined;
		submitted = error ? '' : color;
	}}
>
	<ColorPicker
		label="Banner color"
		areaLabel="Saturation and brightness"
		hueLabel="Hue"
		hexLabel="Hex"
		areaValueText={areaText}
		hueValueText={hueText}
		name="banner"
		value={initial}
		description="The banner's text is white."
		{error}
	/>
	<Button type="submit">Save</Button>
	<Button type="reset">Reset</Button>
</form>
<p>Saved: {submitted || 'nothing yet'}</p>

<style>
	form {
		display: grid;
		justify-items: start;
		gap: var(--ui-space-3);
	}
</style>
