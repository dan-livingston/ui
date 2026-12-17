<script lang="ts">
	import { Slider } from '@dan-livingston/ui';

	let temperature = $state(21);
</script>

<Slider
	label="Temperature"
	bind:value={temperature}
	min={16}
	max={28}
	step={0.5}
	pageStep={2}
	valueText={(value) => `${value}°C`}
/>
<p>Heating to {temperature}°C</p>
