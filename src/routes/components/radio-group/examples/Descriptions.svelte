<script lang="ts">
	import { RadioGroup } from '@dan-livingston/ui';

	const deliveries = [
		{ value: 'standard', label: 'Standard', description: 'Three to five working days.' },
		{ value: 'express', label: 'Express', description: 'Next working day, ordered by 2pm.' },
		{ value: 'pickup', label: 'Pick up in store', description: 'Ready in two hours.' }
	];
</script>

<RadioGroup label="Delivery" options={deliveries} value="standard" />
