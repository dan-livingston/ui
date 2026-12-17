<script lang="ts">
	import { ProgressBar } from '@dan-livingston/ui';

	let step = $state(2);
</script>

<ProgressBar value={step} min={1} max={5} label="Setup" valueText="Step {step} of 5" />
<label>
	Step
	<input type="number" bind:value={step} min="1" max="5" />
</label>
