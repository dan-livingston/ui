<script lang="ts">
	import { RadioGroup } from '@dan-livingston/ui';

	const deliveries = [
		{ value: 'standard', label: 'Standard' },
		{ value: 'express', label: 'Express' },
		{ value: 'pickup', label: 'Pick up in store' }
	];

	let value: string | undefined = $state();
</script>

<RadioGroup label="Delivery" options={deliveries} bind:value />
<p>Chosen: {value ?? 'nothing yet'}</p>
