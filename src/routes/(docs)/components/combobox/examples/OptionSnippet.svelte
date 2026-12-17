<script lang="ts">
	import { Combobox, type ComboboxOption } from '@dan-livingston/ui';

	const fruits = [
		{ value: 'apple', label: 'Apple' },
		{ value: 'apricot', label: 'Apricot' },
		{ value: 'banana', label: 'Banana' },
		{ value: 'blueberry', label: 'Blueberry' },
		{ value: 'cherry', label: 'Cherry' },
		{ value: 'grape', label: 'Grape' },
		{ value: 'mango', label: 'Mango' }
	];

	const origins: Record<string, string> = {
		apple: 'Central Asia',
		apricot: 'Armenia',
		banana: 'Southeast Asia',
		blueberry: 'North America',
		cherry: 'Anatolia',
		grape: 'Near East',
		mango: 'South Asia'
	};
</script>

<Combobox label="Fruit" options={fruits}>
	{#snippet option(fruit: ComboboxOption)}
		<span class="option">
			{fruit.label}
			<small>{origins[fruit.value]}</small>
		</span>
	{/snippet}
</Combobox>

<style>
	.option {
		display: flex;
		justify-content: space-between;
		gap: var(--ui-space-4);
		inline-size: 100%;
	}
</style>
