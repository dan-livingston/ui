<script lang="ts">
	import { Select, type SelectOption } from '@dan-livingston/ui';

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

<Select label="Fruit" options={fruits} placeholder="Choose a fruit">
	{#snippet option(fruit: SelectOption)}
		<span class="option">
			{fruit.label}
			<small>{origins[fruit.value]}</small>
		</span>
	{/snippet}
</Select>

<style>
	.option {
		display: flex;
		justify-content: space-between;
		gap: var(--ui-space-4);
		inline-size: 100%;
	}
</style>
