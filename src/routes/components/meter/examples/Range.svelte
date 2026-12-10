<script lang="ts">
	import { Meter } from '@dan-livingston/ui';

	let temperature = $state(18);
</script>

<Meter value={temperature} min={10} max={30} label="Room temperature" valueText="{temperature}°C" />
<label>
	Set to
	<input type="number" bind:value={temperature} min="10" max="30" />
</label>
