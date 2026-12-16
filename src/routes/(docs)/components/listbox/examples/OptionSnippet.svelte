<script lang="ts">
	import { Listbox, type ListboxOption } from '@dan-livingston/ui';

	const fruits = [
		{ value: 'apple', label: 'Apple' },
		{ value: 'apricot', label: 'Apricot' },
		{ value: 'banana', label: 'Banana' },
		{ value: 'blueberry', label: 'Blueberry' },
		{ value: 'cherry', label: 'Cherry' }
	];

	const origins: Record<string, string> = {
		apple: 'Central Asia',
		apricot: 'Armenia',
		banana: 'Southeast Asia',
		blueberry: 'North America',
		cherry: 'Anatolia'
	};
</script>

<Listbox label="Fruit" options={fruits} value={['cherry']}>
	{#snippet option(fruit: ListboxOption)}
		<span class="option">
			{fruit.label}
			<small>{origins[fruit.value]}</small>
		</span>
	{/snippet}
</Listbox>

<style>
	.option {
		display: flex;
		justify-content: space-between;
		gap: var(--ui-space-4);
	}
</style>
