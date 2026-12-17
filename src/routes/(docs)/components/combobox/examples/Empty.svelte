<script lang="ts">
	import { Combobox } from '@dan-livingston/ui';

	const fruits = [
		{ value: 'apple', label: 'Apple' },
		{ value: 'apricot', label: 'Apricot' },
		{ value: 'banana', label: 'Banana' },
		{ value: 'blueberry', label: 'Blueberry' },
		{ value: 'cherry', label: 'Cherry' },
		{ value: 'grape', label: 'Grape' },
		{ value: 'mango', label: 'Mango' }
	];
</script>

<Combobox label="Fruit" options={fruits}>
	{#snippet empty(query: string)}
		No fruit matches “{query}”
	{/snippet}
</Combobox>
