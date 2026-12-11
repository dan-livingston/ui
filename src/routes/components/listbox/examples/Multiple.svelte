<script lang="ts">
	import { Listbox } from '@dan-livingston/ui';

	const toppings = [
		{ value: 'cheese', label: 'Cheese' },
		{ value: 'mushrooms', label: 'Mushrooms' },
		{ value: 'olives', label: 'Olives' },
		{ value: 'peppers', label: 'Peppers' },
		{ value: 'onions', label: 'Onions' },
		{ value: 'basil', label: 'Basil' }
	];

	let value = $state(['cheese', 'basil']);
</script>

<Listbox label="Toppings" options={toppings} multiple bind:value />
<p>Selected: {value.join(', ') || 'none'}</p>
