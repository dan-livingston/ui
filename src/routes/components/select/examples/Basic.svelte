<script lang="ts">
	import { Select } from '@dan-livingston/ui';

	const fruits = [
		{ value: 'apple', label: 'Apple' },
		{ value: 'apricot', label: 'Apricot' },
		{ value: 'banana', label: 'Banana' },
		{ value: 'blueberry', label: 'Blueberry' },
		{ value: 'cherry', label: 'Cherry' },
		{ value: 'grape', label: 'Grape' },
		{ value: 'mango', label: 'Mango' }
	];

	let value: string | undefined = $state();
</script>

<Select label="Fruit" options={fruits} placeholder="Choose a fruit" bind:value />
<p>Value: {value ?? 'none'}</p>
